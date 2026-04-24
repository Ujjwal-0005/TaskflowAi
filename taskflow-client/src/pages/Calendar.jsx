import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
    startOfMonth, endOfMonth, eachDayOfInterval, format,
    isSameDay, isSameMonth, isToday, startOfWeek, endOfWeek
} from 'date-fns'
import { useTaskStore } from '@/store/taskStore'
import { useUIStore } from '@/store/uiStore'

export default function Calendar() {
    const [current, setCurrent] = useState(new Date())
    const [selected, setSelected] = useState(null)
    const { tasks, fetchTasks } = useTaskStore()
    const openModal = useUIStore(s => s.openModal)

    useEffect(() => { fetchTasks({ limit: 200 }) }, [])

    const monthStart = startOfMonth(current)
    const monthEnd = endOfMonth(current)
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
    const days = eachDayOfInterval({ start: gridStart, end: gridEnd })

    const tasksForDay = (day) =>
        tasks.filter(t => t.dueDate && isSameDay(new Date(t.dueDate), day))

    const selectedTasks = selected ? tasksForDay(selected) : []

    const PRIORITY_DOT = {
        urgent: 'bg-red-500', high: 'bg-orange-500', medium: 'bg-brand', low: 'bg-gray-500'
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">

            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-white">
                    {format(current, 'MMMM yyyy')}
                </h1>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() - 1))}
                        className="glass-hover px-4 py-2 rounded-lg text-gray-400 text-sm"
                    >
                        ←
                    </button>
                    <button
                        onClick={() => setCurrent(new Date())}
                        className="glass-hover px-4 py-2 rounded-lg text-brand-light text-sm"
                    >
                        Today
                    </button>
                    <button
                        onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() + 1))}
                        className="glass-hover px-4 py-2 rounded-lg text-gray-400 text-sm"
                    >
                        →
                    </button>
                </div>
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3 card p-0 overflow-hidden">
                    {/* Day headers */}
                    <div className="grid grid-cols-7 border-b border-white/5">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                            <div key={d} className="text-center py-3 text-xs text-gray-600 font-medium">
                                {d}
                            </div>
                        ))}
                    </div>

                    {/* Day cells */}
                    <div className="grid grid-cols-7">
                        {days.map((day, i) => {
                            const dayTasks = tasksForDay(day)
                            const isCurrentM = isSameMonth(day, current)
                            const isTod = isToday(day)
                            const isSel = selected && isSameDay(day, selected)

                            return (
                                <motion.button
                                    key={i}
                                    whileHover={{ scale: 1.02 }}
                                    onClick={() => setSelected(isSameDay(day, selected) ? null : day)}
                                    className={`min-h-[80px] p-2 border-b border-r border-white/5
                    text-left transition-colors duration-150 relative
                    ${!isCurrentM ? 'opacity-30' : ''}
                    ${isSel ? 'bg-brand/10' : 'hover:bg-white/3'}
                  `}
                                >
                                    <span className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full
                    ${isTod ? 'bg-brand text-white' : 'text-gray-400'}`}>
                                        {format(day, 'd')}
                                    </span>
                                    <div className="mt-1 flex flex-wrap gap-1">
                                        {dayTasks.slice(0, 3).map(t => (
                                            <span key={t._id} className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[t.priority]}`} />
                                        ))}
                                        {dayTasks.length > 3 && (
                                            <span className="text-xs text-gray-600">+{dayTasks.length - 3}</span>
                                        )}
                                    </div>
                                </motion.button>
                            )
                        })}
                    </div>
                </div>

                {/* Selected day panel */}
                <div className="card space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-medium text-white">
                            {selected ? format(selected, 'MMM d') : 'Select a day'}
                        </h2>
                        {selected && (
                            <button
                                onClick={() => openModal('createTask', { dueDate: selected })}
                                className="text-brand-light hover:text-white text-lg transition-colors"
                            >+</button>
                        )}
                    </div>

                    {!selected && (
                        <p className="text-xs text-gray-600">
                            Click any date to see tasks due that day.
                        </p>
                    )}

                    {selected && selectedTasks.length === 0 && (
                        <p className="text-xs text-gray-600">No tasks due on this day.</p>
                    )}

                    {selectedTasks.map(task => (
                        <div key={task._id} className="glass rounded-xl p-3 space-y-1">
                            <p className="text-xs font-medium text-gray-200 line-clamp-2">{task.title}</p>
                            <div className="flex items-center gap-2">
                                <span className={`text-xs px-2 py-0.5 rounded-full
                  ${task.status === 'done' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/5 text-gray-500'}`}>
                                    {task.status}
                                </span>
                                <span className={`text-xs ${PRIORITY_DOT[task.priority].replace('bg-', 'text-')}`}>
                                    {task.priority}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}