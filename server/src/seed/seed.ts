import { initDb, getDb, saveDb } from '../models/db'
import fs from 'fs'
import path from 'path'

const seedData = async () => {
  await initDb()
  const db = getDb()

  // Ensure demo users exist and have a known password (password: "password123")
  {
    const hashed = await (await import('bcryptjs')).hash('password123', 10)
    const demoUsers = [
      {
        id: 'e1',
        name: 'Sarah Johnson',
        email: 'sarah@techwave.io',
        role: 'entrepreneur',
        avatarUrl: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg',
        bio: 'Serial entrepreneur with 10+ years of experience in SaaS and fintech.',
        startupName: 'TechWave AI',
        pitchSummary: 'AI-powered financial analytics platform helping SMBs make data-driven decisions.',
        fundingNeeded: '$1.5M',
        industry: 'FinTech',
        location: 'San Francisco, CA',
        foundedYear: 2021,
        teamSize: 12,
        isOnline: true,
        createdAt: '2023-01-15T09:24:00Z',
        password: hashed,
        team: [
          { id: 't1', name: 'Sarah Johnson', role: 'Founder & CEO', avatarUrl: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg' },
          { id: 't2', name: 'Alex Johnson', role: 'CTO', avatarUrl: 'https://images.pexels.com/photos/2379005/pexels-photo-2379005.jpeg' },
          { id: 't3', name: 'Jessica Chen', role: 'Head of Product', avatarUrl: 'https://images.pexels.com/photos/773371/pexels-photo-773371.jpeg' }
        ],
        funding: {
          currentRound: '$1.5M',
          valuation: '$8M - $12M',
          previousFunding: '$750K Seed (2022)',
          timeline: [
            { round: 'Pre-seed', status: 'completed' },
            { round: 'Seed', status: 'completed' },
            { round: 'Series A', status: 'in-progress' }
          ]
        },
        documents: [
          { id: 'd1', name: 'Pitch Deck', type: 'presentation', updatedAt: '2024-11-15T10:00:00Z' },
          { id: 'd2', name: 'Business Plan', type: 'document', updatedAt: '2024-12-01T10:00:00Z' },
          { id: 'd3', name: 'Financial Projections', type: 'spreadsheet', updatedAt: '2024-12-15T10:00:00Z' }
        ]
      },
      {
        id: 'e2',
        name: 'David Chen',
        email: 'david@greenlife.co',
        role: 'entrepreneur',
        avatarUrl: 'https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg',
        bio: 'Environmental scientist turned entrepreneur. Passionate about sustainable solutions.',
        startupName: 'GreenLife Solutions',
        pitchSummary: 'Biodegradable packaging alternatives for consumer goods and food industry.',
        fundingNeeded: '$2M',
        industry: 'CleanTech',
        location: 'Portland, OR',
        foundedYear: 2020,
        teamSize: 8,
        isOnline: false,
        createdAt: '2022-03-10T14:35:00Z',
        password: hashed,
        team: [
          { id: 't4', name: 'David Chen', role: 'Founder & CEO', avatarUrl: 'https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg' },
          { id: 't5', name: 'Maria Rodriguez', role: 'COO', avatarUrl: 'https://images.pexels.com/photos/774095/pexels-photo-774095.jpeg' }
        ],
        funding: {
          currentRound: '$2M',
          valuation: '$6M - $10M',
          previousFunding: '$500K Seed (2021)',
          timeline: [
            { round: 'Pre-seed', status: 'completed' },
            { round: 'Seed', status: 'completed' },
            { round: 'Series A', status: 'in-progress' }
          ]
        },
        documents: [
          { id: 'd4', name: 'Pitch Deck', type: 'presentation', updatedAt: '2024-11-20T10:00:00Z' },
          { id: 'd5', name: 'Business Plan', type: 'document', updatedAt: '2024-12-05T10:00:00Z' }
        ]
      },
      {
        id: 'i1',
        name: 'Michael Rodriguez',
        email: 'michael@vcinnovate.com',
        role: 'investor',
        avatarUrl: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg',
        bio: 'Early-stage investor with focus on B2B SaaS and fintech.',
        investmentInterests: ['FinTech', 'SaaS', 'AI/ML'],
        investmentStage: ['Seed', 'Series A'],
        portfolioCompanies: ['PayStream', 'DataSense', 'CloudSecure'],
        totalInvestments: 12,
        minimumInvestment: '$250K',
        maximumInvestment: '$1.5M',
        location: 'San Francisco, CA',
        isOnline: true,
        createdAt: '2020-05-18T10:15:00Z',
        password: hashed,
        investmentStats: {
          successfulExits: 4,
          avgROI: '3.2x',
          activeInvestments: 8
        },
        investmentFocus: [
          { sector: 'SaaS & B2B', percentage: 75 },
          { sector: 'FinTech', percentage: 60 },
          { sector: 'HealthTech', percentage: 40 }
        ]
      },
      {
        id: 'i2',
        name: 'Sarah Chen',
        email: 'sarah@angelventures.com',
        role: 'investor',
        avatarUrl: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg',
        bio: 'Angel investor passionate about healthcare and education technology.',
        investmentInterests: ['HealthTech', 'EdTech', 'CleanTech'],
        investmentStage: ['Pre-seed', 'Seed'],
        portfolioCompanies: ['MediCare AI', 'EduLearn', 'GreenTech'],
        totalInvestments: 8,
        minimumInvestment: '$50K',
        maximumInvestment: '$500K',
        location: 'New York, NY',
        isOnline: false,
        createdAt: '2021-03-12T09:20:00Z',
        password: hashed,
        investmentStats: {
          successfulExits: 2,
          avgROI: '2.8x',
          activeInvestments: 6
        },
        investmentFocus: [
          { sector: 'HealthTech', percentage: 70 },
          { sector: 'EdTech', percentage: 60 },
          { sector: 'CleanTech', percentage: 40 }
        ]
      },
      {
        id: 'i3',
        name: 'David Kumar',
        email: 'david@techfund.co',
        role: 'investor',
        avatarUrl: 'https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg',
        bio: 'VC partner focusing on enterprise software and AI startups.',
        investmentInterests: ['Enterprise Software', 'AI/ML', 'Cybersecurity'],
        investmentStage: ['Series A', 'Series B'],
        portfolioCompanies: ['SecureAI', 'EnterpriseFlow', 'DataGuard'],
        totalInvestments: 15,
        minimumInvestment: '$1M',
        maximumInvestment: '$5M',
        location: 'Boston, MA',
        isOnline: true,
        createdAt: '2019-08-25T14:45:00Z',
        password: hashed,
        investmentStats: {
          successfulExits: 6,
          avgROI: '4.1x',
          activeInvestments: 9
        },
        investmentFocus: [
          { sector: 'Enterprise Software', percentage: 80 },
          { sector: 'AI/ML', percentage: 65 },
          { sector: 'Cybersecurity', percentage: 55 }
        ]
      }
    ]

    demoUsers.forEach(u => {
      const idx = db.data.users.findIndex((existing: any) => existing.email === u.email)
      if (idx === -1) {
        db.data.users.push(u)
      } else {
        // Update existing user fields but keep the same id if present
        db.data.users[idx] = { ...db.data.users[idx], ...u, id: db.data.users[idx].id || u.id }
      }
    })
  }

  if (db.data.messages.length === 0) {
    db.data.messages = [
      { id: 'm1', senderId: 'e1', receiverId: 'i1', content: 'Thanks for connecting.', timestamp: '2023-08-15T10:15:00Z', isRead: true }
    ]
  }

  if (db.data.collaborationRequests.length === 0) {
    db.data.collaborationRequests = [
      { id: 'req1', investorId: 'i1', entrepreneurId: 'e1', message: "I'd like to explore potential investment in TechWave AI.", status: 'pending', createdAt: '2023-08-10T15:30:00Z' }
    ]
  }

  if (!db.data.notifications || db.data.notifications.length === 0) {
    db.data.notifications = [
      { id: 'n1', userId: 'e1', type: 'message', title: 'New message from Michael', content: 'Michael sent you a message', read: false, createdAt: Date.now() - 1000 * 60 * 5 },
      { id: 'n2', userId: 'e1', type: 'collaboration', title: 'New collaboration request', content: "Michael wants to invest in TechWave AI.", read: false, createdAt: Date.now() - 1000 * 60 * 60 },
      { id: 'n3', userId: 'i1', type: 'message', title: 'New message from Sarah', content: 'Sarah replied to your message', read: false, createdAt: Date.now() - 1000 * 60 * 60 * 24 }
    ]
  }

  await saveDb()
  console.log('Seeding complete')
}

seedData().catch(err => {
  console.error(err)
  process.exit(1)
})
