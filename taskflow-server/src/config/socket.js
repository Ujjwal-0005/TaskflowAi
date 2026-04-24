import { Server } from 'socket.io'
import { verifyAccessToken } from '../utils/jwt.utils.js'

let io

export function initSocket(server) {
    io = new Server(server, {
        cors: { origin: process.env.CLIENT_URL, credentials: true },
        pingTimeout: 60000,
    })

    // Auth middleware — reject unauthenticated socket connections
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token
        if (!token) return next(new Error('No token'))
        try {
            socket.user = verifyAccessToken(token)
            next()
        } catch { next(new Error('Invalid token')) }
    })

    io.on('connection', (socket) => {
        // Each user joins their own private room for targeted events
        socket.join(`user:${socket.user.id}`)
        console.log(`Socket connected: ${socket.user.id}`)

        socket.on('disconnect', () =>
            console.log(`Socket disconnected: ${socket.user.id}`)
        )
    })

    return io
}

// Emit to a specific user from any service
export function emitToUser(userId, event, data) {
    io?.to(`user:${userId}`).emit(event, data)
}