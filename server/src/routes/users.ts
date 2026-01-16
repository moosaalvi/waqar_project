import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { getDb, saveDb } from '../models/db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

// uploads dir
const uploadDir = process.env.UPLOAD_DIR || path.resolve(__dirname, '..', '..', 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })
const storage = multer.diskStorage({
  destination: (req: any, file: any, cb: any) => cb(null, uploadDir),
  filename: (req: any, file: any, cb: any) => cb(null, `${Date.now()}-${file.originalname}`)
})
const upload = multer({ storage })

// Get all users (optionally filter by role)
router.get('/', (req, res) => {
  const role = req.query.role as string | undefined
  const db = getDb()
  let users = db.data.users
  if (role) users = users.filter((u: any) => u.role === role)
  res.json(users.map((u: any) => ({ ...u, password: undefined })))
})

// Get current user
router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const db = getDb()
  const user = db.data.users.find((u: any) => u.id === req.userId)
  if (!user) return res.status(404).json({ message: 'User not found' })
  res.json({ ...user, password: undefined })
})

// Get user by id
router.get('/:id', (req, res) => {
  const { id } = req.params
  const db = getDb()
  const user = db.data.users.find((u: any) => u.id === id)
  if (!user) return res.status(404).json({ message: 'User not found' })
  res.json({ ...user, password: undefined })
})

// Update profile
router.put('/:id', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  const updates = req.body
  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const updated = { ...db.data.users[idx], ...updates }
  db.data.users[idx] = updated
  await saveDb()

  // Emit socket event for profile update
  try {
    const { emitToAll } = require('../sockets')
    emitToAll('user:updated', { userId: id, user: { ...updated, password: undefined } })
  } catch (e) {}

  res.json({ ...updated, password: undefined })
})

// Upload avatar
router.post('/:id/avatar', requireAuth, upload.single('avatar'), async (req: AuthRequest, res) => {
  const { id } = req.params
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  // remove old avatar if it was in uploads
  try {
    const oldUrl = db.data.users[idx].avatarUrl || ''
    if (oldUrl.startsWith('/uploads/')) {
      const filename = oldUrl.split('/').pop()
      if (filename) {
        const filepath = path.join(uploadDir, filename)
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath)
      }
    }
  } catch (e) {}

  const filename = req.file.filename
  db.data.users[idx].avatarUrl = `/uploads/${filename}`
  await saveDb()
  const updated = { ...db.data.users[idx], password: undefined }
  res.json(updated)
})

// Change password
router.post('/:id/password', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  const { currentPassword, newPassword } = req.body
  if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Missing fields' })
  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const user = db.data.users[idx]
  const bcrypt = await import('bcryptjs')
  const ok = await bcrypt.compare(currentPassword, user.password || '')
  if (!ok) return res.status(400).json({ message: 'Current password incorrect' })

  const hashed = await bcrypt.hash(newPassword, 10)
  db.data.users[idx].password = hashed
  await saveDb()
  res.json({ message: 'Password updated' })
})

export default router
