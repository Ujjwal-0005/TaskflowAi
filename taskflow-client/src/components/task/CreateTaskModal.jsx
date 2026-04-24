import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import { useTaskStore } from '@/store/taskStore'
import toast from 'react-hot-toast'

const DEFAULT = {
    title: '', description: '', priority: 'medium',
    status: 'todo', dueDate: '', estimatedMinutes: '',
    category: 'general',
}

export default function CreateTaskModal() {
    const { activeModal, modalData, closeModal } = useUIStore()
    const createTask = useTaskStore(s => s.createTask)
    const updateTask = useTaskStore(s => s.updateTask)
    const [form, setForm] = useState(DEFAULT)
    const [loading, setLoading] = useState(false)
    const [tagInput, setTagInput] = useState('')
    const [tags, setTags] = useState([])

    const isEdit = activeModal === 'editTask'
    const open = activeModal === 'createTask' || isEdit

    // Pre-fill when editing or pre-set status/date from context (e.g. Kanban column)
    useEffect(() => {
        if (isEdit && modalData) {
            setForm({
                ...DEFAULT, ...modalData,
                dueDate: modalData.dueDate ? modalData.dueDate.slice(0, 10) : ''
            })
            setTags(modalData.tags || [])
        } else {
            setForm({
                ...DEFAULT, status: modalData?.status || 'todo',
                dueDate: modalData?.dueDate ? formatDate(modalData.dueDate) : ''
            })
            setTags([])
        }
    }, [activeModal, modalData])

    // Close on Escape
    useEffect(() => {
        const h = (e) => { if (e.key === 'Escape') closeModal() }
        window.addEventListener('keydown', h)
        return () => window.removeEventListener('keydown', h)
    }, [closeModal])

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

    function addTag(e) {
        if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
            e.preventDefault()
            const tag = tagInput.trim().toLowerCase()
            if (!tags.includes(tag) && tags.length < 10) setTags(t => [...t, tag])
            setTagInput('')
        }
    }

    async function handleSubmit(e) {
        e.preventDefault()
        if (!form.title.trim()) { toast.error('Title is required'); return }
        setLoading(true)
        try {
            const payload = {
                ...form,
                tags,
                estimatedMinutes: form.estimatedMinutes ? Number(form.estimatedMinutes) : undefined,
                dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
            }
            if (isEdit) await updateTask(modalData._id, payload)
            else await createTask(payload)
            closeModal()
        } catch (error) {
            console.error('Task submission error:', error)
            const msg = error.response?.data?.message || error.message || 'Failed to save task'
            toast.error(msg)
        }
        finally { setLoading(false) }
    }

    return (
        <AnimatePresence>
            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center px-4"
                    style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
                    onClick={closeModal}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="w-full max-w-lg glass rounded-2xl border border-white/10 overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >

                        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                            <h2 className="text-sm font-semibold text-white">
                                {isEdit ? 'Edit task' : 'New task'}
                            </h2>
                            <button onClick={closeModal} className="text-gray-600 hover:text-gray-300 transition-colors">✕</button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">

                            <input
                                autoFocus
                                value={form.title}
                                onChange={e => set('title', e.target.value)}
                                placeholder="Task title"
                                className="input-field text-base font-medium"
                            />

                            <textarea
                                value={form.description}
                                onChange={e => set('description', e.target.value)}
                                placeholder="Description (optional)"
                                rows={2}
                                className="input-field resize-none text-sm"
                            />

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-gray-500">Priority</label>
                                    <select value={form.priority} onChange={e => set('priority', e.target.value)}
                                        className="input-field text-sm">
                                        {['low', 'medium', 'high', 'urgent'].map(p => (
                                            <option key={p} value={p}>{p}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-gray-500">Status</label>
                                    <select value={form.status} onChange={e => set('status', e.target.value)}
                                        className="input-field text-sm">
                                        {['todo', 'in-progress', 'review', 'done'].map(s => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-gray-500">Due date</label>
                                    <input type="date" value={form.dueDate}
                                        onChange={e => set('dueDate', e.target.value)}
                                        className="input-field text-sm"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-gray-500">Estimate (min)</label>
                                    <input type="number" value={form.estimatedMinutes} min="0"
                                        onChange={e => set('estimatedMinutes', e.target.value)}
                                        placeholder="e.g. 90"
                                        className="input-field text-sm"
                                    />
                                </div>
                            </div>

                            {/* Tag input */}
                            <div className="space-y-2">
                                <label className="text-xs text-gray-500">Tags (Enter or comma to add)</label>
                                <div className="flex flex-wrap gap-2 glass rounded-lg p-2 min-h-[44px]">
                                    {tags.map(tag => (
                                        <span key={tag}
                                            className="flex items-center gap-1 text-xs bg-brand/20 text-brand-light
                        px-2 py-1 rounded-full"
                                        >
                                            {tag}
                                            <button type="button"
                                                onClick={() => setTags(t => t.filter(x => x !== tag))}
                                                className="text-brand-light/60 hover:text-white ml-0.5"
                                            >✕</button>
                                        </span>
                                    ))}
                                    <input
                                        value={tagInput}
                                        onChange={e => setTagInput(e.target.value)}
                                        onKeyDown={addTag}
                                        placeholder={tags.length ? '' : 'add tags...'}
                                        className="bg-transparent text-xs text-gray-300 outline-none flex-1 min-w-20 placeholder-gray-600"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={closeModal} className="btn-ghost flex-1">Cancel</button>
                                <motion.button type="submit" disabled={loading}
                                    whileTap={{ scale: 0.97 }}
                                    className="btn-primary flex-1 disabled:opacity-50"
                                >
                                    {loading ? 'Saving...' : isEdit ? 'Save changes' : 'Create task'}
                                </motion.button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}

function formatDate(d) {
    try { return new Date(d).toISOString().slice(0, 10) } catch { return '' }
}