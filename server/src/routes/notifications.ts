import { Router } from 'express'
import { getDb, saveDb } from '../models/db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

// Get notifications for a user
router.get('/:userId', requireAuth, (req: AuthRequest, res) => {
  const { userId } = req.params
  const authHeader = (req.headers.authorization as string) || ''
  const tokenPreview = authHeader ? `${authHeader.split(' ')[0]} ${authHeader.split(' ')[1]?.slice(0,10)}...` : 'none'
  console.log(`[notifications] GET /api/notifications/${userId} — requested by tokenPresent=${!!authHeader} userId=${req.userId} tokenPreview=${tokenPreview}`)
  const db = getDb()
  db.data.notifications = db.data.notifications || []
  const notifs = db.data.notifications.filter((n: any) => n.userId === userId).sort((a: any, b: any) => b.createdAt - a.createdAt)
  console.log(`[notifications] returning ${notifs.length} notifications for ${userId}`)
  res.json(notifs)
})

// Mark a notification as read
router.put('/mark-read/:id', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  const authHeader = (req.headers.authorization as string) || ''
  const tokenPreview = authHeader ? `${authHeader.split(' ')[0]} ${authHeader.split(' ')[1]?.slice(0,10)}...` : 'none'
  console.log(`[notifications] PUT /api/notifications/mark-read/${id} — requested by userId=${req.userId} tokenPresent=${!!authHeader} tokenPreview=${tokenPreview}`)
  const db = getDb()
  db.data.notifications = db.data.notifications || []
  const idx = db.data.notifications.findIndex((n: any) => n.id === id)
  if (idx === -1) { console.log(`[notifications] mark-read: not found id=${id}`); return res.status(404).json({ message: 'Not found' }) }
  db.data.notifications[idx].read = true
  await saveDb()
  console.log(`[notifications] marked ${id} as read`)
  res.json(db.data.notifications[idx])
})

export default router
