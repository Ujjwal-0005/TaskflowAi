import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import { useTaskStore } from '@/store/taskStore'

const STATIC_CMDS = [
  { id: 'dash', label: 'Go to dashboard', icon: '▦', action: 'nav', to: '/dashboard' },
  { id: 'tasks', label: 'Go to task board', icon: '◈', action: 'nav', to: '/tasks' },
  { id: 'ai', label: 'Open AI assistant', icon: '◎', action: 'nav', to: '/ai' },
  { id: 'new', label: 'Create new task', icon: '+', action: 'modal', modal: 'createTask' },
  { id: 'analytics', label: 'View analytics', icon: '⟁', action: 'nav', to: '/analytics' },
  { id: 'cal', label: 'Open calendar', icon: '⊟', action: 'nav', to: '/calendar' },
  { id: 'settings', label: 'Settings', icon: '⚙', action: 'nav', to: '/settings' },
]

export default function CommandPalette() {
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const inputRef = useRef()
  const navigate = useNavigate()
  const { closePalette, openModal } = useUIStore()
  const tasks = useTaskStore(s => s.tasks)

  // Merge static commands + live task search results
  const taskResults = q.length > 1
    ? tasks
      .filter(t => t.title.toLowerCase().includes(q.toLowerCase()))
      .slice(0, 4)
      .map(t => ({ id: t._id, label: t.title, icon: '◈', action: 'nav', to: '/tasks' }))
    : []

  const results = [
    ...STATIC_CMDS.filter(c => c.label.toLowerCase().includes(q.toLowerCase())),
    ...taskResults,
  ]

  // Auto-focus input on open
  useEffect(() => { inputRef.current?.focus() }, [])

  // Keyboard navigation
  useEffect(() => {
    const handle = (e) => {
      if (e.key === 'Escape') closePalette()
      if (e.key === 'ArrowDown') setIdx(i => Math.min(i + 1, results.length - 1))
      if (e.key === 'ArrowUp') setIdx(i => Math.max(i - 1, 0))
      if (e.key === 'Enter') execute(results[idx])
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [results, idx])

  function execute(cmd) {
    if (!cmd) return
    closePalette()
    if (cmd.action === 'nav') navigate(cmd.to)
    if (cmd.action === 'modal') openModal(cmd.modal)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] px-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={closePalette}
    >
      <motion.div
        className="w-full max-w-lg glass rounded-2xl overflow-hidden border border-white/10"
        initial={{ opacity: 0, scale: 0.95, y: -20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -20 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
          <span className="text-gray-500">⌕</span>
          <input
            ref={inputRef}
            value={q}
            onChange={e => { setQ(e.target.value); setIdx(0) }}
            placeholder="Type a command or search tasks..."
            className="flex-1 bg-transparent text-gray-100 text-sm
              placeholder-gray-600 outline-none"
          />
          <kbd className="text-xs glass px-2 py-1 rounded text-gray-600">ESC</kbd>
        </div>

        {/* Results list */}
        <div className="max-h-80 overflow-y-auto py-2">
          {results.length === 0 && (
            <p className="text-sm text-gray-600 text-center py-8">No results for "{q}"</p>
          )}
          {results.map((cmd, i) => (
            <button
              key={cmd.id}
              onClick={() => execute(cmd)}
              className={`w-full flex items-center gap-4 px-5 py-3 text-sm transition-colors
                ${i === idx ? 'bg-brand/15 text-brand-light' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
            >
              <span className="text-base w-5 text-center">{cmd.icon}</span>
              <span>{cmd.label}</span>
            </button>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-white/5 flex gap-4 text-xs text-gray-700">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>ESC close</span>
        </div>
      </motion.div>
    </div>
  )
}