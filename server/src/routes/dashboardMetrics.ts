import { Router } from 'express'
import { getDb } from '../models/db'
import { requireAuth } from '../middleware/auth'

const router = Router()

// GET /api/dashboard/metrics
// Returns simple metrics: messages per day (last 14 days) and active users per day
router.get('/metrics', requireAuth, (req, res) => {
  const db = getDb()
  const messages = db.data.messages || []
  const users = db.data.users || []

  const days = 14
  const now = Date.now()
  const dayMs = 1000 * 60 * 60 * 24
  const messagesPerDay: { date: string, count: number }[] = []
  const activeUsersPerDay: { date: string, activeUsers: number }[] = []

  for (let i = days - 1; i >= 0; i--) {
    const start = new Date(now - i * dayMs)
    start.setHours(0,0,0,0)
    const end = new Date(start.getTime() + dayMs)

    const msgs = messages.filter((m: any) => {
      const t = new Date(m.timestamp).getTime()
      return t >= start.getTime() && t < end.getTime()
    })

    const activeUsersSet = new Set<string>()
    msgs.forEach((m: any) => { activeUsersSet.add(m.senderId); activeUsersSet.add(m.receiverId) })

    messagesPerDay.push({ date: start.toISOString().slice(0,10), count: msgs.length })
    activeUsersPerDay.push({ date: start.toISOString().slice(0,10), activeUsers: activeUsersSet.size })
  }

  // overall active users (users with messages in last 30 days)
  const recent30Start = now - 30 * dayMs
  const overallActiveUsers = new Set<string>()
  messages.forEach((m: any) => { const t = new Date(m.timestamp).getTime(); if (t >= recent30Start) { overallActiveUsers.add(m.senderId); overallActiveUsers.add(m.receiverId) } })

  res.json({ messagesPerDay, activeUsersPerDay, overallActiveCount: overallActiveUsers.size })
})

export default router
