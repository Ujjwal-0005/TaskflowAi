import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
    RadarChart, Radar, PolarGrid, PolarAngleAxis,
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell,
} from 'recharts'
import { aiService } from '@/services/aiService'
import { useTaskStore } from '@/store/taskStore'
import SkeletonCard from '@/components/ui/SkeletonCard'

const COLORS = { todo: '#64748b', 'in-progress': '#f59e0b', review: '#8b5cf6', done: '#10b981' }
const PIE_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444']

const TREND_META = {
    improving: { label: 'Improving', color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
    stable: { label: 'Stable', color: 'text-yellow-400', bg: 'bg-yellow-500/15' },
    declining: { label: 'Declining', color: 'text-red-400', bg: 'bg-red-500/15' },
}

const TYPE_META = {
    strength: { icon: '✓', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    warning: { icon: '!', color: 'text-amber-400', bg: 'bg-amber-500/10' },
    suggestion: { icon: '→', color: 'text-blue-400', bg: 'bg-blue-500/10' },
}

export default function Analytics() {
    const [insights, setInsights] = useState(null)
    const [loading, setLoading] = useState(true)
    const { stats, tasks, fetchStats, fetchTasks } = useTaskStore()

    useEffect(() => {
        fetchStats()
        fetchTasks({ limit: 100 })
        aiService.insights()
            .then(({ data }) => setInsights(data.data))
            .finally(() => setLoading(false))
    }, [])

    // Build chart data from tasks
    const priorityData = ['low', 'medium', 'high', 'urgent'].map(p => ({
        priority: p,
        count: tasks.filter(t => t.priority === p).length,
    }))

    const statusData = Object.entries(stats || {})
        .filter(([k]) => ['todo', 'inProgress', 'review', 'done'].includes(k))
        .map(([name, value]) => ({ name, value }))

    const radarData = [
        { axis: 'Completion', value: insights?.score || 0 },
        { axis: 'Consistency', value: Math.min((stats?.completedThisWeek || 0) * 10, 100) },
        { axis: 'On-time', value: stats?.overdue ? Math.max(100 - stats.overdue * 15, 0) : 80 },
        { axis: 'Focus', value: 70 },
        { axis: 'Planning', value: 60 },
    ]

    const fade = (delay = 0) => ({
        initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay },
    })

    const trend = insights ? TREND_META[insights.trend] : null

    return (
        <div className="max-w-7xl mx-auto space-y-6">

            <motion.div {...fade(0)} className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-white">Analytics</h1>
                {trend && (
                    <span className={`text-xs px-3 py-1.5 rounded-full font-medium ${trend.bg} ${trend.color}`}>
                        {trend.label}
                    </span>
                )}
            </motion.div>

            {/* AI score + radar */}
            <div className="grid lg:grid-cols-3 gap-6">
                <motion.div {...fade(0.05)} className="card flex flex-col items-center justify-center gap-4">
                    <p className="text-xs text-gray-500 uppercase tracking-wider">Productivity score</p>
                    {loading ? <div className="h-20 w-20 bg-white/10 rounded-full animate-pulse" /> : (
                        <div className="relative w-32 h-32">
                            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                                <circle cx="50" cy="50" r="40" fill="none" stroke="#6366f1" strokeWidth="8"
                                    strokeLinecap="round"
                                    strokeDasharray={`${(insights?.score || 0) * 2.51} 251`}
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-3xl font-bold text-white">{insights?.score || 0}</span>
                                <span className="text-xs text-gray-500">/100</span>
                            </div>
                        </div>
                    )}
                    {insights?.nextWeekPlan && (
                        <p className="text-xs text-gray-500 text-center leading-relaxed">
                            {insights.nextWeekPlan}
                        </p>
                    )}
                </motion.div>

                <motion.div {...fade(0.08)} className="card lg:col-span-2">
                    <p className="text-xs text-gray-500 mb-4 uppercase tracking-wider">Performance radar</p>
                    <ResponsiveContainer width="100%" height={200}>
                        <RadarChart data={radarData}>
                            <PolarGrid stroke="rgba(255,255,255,0.06)" />
                            <PolarAngleAxis dataKey="axis" tick={{ fill: '#4b5563', fontSize: 11 }} />
                            <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} strokeWidth={2} />
                        </RadarChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                <motion.div {...fade(0.1)} className="card">
                    <p className="text-xs text-gray-500 mb-4 uppercase tracking-wider">Tasks by priority</p>
                    <ResponsiveContainer width="100%" height={180}>
                        <BarChart data={priorityData} barSize={28}>
                            <XAxis dataKey="priority" tick={{ fill: '#4b5563', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis hide />
                            <Tooltip contentStyle={{
                                background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.08)',
                                borderRadius: 8, color: '#e5e7eb', fontSize: 12
                            }} />
                            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                                {priorityData.map((_, i) => (
                                    <Cell key={i} fill={PIE_COLORS[i]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>

                <motion.div {...fade(0.12)} className="card">
                    <p className="text-xs text-gray-500 mb-4 uppercase tracking-wider">Status breakdown</p>
                    <ResponsiveContainer width="100%" height={180}>
                        <PieChart>
                            <Pie data={statusData} dataKey="value" nameKey="name"
                                cx="50%" cy="50%" outerRadius={70} innerRadius={40}
                                paddingAngle={3} strokeWidth={0}>
                                {statusData.map((_, i) => (
                                    <Cell key={i} fill={PIE_COLORS[i]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{
                                background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.08)',
                                borderRadius: 8, color: '#e5e7eb', fontSize: 12
                            }} />
                        </PieChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>

            {/* AI Insights */}
            {!loading && insights?.insights && (
                <motion.div {...fade(0.15)} className="card space-y-3">
                    <p className="text-xs text-gray-500 uppercase tracking-wider">AI insights</p>
                    {insights.insights.map((item, i) => {
                        const meta = TYPE_META[item.type]
                        return (
                            <div key={i} className={`flex gap-4 p-4 rounded-xl ${meta.bg}`}>
                                <span className={`text-sm font-bold shrink-0 mt-0.5 ${meta.color}`}>{meta.icon}</span>
                                <div>
                                    <p className="text-sm font-medium text-gray-200">{item.title}</p>
                                    <p className="text-xs text-gray-500 mt-1">{item.detail}</p>
                                </div>
                            </div>
                        )
                    })}
                </motion.div>
            )}
        </div>
    )
}