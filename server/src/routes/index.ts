import { Router } from 'express'
import authRoutes from './auth'
import usersRoutes from './users'
import messagesRoutes from './messages'
import collaborationRoutes from './collaboration'
import documentsRoutes from './documents'
import notificationsRoutes from './notifications'
import dashboardRoutes from './dashboard'
import dashboardMetricsRoutes from './dashboardMetrics'
import profileRoutes from './profile'
import teamsRoutes from './teams'

const router = Router()

router.use('/auth', authRoutes)
router.use('/users', usersRoutes)
router.use('/messages', messagesRoutes)
router.use('/collaboration', collaborationRoutes)
router.use('/documents', documentsRoutes)
router.use('/notifications', notificationsRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/dashboard', dashboardMetricsRoutes)
router.use('/profile', profileRoutes)
router.use('/teams', teamsRoutes)

export default router
