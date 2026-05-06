import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import compression from 'compression'
import { rateLimiter } from './middleware/rateLimiter.js'
import { errorHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import taskRoutes from './routes/task.routes.js'
import aiRoutes from './routes/ai.routes.js'
import userRoutes from './routes/user.routes.js'
import analyticsRoutes from './routes/analytics.routes.js'
import notificationRoutes from './routes/notification.routes.js'

const app = express()

// Security headers — absolute first
app.use(helmet())

// CORS — whitelist only the client origin
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true,        // required for cookies (refresh token)
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}))

// Rate limiting before body parsing (cheaper rejection)
app.use('/api', rateLimiter)

// Body parsers
app.use(express.json({ limit: '10mb' }))  // increased for avatar uploads
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())

// Logging + compression
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'))
app.use(compression())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/users', userRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/notifications', notificationRoutes)

// Health check (no auth, no rate limit)
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }))

// 404 fallthrough
app.use((req, res) => res.status(404).json({ message: 'Route not found' }))

// Global error handler — MUST be last, MUST have 4 params
app.use(errorHandler)

export default app