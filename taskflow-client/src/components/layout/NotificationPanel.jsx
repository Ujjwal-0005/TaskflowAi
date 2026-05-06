import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import * as api from '@/services/api'
import toast from 'react-hot-toast'

export default function NotificationPanel() {
    const {
        notificationPanelOpen,
        closeNotificationPanel,
        taskNotifications,
        setTaskNotifications,
    } = useUIStore()

    const [loading, setLoading] = useState(false)

    // Fetch task notifications when panel opens
    useEffect(() => {
        if (notificationPanelOpen) {
            fetchTaskNotifications()
        }
    }, [notificationPanelOpen])

    // Debug: log taskNotifications whenever it changes
    useEffect(() => {
        console.log('[NotificationPanel] taskNotifications updated:', taskNotifications)
    }, [taskNotifications])

    const fetchTaskNotifications = async () => {
        setLoading(true)
        try {
            const response = await api.get('/notifications/tasks')
            setTaskNotifications(response.data.data || [])
        } catch (error) {
            console.error('Failed to fetch notifications:', error.response?.status, error.response?.data || error.message)
            const errorMsg = error.response?.data?.message || 'Failed to fetch tasks'
            toast.error(errorMsg)
        } finally {
            setLoading(false)
        }
    }

    const getPriorityColor = (priority) => {
        const colors = {
            urgent: 'text-red-400',
            high: 'text-orange-400',
            medium: 'text-yellow-400',
            low: 'text-green-400',
        }
        return colors[priority] || 'text-gray-400'
    }

    const getStatusIcon = (status) => {
        const icons = {
            todo: '○',
            'in-progress': '◐',
            review: '◔',
            done: '✓',
        }
        return icons[status] || '○'
    }

    const hasNotifications = taskNotifications.some(group => group.tasks && group.tasks.length > 0)

    return (
        <AnimatePresence>
            {notificationPanelOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={closeNotificationPanel}
                        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm"
                    />

                    {/* Panel */}
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute right-6 top-20 z-50 w-96 max-w-[calc(100vw-2rem)] 
                        bg-gray-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-gray-800/50">
                            <div>
                                <h3 className="text-sm font-semibold text-white">Tasks</h3>
                                <p className="text-xs text-gray-400 mt-0.5">
                                    Your upcoming tasks
                                </p>
                            </div>
                            <button
                                onClick={closeNotificationPanel}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Notifications List */}
                        <div className="max-h-[500px] overflow-y-auto">
                            {loading ? (
                                <div className="px-4 py-8 text-center text-gray-400 text-sm">
                                    <p>Loading...</p>
                                </div>
                            ) : !hasNotifications ? (
                                <div className="px-4 py-8 text-center text-gray-400 text-sm">
                                    <p>✨ No tasks assigned</p>
                                </div>
                            ) : (
                                taskNotifications.map((group, groupIdx) => (
                                    group.tasks && group.tasks.length > 0 && (
                                        <motion.div
                                            key={group.label}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: groupIdx * 0.05 }}
                                        >
                                            {/* Date Group Header */}
                                            <div className="sticky top-0 px-4 py-2 bg-gray-800/80 backdrop-blur border-b border-white/5 z-10">
                                                <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                                                    {group.label}
                                                </h4>
                                                <p className="text-xs text-gray-500 mt-0.5">
                                                    {group.tasks.length} task{group.tasks.length !== 1 ? 's' : ''}
                                                </p>
                                            </div>

                                            {/* Tasks in Group */}
                                            {group.tasks.map((task) => (
                                                <motion.div
                                                    key={task._id}
                                                    initial={{ opacity: 0, x: 20 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    className="px-4 py-3 border-b border-white/5 transition-colors cursor-pointer
                                                    hover:bg-gray-800/50"
                                                    onClick={() => {
                                                        window.location.href = task.link
                                                    }}
                                                >
                                                    <div className="flex items-start gap-3">
                                                        {/* Status Indicator */}
                                                        <div className={`mt-1 text-lg ${getPriorityColor(task.priority)}`}>
                                                            {getStatusIcon(task.status)}
                                                        </div>

                                                        {/* Task Info */}
                                                        <div className="flex-1 min-w-0">
                                                            <h5 className="text-sm font-medium text-white truncate">
                                                                {task.title}
                                                            </h5>
                                                            {task.body && (
                                                                <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                                                                    {task.body}
                                                                </p>
                                                            )}

                                                            {/* Metadata */}
                                                            <div className="flex items-center gap-2 mt-2">
                                                                <span className={`text-xs px-2 py-1 rounded-full bg-opacity-20 ${getPriorityColor(task.priority)} bg-gray-700`}>
                                                                    {task.priority}
                                                                </span>
                                                                <span className="text-xs text-gray-500">
                                                                    {task.status === 'done' ? '✓ Done' : task.status.replace('-', ' ')}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </motion.div>
                                    )
                                ))
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}
