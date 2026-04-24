import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useTaskStore } from '@/store/taskStore'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import SkeletonCard from '@/components/ui/SkeletonCard'

const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1], delay },
})

const STATUS_META = {
    todo: { label: 'To do', color: 'text-gray-400', bg: 'bg-gray-500/15' },
    inProgress: { label: 'In progress', color: 'text-amber-400', bg: 'bg-amber-500/15' },
    review: { label: 'In review', color: 'text-purple-400', bg: 'bg-purple-500/15' },
    done: { label: 'Done', color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
    overdue: { label: 'Overdue', color: 'text-red-400', bg: 'bg-red-500/15' },
}

export default function Dashboard() {
    const user = useAuthStore(s => s.user)
    const openModal = useUIStore(s => s.openModal)
    const { stats, tasks, isLoading, fetchStats, fetchTasks } = useTaskStore()

    useEffect(() => {
        fetchStats()
        // Fetch recent tasks to display in the Dashboard
        // Include all statuses to get a variety of recent activity
        fetchTasks({ limit: 100, sortBy: 'updatedAt', order: 'desc' })
    }, [])

    // Real weekly chart data — count completed tasks per day
    const chartData = (() => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const now = new Date()
        return Array.from({ length: 7 }, (_, i) => {
            const date = new Date(now)
            date.setDate(date.getDate() - (6 - i))
            const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
            const dayEnd = new Date(dayStart)
            dayEnd.setDate(dayEnd.getDate() + 1)
            const completed = tasks.filter(t =>
                t.status === 'done' && t.completedAt &&
                new Date(t.completedAt) >= dayStart && new Date(t.completedAt) < dayEnd
            ).length
            return { day: days[date.getDay()], completed }
        })
    })()

    const hour = new Date().getHours()
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

    return (
        <div className="max-w-7xl mx-auto space-y-6">

            {/* Header */}
            <motion.div {...fadeUp(0)} className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        {greeting}, {user?.name?.split(' ')[0]} 👋
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </p>
                </div>
                <button onClick={() => openModal('createTask')} className="btn-primary">
                    + New task
                </button>
            </motion.div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {isLoading && !stats
                    ? Array(5).fill(0).map((_, i) => <SkeletonCard key={i} />)
                    : Object.entries(STATUS_META).map(([key, meta], i) => (
                        <motion.div key={key} {...fadeUp(i * 0.05)}
                            className={`card flex flex-col gap-2 ${meta.bg}`}
                        >
                            <span className={`text-xs font-medium uppercase tracking-wider ${meta.color}`}>
                                {meta.label}
                            </span>
                            <span className="text-3xl font-bold text-white">
                                {stats?.[key] ?? '—'}
                            </span>
                        </motion.div>
                    ))
                }
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Completion chart — spans 2 cols */}
                <motion.div {...fadeUp(0.1)} className="card lg:col-span-2">
                    <h2 className="text-sm font-medium text-gray-400 mb-4">Tasks completed this week</h2>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="day" tick={{ fill: '#4b5563', fontSize: 12 }} axisLine={false} tickLine={false} />
                            <YAxis hide />
                            <Tooltip
                                contentStyle={{
                                    background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.08)',
                                    borderRadius: 8, color: '#e5e7eb', fontSize: 12
                                }}
                            />
                            <Area type="monotone" dataKey="completed"
                                stroke="#6366f1" strokeWidth={2}
                                fill="url(#grad)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* Quick actions */}
                <motion.div {...fadeUp(0.15)} className="card space-y-3">
                    <h2 className="text-sm font-medium text-gray-400">Quick actions</h2>
                    {[
                        { label: 'Break down a goal', icon: '◎', to: '/ai' },
                        { label: 'Open Kanban board', icon: '▦', to: '/tasks' },
                        { label: 'View analytics', icon: '⟁', to: '/analytics' },
                        { label: 'Open calendar', icon: '⊟', to: '/calendar' },
                    ].map(({ label, icon, to }) => (
                        <Link key={to} to={to}
                            className="flex items-center gap-3 glass-hover px-4 py-3 rounded-lg text-sm text-gray-300"
                        >
                            <span className="text-brand">{icon}</span>
                            {label}
                        </Link>
                    ))}
                </motion.div>
            </div>

            {/* Recent tasks */}
            <motion.div {...fadeUp(0.2)} className="card">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-medium text-gray-400">Recent tasks</h2>
                    <Link to="/tasks" className="text-xs text-brand-light hover:underline">View all</Link>
                </div>
                <div className="space-y-2">
                    {tasks.slice(0, 5).map(task => (
                        <div key={task._id}
                            className="flex items-center gap-4 py-3 border-b border-white/5 last:border-0"
                        >
                            <span className={`w-2 h-2 rounded-full shrink-0 ${task.status === 'done' ? 'bg-emerald-400' :
                                task.status === 'in-progress' ? 'bg-amber-400' :
                                    task.status === 'review' ? 'bg-purple-400' : 'bg-gray-600'
                                }`} />
                            <span className={`flex-1 text-sm truncate ${task.status === 'done' ? 'line-through text-gray-600' : 'text-gray-300'
                                }`}>{task.title}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${task.priority === 'urgent' ? 'bg-red-500/15 text-red-400' :
                                task.priority === 'high' ? 'bg-orange-500/15 text-orange-400' :
                                    'bg-gray-500/15 text-gray-500'
                                }`}>{task.priority}</span>
                        </div>
                    ))}
                    {tasks.length === 0 && (
                        <p className="text-sm text-gray-600 text-center py-6">
                            No tasks yet — <button onClick={() => openModal('createTask')}
                                className="text-brand-light hover:underline">create one</button>
                        </p>
                    )}
                </div>
            </motion.div>

        </div>
    )
}