import 'dotenv/config'
import http from 'http'
import app from './app.js'
import { connectDB } from './config/db.js'
import { connectRedis } from './config/redis.js'
import { initSocket } from './config/socket.js'

const PORT = process.env.PORT || 5000
const server = http.createServer(app)

// Initialize Socket.IO
initSocket(server)

async function startServer() {
    try {
        // Validate Gemini API key is configured
        if (!process.env.GEMINI_API_KEY) {
            console.warn('⚠️  GEMINI_API_KEY not configured — AI features will not work')
            console.warn('   Get one from: https://makersuite.google.com/app/apikey')
        } else if (process.env.GEMINI_API_KEY.length < 20) {
            console.warn('⚠️  GEMINI_API_KEY looks invalid (too short)')
        } else {
            console.log('✓ Gemini API key configured')
        }

        await connectDB()
        await connectRedis()

        server.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
        })
    } catch (error) {
        console.error('Failed to start server:', error)
        process.exit(1)
    }
}

startServer()
