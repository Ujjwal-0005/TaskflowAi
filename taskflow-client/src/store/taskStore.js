import { create } from 'zustand'
import api from '@/services/api'
import toast from 'react-hot-toast'

export const useTaskStore = create((set, get) => ({
    tasks: [],
    stats: null,
    weeklyStats: [],
    isLoading: false,
    pagination: null,
    filters: { status: '', priority: '', search: '' },

    fetchTasks: async (params = {}) => {
        set({ isLoading: true })
        try {
            const { data } = await api.get('/tasks', { params: { ...get().filters, ...params } })
            set({ tasks: data.data.data, pagination: data.data.pagination })
        } catch (error) {
            console.error('Failed to fetch tasks:', error)
            set({ tasks: [], pagination: null })
            if (error.response?.status !== 401) {
                toast.error('Unable to load tasks')
            }
        } finally { set({ isLoading: false }) }
    },

    fetchStats: async () => {
        try {
            const { data } = await api.get('/tasks/stats')
            set({ stats: data.data })
        } catch (error) {
            console.error('Failed to fetch task stats:', error)
            set({ stats: null })
            if (error.response?.status !== 401) {
                toast.error('Unable to load dashboard stats')
            }
        }
    },

    fetchWeeklyStats: async () => {
        try {
            const { data } = await api.get('/tasks/weekly')
            set({ weeklyStats: data.data })
        } catch (error) {
            console.error('Failed to fetch weekly stats:', error)
            set({ weeklyStats: [] })
            if (error.response?.status !== 401) {
                toast.error('Unable to load weekly stats')
            }
        }
    },

    createTask: async (payload) => {
        try {
            const { data } = await api.post('/tasks', payload)
            set(s => ({ tasks: [data.data, ...s.tasks] }))
            toast.success('Task created')
            return data.data
        } catch (error) {
            console.error('Failed to create task:', error)
            toast.error(error.response?.data?.message || 'Failed to create task')
            throw error
        }
    },

    updateTask: async (id, payload) => {
        // Optimistic update — patch local state immediately
        set(s => ({ tasks: s.tasks.map(t => t._id === id ? { ...t, ...payload } : t) }))
        try {
            const { data } = await api.put(`/tasks/${id}`, payload)
            set(s => ({ tasks: s.tasks.map(t => t._id === id ? data.data : t) }))
        } catch {
            // Rollback by refetching on error
            get().fetchTasks()
            toast.error('Failed to update task')
        }
    },

    updateStatus: async (id, status) => {
        set(s => ({ tasks: s.tasks.map(t => t._id === id ? { ...t, status } : t) }))
        try {
            await api.patch(`/tasks/${id}/status`, { status })
        } catch (error) {
            console.error('Failed to update task status:', error)
            get().fetchTasks()
            toast.error('Failed to update task status')
        }
    },

    deleteTask: async (id) => {
        set(s => ({ tasks: s.tasks.filter(t => t._id !== id) }))
        try {
            await api.delete(`/tasks/${id}`)
            toast.success('Task archived')
        } catch (error) {
            console.error('Failed to delete task:', error)
            get().fetchTasks()
            toast.error('Failed to delete task')
        }
    },

    reorderTasks: async (reordered) => {
        set({ tasks: reordered })  // instant local reorder
        try {
            await api.post('/tasks/reorder', {
                tasks: reordered.map((t, i) => ({ id: t._id, order: i, status: t.status }))
            })
        } catch (error) {
            console.error('Failed to reorder tasks:', error)
            get().fetchTasks()
            toast.error('Failed to reorder tasks')
        }
    },

    // Called by useSocket when server pushes a real-time update
    syncTask: (event, task) => {
        set(s => {
            if (event === 'task:created')
                return { tasks: [task, ...s.tasks] }
            if (event === 'task:updated')
                return { tasks: s.tasks.map(t => t._id === task._id ? task : t) }
            if (event === 'task:deleted')
                return { tasks: s.tasks.filter(t => t._id !== task.id) }
            return s
        })
    },

    setFilters: (filters) => set(s => ({ filters: { ...s.filters, ...filters } })),
}))

// Selector helpers — prevents re-renders when unrelated state changes
export const selectTasksByStatus = (status) => (s) =>
    s.tasks.filter(t => t.status === status).sort((a, b) => a.order - b.order)