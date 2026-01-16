import { Router } from 'express'
import { getDb, saveDb } from '../models/db'
import { requireAuth } from '../middleware/auth'

const router = Router()

// Get requests for entrepreneur
router.get('/entrepreneur/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const db = getDb()
  const requests = db.data.collaborationRequests.filter((r: any) => r.entrepreneurId === id)
  res.json(requests)
})

// Get requests from investor
router.get('/investor/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const db = getDb()
  const requests = db.data.collaborationRequests.filter((r: any) => r.investorId === id)
  res.json(requests)
})

// Create request
router.post('/', requireAuth, async (req, res) => {
  const { investorId, entrepreneurId, message } = req.body
  if (!investorId || !entrepreneurId || !message) return res.status(400).json({ message: 'Missing fields' })

  const db = getDb()
  const newReq = { id: `req${db.data.collaborationRequests.length + 1}`, investorId, entrepreneurId, message, status: 'pending', createdAt: new Date().toISOString() }
  db.data.collaborationRequests.push(newReq)
  await saveDb()

  // create notification for entrepreneur
  try {
    const { emitToUser } = require('../sockets')
    const db2 = getDb()
    db2.data.notifications = db2.data.notifications || []
    const investor = db2.data.users.find((u: any) => u.id === investorId)
    const notif = {
      id: `n${db2.data.notifications.length + 1}`,
      userId: entrepreneurId,
      type: 'collaboration',
      title: `New collaboration request from ${investor ? investor.name : 'Investor'}`,
      content: message,
      read: false,
      createdAt: Date.now()
    }
    db2.data.notifications.push(notif)
    await saveDb()
    try { emitToUser(entrepreneurId, 'notification:new', notif) } catch (e) {}
  } catch (e) {}

  res.json(newReq)
})

// Update status
router.put('/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const { status } = req.body
  if (!['pending', 'accepted', 'rejected', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Invalid status' })
  const db = getDb()
  const idx = db.data.collaborationRequests.findIndex((r: any) => r.id === id)
  if (idx === -1) return res.status(404).json({ message: 'Not found' })
  const request = db.data.collaborationRequests[idx]
  request.status = status
  await saveDb()
  
  // If accepted, create a team
  if (status === 'accepted') {
    const entrepreneur = db.data.users.find((u: any) => u.id === request.entrepreneurId)
    const investor = db.data.users.find((u: any) => u.id === request.investorId)
    
    if (entrepreneur && investor) {
      const teamId = `team${db.data.teams.length + 1}`
      const newTeam = {
        id: teamId,
        name: `${entrepreneur.startupName} x ${investor.name}`,
        entrepreneurId: request.entrepreneurId,
        investorId: request.investorId,
        status: 'active',
        createdAt: new Date().toISOString(),
        collaborationRequestId: request.id
      }
      db.data.teams.push(newTeam)
      await saveDb()
      
      // Update the request with team ID
      request.teamId = teamId
      
      // Create notifications for both parties
      const entrepreneurNotif = {
        id: `n${db.data.notifications.length + 1}`,
        userId: request.entrepreneurId,
        type: 'collaboration',
        title: 'Collaboration Request Accepted!',
        content: `Your collaboration request with ${investor.name} has been accepted. A team has been formed.`,
        read: false,
        createdAt: Date.now()
      }
      db.data.notifications.push(entrepreneurNotif)
      
      const investorNotif = {
        id: `n${db.data.notifications.length + 2}`,
        userId: request.investorId,
        type: 'collaboration',
        title: 'Collaboration Request Accepted!',
        content: `Your collaboration request with ${entrepreneur.name} (${entrepreneur.startupName}) has been accepted. A team has been formed.`,
        read: false,
        createdAt: Date.now()
      }
      db.data.notifications.push(investorNotif)
      await saveDb()
      
      // Emit notifications
      try {
        const { emitToUser } = require('../sockets')
        emitToUser(request.entrepreneurId, 'notification:new', entrepreneurNotif)
        emitToUser(request.investorId, 'notification:new', investorNotif)
        emitToUser(request.entrepreneurId, 'collaboration:updated', request)
        emitToUser(request.investorId, 'collaboration:updated', request)
      } catch (e) {}
    }
  }
  
  res.json(request)
})

export default router
