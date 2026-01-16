import { Router } from 'express'
import { getDb, saveDb } from '../models/db'
import { requireAuth } from '../middleware/auth'

const router = Router()

// Get all teams for a user
router.get('/user/:userId', requireAuth, (req, res) => {
  const { userId } = req.params
  const db = getDb()
  const teams = db.data.teams.filter((t: any) =>
    t.entrepreneurId === userId || t.investorId === userId
  )
  res.json(teams)
})

// Get team by ID
router.get('/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const db = getDb()
  const team = db.data.teams.find((t: any) => t.id === id)
  if (!team) return res.status(404).json({ message: 'Team not found' })
  res.json(team)
})

// Get all teams
router.get('/', requireAuth, (req, res) => {
  const db = getDb()
  res.json(db.data.teams)
})

export default router