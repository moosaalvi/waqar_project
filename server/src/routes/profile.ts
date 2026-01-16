import { Router } from 'express'
import { getDb, saveDb } from '../models/db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

// Get profile data for a user
router.get('/:id', requireAuth, (req: AuthRequest, res) => {
  const { id } = req.params
  const db = getDb()
  const user = db.data.users.find((u: any) => u.id === id)
  if (!user) return res.status(404).json({ message: 'User not found' })

  // Return profile data (team, funding, documents, etc.)
  const profileData = {
    team: user.team || [],
    funding: user.funding || {},
    documents: user.documents || [],
    investmentStats: user.investmentStats || {},
    investmentFocus: user.investmentFocus || []
  }

  res.json(profileData)
})

// Update profile data
router.put('/:id', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  const updates = req.body

  // Only allow users to update their own profile
  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  // Update profile fields
  if (updates.team) db.data.users[idx].team = updates.team
  if (updates.funding) db.data.users[idx].funding = updates.funding
  if (updates.documents) db.data.users[idx].documents = updates.documents
  if (updates.investmentStats) db.data.users[idx].investmentStats = updates.investmentStats
  if (updates.investmentFocus) db.data.users[idx].investmentFocus = updates.investmentFocus

  await saveDb()
  res.json({ message: 'Profile updated successfully' })
})

// Add team member
router.post('/:id/team', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  const { name, role, avatarUrl } = req.body

  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const user = db.data.users[idx]
  if (!user.team) user.team = []

  const newMember = {
    id: `t${Date.now()}`,
    name,
    role,
    avatarUrl: avatarUrl || 'https://images.pexels.com/photos/774095/pexels-photo-774095.jpeg'
  }

  user.team.push(newMember)
  await saveDb()
  res.json(newMember)
})

// Update team member
router.put('/:id/team/:memberId', requireAuth, async (req: AuthRequest, res) => {
  const { id, memberId } = req.params
  const updates = req.body

  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const user = db.data.users[idx]
  if (!user.team) return res.status(404).json({ message: 'Team member not found' })

  const memberIdx = user.team.findIndex((m: any) => m.id === memberId)
  if (memberIdx === -1) return res.status(404).json({ message: 'Team member not found' })

  user.team[memberIdx] = { ...user.team[memberIdx], ...updates }
  await saveDb()
  res.json(user.team[memberIdx])
})

// Delete team member
router.delete('/:id/team/:memberId', requireAuth, async (req: AuthRequest, res) => {
  const { id, memberId } = req.params

  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const user = db.data.users[idx]
  if (!user.team) return res.status(404).json({ message: 'Team member not found' })

  user.team = user.team.filter((m: any) => m.id !== memberId)
  await saveDb()
  res.json({ message: 'Team member deleted' })
})

// Add document
router.post('/:id/documents', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  const { name, type, url } = req.body

  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const user = db.data.users[idx]
  if (!user.documents) user.documents = []

  const newDoc = {
    id: `d${Date.now()}`,
    name,
    type: type || 'document',
    url,
    updatedAt: new Date().toISOString()
  }

  user.documents.push(newDoc)
  await saveDb()
  res.json(newDoc)
})

// Delete document
router.delete('/:id/documents/:docId', requireAuth, async (req: AuthRequest, res) => {
  const { id, docId } = req.params

  if (req.userId !== id) return res.status(403).json({ message: 'Forbidden' })

  const db = getDb()
  const idx = db.data.users.findIndex((u: any) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })

  const user = db.data.users[idx]
  if (!user.documents) return res.status(404).json({ message: 'Document not found' })

  user.documents = user.documents.filter((d: any) => d.id !== docId)
  await saveDb()
  res.json({ message: 'Document deleted' })
})

export default router