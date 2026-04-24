import Task from '../models/Task.model.js'
import { ApiError } from '../utils/apiError.js'
import { cacheAside, invalidateUserCache } from './cache.service.js'
import { emitToUser } from '../config/socket.js'
import { paginate } from '../utils/pagination.js'

// ─── LIST with filter + search + pagination ──────────────────────────────────
export async function getTasks(userId, query) {
    const {
        status, priority, tags, category,
        search, sortBy = 'createdAt', order = 'desc',
        page = 1, limit = 20,
    } = query

    // Build a deterministic cache key from the full query string
    const cacheKey = `tasks:${userId}:${JSON.stringify(query)}`

    return cacheAside(cacheKey, async () => {
        const filter = { user: userId, isArchived: false }

        if (status) filter.status = status
        if (priority) filter.priority = priority
        if (category) filter.category = category
        if (tags) filter.tags = { $in: tags.split(',') }

        // Full-text search across title + description
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ]
        }

        const sort = { [sortBy]: order === 'asc' ? 1 : -1 }

        return paginate(Task, filter, { page, limit, sort })
    }, 60 * 2)  // 2-minute TTL — tasks change often
}

// ─── CREATE ──────────────────────────────────────────────────────────────────
export async function createTask(userId, data) {
    const task = await Task.create({ ...data, user: userId })
    await invalidateUserCache(userId)
    emitToUser(userId, 'task:created', task)
    return task
}

// ─── GET ONE ─────────────────────────────────────────────────────────────────
export async function getTaskById(userId, taskId) {
    const task = await Task.findOne({ _id: taskId, user: userId })
    if (!task) throw new ApiError(404, 'Task not found')
    return task
}

// ─── UPDATE ──────────────────────────────────────────────────────────────────
export async function updateTask(userId, taskId, data) {
    const task = await Task.findOneAndUpdate(
        { _id: taskId, user: userId },
        { $set: data },
        { new: true, runValidators: true }
    )
    if (!task) throw new ApiError(404, 'Task not found')
    await invalidateUserCache(userId)
    emitToUser(userId, 'task:updated', task)
    return task
}

// ─── STATUS ONLY (Kanban column drop) ────────────────────────────────────────
export async function updateTaskStatus(userId, taskId, status) {
    const patch = { status }
    if (status === 'done') patch.completedAt = new Date()
    else patch.completedAt = null

    return updateTask(userId, taskId, patch)
}

// ─── SOFT DELETE (archive) ────────────────────────────────────────────────────
export async function deleteTask(userId, taskId) {
    const task = await Task.findOneAndUpdate(
        { _id: taskId, user: userId },
        { isArchived: true },
        { new: true }
    )
    if (!task) throw new ApiError(404, 'Task not found')
    await invalidateUserCache(userId)
    emitToUser(userId, 'task:deleted', { id: taskId })
    return task
}

// ─── KANBAN BULK REORDER ──────────────────────────────────────────────────────
export async function reorderTasks(userId, tasks) {
    // bulkWrite sends ONE query to MongoDB instead of N individual updates
    const ops = tasks.map(({ id, order, status }) => ({
        updateOne: {
            filter: { _id: id, user: userId },
            update: { $set: { order, status } },
        }
    }))
    await Task.bulkWrite(ops)
    await invalidateUserCache(userId)
}

// ─── SUBTASK MANAGEMENT ───────────────────────────────────────────────────────
export async function addSubtask(userId, taskId, title) {
    const task = await Task.findOneAndUpdate(
        { _id: taskId, user: userId },
        { $push: { subtasks: { title } } },
        { new: true, runValidators: true }
    )
    if (!task) throw new ApiError(404, 'Task not found')
    emitToUser(userId, 'task:updated', task)
    return task
}

export async function toggleSubtask(userId, taskId, subtaskId) {
    const task = await Task.findOne({ _id: taskId, user: userId })
    if (!task) throw new ApiError(404, 'Task not found')

    const sub = task.subtasks.id(subtaskId)
    if (!sub) throw new ApiError(404, 'Subtask not found')

    sub.isCompleted = !sub.isCompleted
    sub.completedAt = sub.isCompleted ? new Date() : null
    await task.save()
    emitToUser(userId, 'task:updated', task)
    return task
}

export async function removeSubtask(userId, taskId, subtaskId) {
    const task = await Task.findOneAndUpdate(
        { _id: taskId, user: userId },
        { $pull: { subtasks: { _id: subtaskId } } },
        { new: true }
    )
    if (!task) throw new ApiError(404, 'Task not found')
    return task
}

// ─── DASHBOARD STATS ──────────────────────────────────────────────────────────
export async function getTaskStats(userId) {
    return cacheAside(`tasks:${userId}:stats`, async () => {
        const [counts, overdue, completedThisWeek] = await Promise.all([
            Task.aggregate([
                { $match: { user: userId, isArchived: false } },
                { $group: { _id: '$status', count: { $sum: 1 } } },
            ]),
            Task.countDocuments({
                user: userId, isArchived: false,
                status: { $ne: 'done' }, dueDate: { $lt: new Date() },
            }),
            Task.countDocuments({
                user: userId, status: 'done',
                completedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            }),
        ])

        const byStatus = Object.fromEntries(counts.map(c => [c._id, c.count]))
        return {
            todo: byStatus.todo || 0,
            inProgress: byStatus['in-progress'] || 0,
            review: byStatus.review || 0,
            done: byStatus.done || 0,
            overdue,
            completedThisWeek,
        }
    }, 60 * 5)
}

// ─── WEEKLY COMPLETION CHART DATA ────────────────────────────────────────────
export async function getWeeklyStats(userId) {
    return cacheAside(`tasks:${userId}:weekly`, async () => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const now = new Date()
        
        // Get all done tasks from the past 7 days
        const sevenDaysAgo = new Date(now)
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
        sevenDaysAgo.setHours(0, 0, 0, 0)
        
        const tasks = await Task.find({
            user: userId,
            status: 'done',
            completedAt: {
                $gte: sevenDaysAgo,
                $lte: now
            }
        }).lean()
        
        // Count by day
        const chartData = Array.from({ length: 7 }, (_, i) => {
            const date = new Date(now)
            date.setDate(date.getDate() - (6 - i))
            const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
            const dayEnd = new Date(dayStart)
            dayEnd.setDate(dayEnd.getDate() + 1)
            
            const completed = tasks.filter(t => {
                const completedDate = new Date(t.completedAt)
                return completedDate >= dayStart && completedDate < dayEnd
            }).length
            
            return {
                day: days[date.getDay()],
                date: date.toISOString().split('T')[0],
                completed
            }
        })
        
        return chartData
    }, 60 * 2)  // 2-minute TTL
}