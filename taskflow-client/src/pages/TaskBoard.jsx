import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
    DndContext, DragOverlay, PointerSensor,
    useSensor, useSensors, closestCorners, useDroppable,
} from '@dnd-kit/core'
import {
    SortableContext, verticalListSortingStrategy,
    useSortable, arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTaskStore, selectTasksByStatus } from '@/store/taskStore'
import { useUIStore } from '@/store/uiStore'

const COLUMNS = [
    { id: 'todo', label: 'To do', color: 'border-gray-600' },
    { id: 'in-progress', label: 'In progress', color: 'border-amber-500' },
    { id: 'review', label: 'In review', color: 'border-purple-500' },
    { id: 'done', label: 'Done', color: 'border-emerald-500' },
]

// ── Draggable task card ───────────────────────────────────────────────────────
function TaskCard({ task, overlay = false }) {
    const { attributes, listeners, setNodeRef,
        transform, transition, isDragging } = useSortable({ id: task._id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
    }

    const PRIORITY_DOT = {
        urgent: 'bg-red-500', high: 'bg-orange-500',
        medium: 'bg-yellow-500', low: 'bg-gray-500',
    }

    return (
        <div
            ref={setNodeRef} style={style} {...attributes} {...listeners}
            className={`glass rounded-xl p-4 cursor-grab active:cursor-grabbing
        border border-white/5 hover:border-brand/30 transition-all duration-200
        ${overlay ? 'rotate-2 scale-105 shadow-2xl border-brand/40' : ''}`}
        >
            <div className="flex items-start justify-between gap-2 mb-3">
                <p className="text-sm text-gray-200 font-medium leading-snug line-clamp-2">
                    {task.title}
                </p>
                <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${PRIORITY_DOT[task.priority]}`} />
            </div>

            {task.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                    {task.tags.slice(0, 3).map(tag => (
                        <span key={tag}
                            className="text-xs bg-brand/10 text-brand-light px-2 py-0.5 rounded-full"
                        >{tag}</span>
                    ))}
                </div>
            )}

            <div className="flex items-center justify-between text-xs text-gray-600">
                {task.subtasks?.length > 0 && (
                    <span>
                        ☑ {task.subtasks.filter(s => s.isCompleted).length}/{task.subtasks.length}
                    </span>
                )}
                {task.dueDate && (
                    <span className={new Date(task.dueDate) < new Date() && task.status !== 'done'
                        ? 'text-red-400' : ''}>
                        {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                )}
                {task.estimatedMinutes && (
                    <span>⏱ {task.estimatedMinutes}m</span>
                )}
            </div>
        </div>
    )
}

// ── Empty column drop zone ────────────────────────────────────────────────────
function EmptyDropZone({ colId }) {
    const { setNodeRef, isOver } = useDroppable({ id: colId })

    return (
        <div
            ref={setNodeRef}
            className={`flex items-center justify-center min-h-20 rounded-lg transition-colors ${isOver ? 'bg-white/10 border border-dashed border-brand/30' : ''
                }`}
        >
            <span className="text-center text-gray-600 text-sm pointer-events-none">No tasks</span>
        </div>
    )
}

// ── Kanban column ─────────────────────────────────────────────────────────────
function Column({ col, tasks }) {
    const openModal = useUIStore(s => s.openModal)
    const sortableItems = tasks.length > 0
        ? tasks.map(t => t._id)
        : []

    return (
        <div className={`flex flex-col gap-3 min-w-72 max-w-72`}>
            <div className={`flex items-center justify-between px-1 pb-3
        border-b-2 ${col.color}`}>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-300">{col.label}</span>
                    <span className="text-xs bg-white/10 text-gray-400 px-2 py-0.5 rounded-full">
                        {tasks.length}
                    </span>
                </div>
                <button
                    onClick={() => openModal('createTask', { status: col.id })}
                    className="text-gray-600 hover:text-gray-300 transition-colors text-lg leading-none"
                >+</button>
            </div>

            <div className="flex flex-col gap-3 min-h-20 px-1 py-2 rounded-lg hover:bg-white/5 transition-colors" data-column-id={col.id}>
                {tasks.length > 0 ? (
                    <SortableContext items={sortableItems} strategy={verticalListSortingStrategy}>
                        {tasks.map(task => <TaskCard key={task._id} task={task} />)}
                    </SortableContext>
                ) : (
                    <EmptyDropZone colId={col.id} />
                )}
            </div>
        </div>
    )
}

// ── Board page ────────────────────────────────────────────────────────────────
export default function TaskBoard() {
    const { tasks, fetchTasks, updateStatus, reorderTasks } = useTaskStore()
    const [activeTask, setActiveTask] = useState(null)
    const [localTasks, setLocalTasks] = useState([])
    const openModal = useUIStore(s => s.openModal)

    useEffect(() => { fetchTasks({ limit: 100 }) }, [])
    useEffect(() => { setLocalTasks(tasks) }, [tasks])

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
    )

    function onDragStart({ active }) {
        setActiveTask(localTasks.find(t => t._id === active.id))
    }

    function onDragOver({ active, over }) {
        if (!over) return
        const activeTask = localTasks.find(t => t._id === active.id)
        if (!activeTask) return

        let targetStatus = null

        // Check if over is a column (empty column has column ID as sortable item)
        const COLUMN_IDS = ['todo', 'in-progress', 'review', 'done']
        const overId = over.id.toString()

        if (COLUMN_IDS.includes(overId)) {
            targetStatus = overId
        } else {
            // Check if over is a real task
            const overTask = localTasks.find(t => t._id === over.id)
            if (overTask) {
                targetStatus = overTask.status
            }
        }

        if (targetStatus && activeTask.status !== targetStatus) {
            setLocalTasks(prev =>
                prev.map(t => t._id === active.id ? { ...t, status: targetStatus } : t)
            )
        }
    }

    function onDragEnd({ active, over }) {
        setActiveTask(null)
        if (!over) return

        const activeTask = localTasks.find(t => t._id === active.id)
        if (!activeTask) return

        let newStatus = activeTask.status

        // Check if over is a column (empty or with tasks)
        const COLUMN_IDS = ['todo', 'in-progress', 'review', 'done']
        const overId = over.id.toString()

        if (COLUMN_IDS.includes(overId)) {
            newStatus = overId
        } else {
            // Check if over is a real task
            const overTask = localTasks.find(t => t._id === over.id)
            if (overTask) {
                newStatus = overTask.status
            }
        }

        // If status changed, update it on the server
        if (newStatus !== activeTask.status) {
            updateStatus(activeTask._id, newStatus)
        } else {
            // Status didn't change, just reorder within same column
            const activeIdx = localTasks.findIndex(t => t._id === active.id)
            const overIdx = localTasks.findIndex(t => t._id === over.id || t.status === over.id)

            if (activeIdx !== -1 && overIdx !== -1 && activeIdx !== overIdx) {
                const moved = arrayMove(localTasks, activeIdx, overIdx)
                setLocalTasks(moved)
                reorderTasks(moved)
            }
        }
    }

    return (
        <div className="h-full w-full flex flex-col gap-6 overflow-hidden">
            <div className="flex items-center justify-between px-1 shrink-0">
                <h1 className="text-2xl font-bold text-white">Task board</h1>
                <button onClick={() => openModal('createTask')} className="btn-primary">
                    + New task
                </button>
            </div>

            <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDragEnd={onDragEnd}
            >
                <div className="flex gap-6 overflow-x-auto overflow-y-hidden pb-4 px-1 flex-1">
                    {COLUMNS.map(col => {
                        const colTasks = localTasks
                            .filter(t => t.status === col.id)
                            .sort((a, b) => a.order - b.order)
                        return <Column key={col.id} col={col} tasks={colTasks} />
                    })}
                </div>

                {/* Drag ghost overlay */}
                <DragOverlay>
                    {activeTask && <TaskCard task={activeTask} overlay />}
                </DragOverlay>
            </DndContext>
        </div>
    )
}