import Notification from '../models/Notification.model.js'
import Task from '../models/Task.model.js'
import { ApiError } from '../utils/apiError.js'

// Helper function to get date label
function getDateLabel(date) {
    if (!date) return 'No due date'

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const taskDate = new Date(date)
    taskDate.setHours(0, 0, 0, 0)

    if (taskDate.getTime() === today.getTime()) return 'Today'
    if (taskDate.getTime() === tomorrow.getTime()) return 'Tomorrow'

    const daysUntil = Math.floor((taskDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (daysUntil > 0 && daysUntil < 7) {
        return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][taskDate.getDay()]
    }

    return taskDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// Get tasks organized by due date as notifications
export async function getTaskNotifications(userId) {
    const tasks = await Task.find({ user: userId, isArchived: false })
        .select('_id title description status priority dueDate completedAt createdAt')
        .sort({ dueDate: 1, createdAt: 1 })
        .lean()

    console.log(`[Notifications] Found ${tasks.length} tasks for user ${userId}`)

    // Group tasks by date
    const grouped = {}

    tasks.forEach(task => {
        const label = getDateLabel(task.dueDate)
        if (!grouped[label]) {
            grouped[label] = []
        }
        grouped[label].push({
            _id: task._id,
            title: task.title,
            body: task.description || '',
            type: 'task_due',
            status: task.status,
            priority: task.priority,
            isRead: false,
            link: `/tasks/${task._id}`,
            createdAt: task.dueDate || task.createdAt,
            meta: { taskId: task._id, status: task.status, priority: task.priority }
        })
    })

    // Order the groups: Today, Tomorrow, then by date
    const orderedGroups = []

    for (const label of Object.keys(grouped)) {
        if (label === 'Today') {
            orderedGroups.unshift({ label: 'Today', tasks: grouped[label] })
        } else if (label === 'Tomorrow') {
            const todayIndex = orderedGroups.findIndex(g => g.label === 'Today')
            if (todayIndex >= 0) {
                orderedGroups.splice(todayIndex + 1, 0, { label: 'Tomorrow', tasks: grouped[label] })
            } else {
                orderedGroups.unshift({ label: 'Tomorrow', tasks: grouped[label] })
            }
        } else {
            orderedGroups.push({ label, tasks: grouped[label] })
        }
    }

    console.log(`[Notifications] Grouped into ${orderedGroups.length} date groups`, orderedGroups.map(g => `${g.label}(${g.tasks.length})`))

    return orderedGroups
}

export async function getNotifications(userId, query = {}) {
    const { limit = 20, page = 1, unreadOnly = false } = query
    const skip = (page - 1) * limit

    const filter = { user: userId }
    if (unreadOnly) filter.isRead = false

    const [notifications, total] = await Promise.all([
        Notification.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip)
            .lean(),
        Notification.countDocuments(filter)
    ])

    return {
        data: notifications,
        total,
        page,
        pages: Math.ceil(total / limit),
    }
}

export async function getUnreadCount(userId) {
    return Notification.countDocuments({ user: userId, isRead: false })
}

export async function markAsRead(userId, notificationId) {
    const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, user: userId },
        { isRead: true },
        { new: true }
    )

    if (!notification) {
        throw new ApiError(404, 'Notification not found')
    }

    return notification
}

export async function markAllAsRead(userId) {
    return Notification.updateMany(
        { user: userId, isRead: false },
        { isRead: true }
    )
}

export async function deleteNotification(userId, notificationId) {
    const result = await Notification.findOneAndDelete({
        _id: notificationId,
        user: userId
    })

    if (!result) {
        throw new ApiError(404, 'Notification not found')
    }

    return result
}

export async function deleteAllNotifications(userId) {
    return Notification.deleteMany({ user: userId })
}

export async function createNotification(userId, data) {
    const notification = new Notification({
        user: userId,
        type: data.type,
        title: data.title,
        body: data.body,
        link: data.link,
        meta: data.meta,
    })

    return notification.save()
}
