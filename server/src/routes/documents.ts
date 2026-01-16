import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { getDb, saveDb } from '../models/db'
import { requireAuth } from '../middleware/auth'
import { emitToAll } from '../sockets'

const router = Router()

const uploadDir = process.env.UPLOAD_DIR || path.resolve(__dirname, '..', '..', 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req: any, file: any, cb: any) => cb(null, uploadDir),
  filename: (req: any, file: any, cb: any) => cb(null, `${Date.now()}-${file.originalname}`)
})

const upload = multer({ storage })

router.post('/upload', requireAuth, upload.single('file'), async (req: any, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
  const db = getDb()
  const doc = { id: `doc${db.data.documents.length + 1}`, name: req.file.originalname, type: req.file.mimetype, size: `${req.file.size}`, lastModified: new Date().toISOString(), shared: false, url: `/uploads/${req.file.filename}`, ownerId: req.userId }
  db.data.documents.push(doc)
  await saveDb()

  // Emit real-time update
  emitToAll('document:uploaded', doc)

  res.json(doc)
})

// list documents for user
router.get('/my', requireAuth, (req, res) => {
  const db = getDb()
  const docs = db.data.documents.filter((d: any) => d.ownerId === (req as any).userId)
  res.json(docs)
})

// Get document metadata
router.get('/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const db = getDb()
  const doc = db.data.documents.find((d: any) => d.id === id)
  if (!doc) return res.status(404).json({ message: 'Not found' })
  res.json(doc)
})

// Toggle share
router.put('/share/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const db = getDb()
  const idx = db.data.documents.findIndex((d: any) => d.id === id)
  if (idx === -1) return res.status(404).json({ message: 'Not found' })
  const doc = db.data.documents[idx]
  if (doc.ownerId !== (req as any).userId) return res.status(403).json({ message: 'Forbidden' })
  doc.shared = !doc.shared
  await saveDb()

  // Emit real-time update
  emitToAll('document:updated', doc)

  res.json(doc)
})

// Soft delete document (move to trash)
router.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const db = getDb()
  const idx = db.data.documents.findIndex((d: any) => d.id === id)
  if (idx === -1) return res.status(404).json({ message: 'Not found' })
  const doc = db.data.documents[idx]
  if (doc.ownerId !== (req as any).userId) return res.status(403).json({ message: 'Forbidden' })

  // Soft delete - mark as deleted
  doc.deleted = true
  doc.deletedAt = new Date().toISOString()
  await saveDb()

  // Emit real-time update
  emitToAll('document:deleted', doc)

  res.json(doc)
})

// Restore document from trash
router.put('/restore/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const db = getDb()
  const idx = db.data.documents.findIndex((d: any) => d.id === id)
  if (idx === -1) return res.status(404).json({ message: 'Not found' })
  const doc = db.data.documents[idx]
  if (doc.ownerId !== (req as any).userId) return res.status(403).json({ message: 'Forbidden' })

  // Restore from trash
  doc.deleted = false
  delete doc.deletedAt
  await saveDb()

  // Emit real-time update
  emitToAll('document:restored', doc)

  res.json(doc)
})

// Permanently delete document
router.delete('/permanent/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const db = getDb()
  const idx = db.data.documents.findIndex((d: any) => d.id === id)
  if (idx === -1) return res.status(404).json({ message: 'Not found' })
  const doc = db.data.documents[idx]
  if (doc.ownerId !== (req as any).userId) return res.status(403).json({ message: 'Forbidden' })

  try {
    // remove file if exists
    const filename = doc.url.split('/').pop()
    if (filename) {
      const filepath = path.join(uploadDir, filename)
      if (fs.existsSync(filepath)) fs.unlinkSync(filepath)
    }
  } catch (e) {
    // ignore
  }

  // Permanently remove from database
  db.data.documents.splice(idx, 1)
  await saveDb()

  // Emit real-time update
  emitToAll('document:permanently-deleted', { id, ownerId: doc.ownerId })

  res.json({ success: true })
})

export default router
