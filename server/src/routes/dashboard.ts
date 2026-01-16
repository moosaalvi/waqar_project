import { Router } from 'express'
import { getDb } from '../models/db'
import { requireAuth } from '../middleware/auth'

const router = Router()

// GET /api/dashboard/summary
// Returns top-level counts and recent activity for the dashboard
router.get('/summary', requireAuth, (req, res) => {
  const db = getDb()
  const users = db.data.users || []
  const messages = db.data.messages || []
  const notifications = db.data.notifications || []
  const documents = db.data.documents || []
  const collaboration = db.data.collaborationRequests || []

  const totalUsers = users.length
  const totalMessages = messages.length
  const unreadNotifications = notifications.filter((n: any) => !n.read).length
  const totalDocuments = documents.length
  const pendingCollaboration = collaboration.filter((c: any) => c.status === 'pending').length

  // recent messages (latest 10)
  const recentMessages = [...messages].sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10)

  // recent notifications (latest 10)
  const recentNotifications = [...notifications].sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 10)

  res.json({
    totalUsers,
    totalMessages,
    unreadNotifications,
    totalDocuments,
    pendingCollaboration,
    recentMessages,
    recentNotifications
  })
})

// GET /api/dashboard/user-stats
// Returns user-specific stats for dashboard
router.get('/user-stats', requireAuth, (req, res) => {
  const userId = (req as any).userId
  const db = getDb()
  const collaboration = db.data.collaborationRequests || []

  // For entrepreneur
  const pendingRequests = collaboration.filter((c: any) => c.entrepreneurId === userId && c.status === 'pending').length
  const totalConnections = collaboration.filter((c: any) => c.entrepreneurId === userId && c.status === 'accepted').length
  const upcomingMeetings = 0 // TODO: implement meetings feature
  const profileViews = 24 // placeholder, can be tracked separately

  // For investor
  const sentRequests = collaboration.filter((c: any) => c.investorId === userId).length
  const acceptedRequests = collaboration.filter((c: any) => c.investorId === userId && c.status === 'accepted').length

  res.json({
    pendingRequests,
    totalConnections,
    upcomingMeetings,
    profileViews,
    sentRequests,
    acceptedRequests
  })
})

export default router
