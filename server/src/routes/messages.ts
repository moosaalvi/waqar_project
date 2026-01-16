import { Router } from 'express'
import { getDb, saveDb } from '../models/db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

// Get conversations for a user
router.get('/conversations/:userId', requireAuth, (req, res) => {
  const { userId } = req.params
  const db = getDb()
  const messages = db.data.messages

  const partners = new Set<string>()
  messages.forEach((m: any) => {
    if (m.senderId === userId) partners.add(m.receiverId)
    if (m.receiverId === userId) partners.add(m.senderId)
  })

  const convs = Array.from(partners).map(partnerId => {
    const convMessages = messages.filter((m: any) => (m.senderId === userId && m.receiverId === partnerId) || (m.senderId === partnerId && m.receiverId === userId))
    convMessages.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    const lastMessage = convMessages[convMessages.length - 1]
    return { id: `conv-${userId}-${partnerId}`, participants: [userId, partnerId], lastMessage, updatedAt: lastMessage?.timestamp || new Date().toISOString() }
  }).sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  res.json(convs)
})

// Get messages between two users
router.get('/:user1/:user2', requireAuth, (req, res) => {
  const { user1, user2 } = req.params
  const db = getDb()
  const msgs = db.data.messages.filter((m: any) => (m.senderId === user1 && m.receiverId === user2) || (m.senderId === user2 && m.receiverId === user1))
  msgs.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
  res.json(msgs)
})

// Send message
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  const { senderId, receiverId, content } = req.body
  if (!senderId || !receiverId || !content) return res.status(400).json({ message: 'Missing fields' })

  const db = getDb()
  const message = { id: `m${db.data.messages.length + 1}`, senderId, receiverId, content, timestamp: new Date().toISOString(), isRead: false }
  db.data.messages.push(message)
  await saveDb()

  // Broadcast via socket and create a notification
  try {
    const { emitToUser } = require('../sockets')
    emitToUser(receiverId, 'message:new', message)

    // create notification for receiver
    const db2 = getDb()
    db2.data.notifications = db2.data.notifications || []
    const sender = db2.data.users.find((u: any) => u.id === senderId)
    const notif = {
      id: `n${db2.data.notifications.length + 1}`,
      userId: receiverId,
      type: 'message',
      title: `New message from ${sender ? sender.name : 'Someone'}`,
      content: content,
      read: false,
      createdAt: Date.now()
    }
    db2.data.notifications.push(notif)
    await saveDb()
    try { emitToUser(receiverId, 'notification:new', notif) } catch (e) {}
  } catch (err) {
    // ignore if sockets not initialized
  }

  res.json(message)
})

export default router
