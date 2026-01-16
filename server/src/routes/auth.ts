import { Router } from 'express'
import bcrypt from 'bcryptjs'
// Use require for jsonwebtoken to avoid typing overloads in TS compile
const jwt: any = require('jsonwebtoken')
import { getDb, saveDb } from '../models/db'
import { v4 as uuidv4 } from 'uuid'

const router = Router()

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body
  if (!name || !email || !password || !role) return res.status(400).json({ message: 'Missing fields' })

  const db = getDb()
  const existing = db.data.users.find((u: any) => u.email === email)
  if (existing) return res.status(400).json({ message: 'Email already in use' })

  const hashed = await bcrypt.hash(password, 10)
  const newUser = {
    id: `${role[0]}${db.data.users.length + 1}`,
    name,
    email,
    password: hashed,
    role,
    avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
    bio: '',
    isOnline: true,
    createdAt: new Date().toISOString()
  }

  db.data.users.push(newUser)
  await saveDb()

  const secret = (process.env.JWT_SECRET || 'secret') as any
  const token = jwt.sign({ userId: newUser.id }, secret, { expiresIn: process.env.TOKEN_EXPIRATION || '7d' })
  res.json({ user: { ...newUser, password: undefined }, token })
})

// Login
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body
  console.log('Login attempt', email, role)
  if (!email || !password || !role) return res.status(400).json({ message: 'Missing fields' })

  const db = getDb()
  const user = db.data.users.find((u: any) => u.email === email && u.role === role)
  if (!user) {
    console.log('User not found for', email, role)
    return res.status(400).json({ message: 'Invalid credentials' })
  }

  const ok = await bcrypt.compare(password, user.password || '')
  if (!ok) {
    console.log('Invalid password for', email)
    return res.status(400).json({ message: 'Invalid credentials' })
  }

  const secret = (process.env.JWT_SECRET || 'secret') as any
  const token = jwt.sign({ userId: user.id }, secret, { expiresIn: process.env.TOKEN_EXPIRATION || '7d' })
  console.log('Login success for', email)
  res.json({ user: { ...user, password: undefined }, token })
})

// Forgot password - returns token for testing (would email in real app)
router.post('/forgot', async (req, res) => {
  const { email } = req.body
  if (!email) return res.status(400).json({ message: 'Missing email' })

  const db = getDb()
  const user = db.data.users.find((u: any) => u.email === email)
  if (!user) return res.status(400).json({ message: 'No account with that email' })

  const token = Math.random().toString(36).substring(2, 15)
  const expiresAt = Date.now() + 1000 * 60 * 60 // 1 hour
  db.data.resetTokens = db.data.resetTokens || []
  db.data.resetTokens.push({ token, userId: user.id, expiresAt })
  await saveDb()

  // In production we'd email the token. For testing, return it in response.
  res.json({ message: 'Reset token generated', token })
})

// Reset password
router.post('/reset', async (req, res) => {
  const { token, newPassword } = req.body
  if (!token || !newPassword) return res.status(400).json({ message: 'Missing fields' })

  const db = getDb()
  db.data.resetTokens = db.data.resetTokens || []
  const recordIdx = db.data.resetTokens.findIndex((r: any) => r.token === token && r.expiresAt > Date.now())
  if (recordIdx === -1) return res.status(400).json({ message: 'Invalid or expired token' })

  const userId = db.data.resetTokens[recordIdx].userId
  const userIdx = db.data.users.findIndex((u: any) => u.id === userId)
  if (userIdx === -1) return res.status(404).json({ message: 'User not found' })

  const hashed = await bcrypt.hash(newPassword, 10)
  db.data.users[userIdx].password = hashed

  // remove token
  db.data.resetTokens.splice(recordIdx, 1)
  await saveDb()

  res.json({ message: 'Password reset successfully' })
})

export default router
