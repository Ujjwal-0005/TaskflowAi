import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { useTaskStore } from '@/store/taskStore'
import { useUIStore } from '@/store/uiStore'
import toast from 'react-hot-toast'
import * as api from '@/services/api'

export function useSocket() {
    const socketRef = useRef(null)
    const syncTask = useTaskStore(s => s.syncTask)
    const addNotif = useUIStore(s => s.addNotification)
    const setTaskNotifications = useUIStore(s => s.setTaskNotifications)

    useEffect(() => {
        const token = localStorage.getItem('accessToken')
        if (!token) return

        const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://127.0.0.1:5000'
        const socket = io(socketUrl, {
            auth: { token },
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
        })
        socketRef.current = socket

        // Task real-time events → sync to Zustand store
        socket.on('task:created', (task) => syncTask('task:created', task))
        socket.on('task:updated', (task) => syncTask('task:updated', task))
        socket.on('task:deleted', (task) => syncTask('task:deleted', task))

        // Notification events
        socket.on('notification:new', (notif) => {
            addNotif(notif)
            toast(notif.title, { icon: '🔔', duration: 4000 })
        })

        socket.on('connect_error', (err) =>
            console.warn('Socket error:', err.message)
        )

        // Fetch initial task notifications
        fetchTaskNotifications()

        return () => socket.disconnect()
    }, [syncTask, addNotif, setTaskNotifications])

    const fetchTaskNotifications = async () => {
        try {
            const response = await api.get('/notifications/tasks')
            console.log('[useSocket] Task notifications response:', response.data)
            setTaskNotifications(response.data.data || [])
        } catch (error) {
            console.error('Failed to fetch task notifications:', error.response?.status, error.response?.data || error.message)
        }
    }

    return socketRef
}