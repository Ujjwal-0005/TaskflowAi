import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { aiService } from '@/services/aiService'
import { useTaskStore } from '@/store/taskStore'
import toast from 'react-hot-toast'

const SUGGESTIONS = [
    'What should I focus on today?',
    'Break down: Launch a newsletter in 2 weeks',
    'Which tasks are overdue?',
    'Give me a productivity score for this week',
]

function TypingIndicator() {
    return (
        <div className="flex items-center gap-1.5 px-4 py-3">
            {[0, 1, 2].map(i => (
                <motion.div key={i}
                    className="w-2 h-2 rounded-full bg-brand/60"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                />
            ))}
        </div>
    )
}

function Message({ msg }) {
    const isUser = msg.role === 'user'
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
        >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center
        text-xs font-bold shrink-0
        ${isUser ? 'bg-brand/30 text-brand-light' : 'bg-emerald-500/20 text-emerald-400'}`}>
                {isUser ? 'U' : 'AI'}
            </div>
            <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed
        ${isUser
                    ? 'bg-brand/20 text-gray-200 rounded-tr-sm'
                    : 'glass text-gray-300 rounded-tl-sm'}`}>
                {/* Render markdown-like bold + line breaks */}
                {msg.content.split('\n').map((line, i) => (
                    <p key={i} className={line === '' ? 'mt-2' : ''}>{line}</p>
                ))}
                {msg.streaming && (
                    <span className="inline-block w-0.5 h-4 bg-brand animate-pulse ml-0.5" />
                )}
            </div>
        </motion.div>
    )
}

export default function AIAssistant() {
    const [messages, setMessages] = useState([{
        role: 'assistant',
        content: 'Hey! I\'m your TaskFlow AI assistant. I can see your tasks and help you plan, prioritise, and stay focused. What would you like to work on?',
    }])
    const [input, setInput] = useState('')
    const [streaming, setStreaming] = useState(false)
    const [breakdown, setBreakdown] = useState(null)
    const [loading, setLoading] = useState(false)
    const abortRef = useRef(null)
    const bottomRef = useRef(null)
    const createTask = useTaskStore(s => s.createTask)

    // Auto-scroll to latest message
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    async function send(text = input) {
        if (!text.trim() || streaming) return
        setInput('')

        const userMsg = { role: 'user', content: text }
        const aiMsg = { role: 'assistant', content: '', streaming: true }

        setMessages(prev => [...prev, userMsg, aiMsg])
        setStreaming(true)

        abortRef.current = aiService.chatStream(
            [...messages, userMsg],
            // onChunk — append each token to the last message
            (chunk) => setMessages(prev => {
                const copy = [...prev]
                copy[copy.length - 1] = {
                    ...copy[copy.length - 1],
                    content: copy[copy.length - 1].content + chunk,
                }
                return copy
            }),
            // onDone
            () => {
                setStreaming(false)
                setMessages(prev => {
                    const copy = [...prev]
                    copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false }
                    return copy
                })
            },
            // onError
            (err) => { setStreaming(false); toast.error(err) }
        )
    }

    async function runBreakdown(goal) {
        if (!goal.trim()) {
            toast.error('Please enter a goal')
            return
        }
        setLoading(true)
        try {
            const { data } = await aiService.breakdown(goal)
            setBreakdown(data.data)
        } catch (error) {
            console.error('Breakdown failed:', error)
            toast.error(error.response?.data?.message || 'Breakdown failed. Please try again.')
        }
        finally { setLoading(false) }
    }

    async function importBreakdownTasks() {
        if (!breakdown) return
        try {
            await Promise.all(breakdown.tasks.map(t => createTask({
                title: t.title,
                description: t.description,
                priority: t.priority,
                estimatedMinutes: t.estimatedMinutes,
                tags: t.tags,
                dueDate: t.suggestedDueDate,
            })))
            toast.success(`${breakdown.tasks.length} tasks created!`)
            setBreakdown(null)
        } catch (error) {
            console.error('Failed to import breakdown tasks:', error)
            toast.error('Failed to import some tasks. Please try again.')
        }
    }

    return (
        <div className="h-full max-w-5xl mx-auto flex gap-6">

            {/* Chat panel */}
            <div className="flex-1 flex flex-col glass rounded-2xl overflow-hidden">

                <div className="flex items-center gap-3 px-6 py-4 border-b border-white/5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                        <span className="text-emerald-400 text-lg">◎</span>
                    </div>
                    <div>
                        <h1 className="text-sm font-semibold text-white">TaskFlow AI</h1>
                        <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-xs text-gray-500">Gemini 1.5 Flash · online</span>
                        </div>
                    </div>
                    {streaming && (
                        <button onClick={() => abortRef.current?.()}
                            className="ml-auto text-xs text-red-400 glass px-3 py-1.5 rounded-lg hover:bg-red-500/10">
                            Stop
                        </button>
                    )}
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {messages.map((msg, i) => <Message key={i} msg={msg} />)}
                    <div ref={bottomRef} />
                </div>

                {/* Suggestions — only when no conversation yet */}
                {messages.length === 1 && (
                    <div className="px-6 pb-4 flex flex-wrap gap-2">
                        {SUGGESTIONS.map(s => (
                            <button key={s} onClick={() => send(s)}
                                className="text-xs glass-hover px-3 py-2 rounded-full text-gray-400">
                                {s}
                            </button>
                        ))}
                    </div>
                )}

                {/* Input bar */}
                <div className="px-4 pb-4">
                    <div className="flex items-end gap-3 glass rounded-xl p-3">
                        <textarea
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
                            }}
                            placeholder="Ask anything about your tasks... (Shift+Enter for newline)"
                            rows={1}
                            className="flex-1 bg-transparent text-sm text-gray-200
                placeholder-gray-600 outline-none resize-none leading-relaxed"
                        />
                        <button
                            onClick={() => send()}
                            disabled={!input.trim() || streaming}
                            className="btn-primary px-4 py-2 text-sm disabled:opacity-40 shrink-0"
                        >
                            {streaming ? '...' : 'Send'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Right panel: Goal breakdown */}
            <div className="w-80 shrink-0 flex flex-col gap-4">
                <div className="card space-y-4">
                    <h2 className="text-sm font-semibold text-white">Goal breakdown</h2>
                    <p className="text-xs text-gray-500">Paste a goal — AI generates a task list.</p>
                    <textarea
                        id="goal-input"
                        placeholder="e.g. Launch a podcast in 30 days"
                        rows={3}
                        className="input-field text-sm resize-none"
                    />
                    <button
                        onClick={() => runBreakdown(document.getElementById('goal-input').value)}
                        disabled={loading}
                        className="btn-primary w-full text-sm"
                    >
                        {loading ? 'Thinking...' : 'Break it down ◎'}
                    </button>
                </div>

                {/* Breakdown results */}

                {breakdown && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="card space-y-3 overflow-y-auto max-h-[50vh]"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-medium text-white">
                                {breakdown.tasks.length} tasks generated
                            </h3>
                            <span className="text-xs text-gray-500">
                                ~{breakdown.totalEstimatedHours}h total
                            </span>
                        </div>
                        <p className="text-xs text-gray-500">{breakdown.summary}</p>
                        {breakdown.tasks.map((t, i) => (
                            <div key={i} className="glass rounded-xl p-3 space-y-1">
                                <p className="text-xs font-medium text-gray-200">{t.title}</p>
                                <div className="flex items-center gap-2 text-xs text-gray-600">
                                    <span className={
                                        t.priority === 'urgent' ? 'text-red-400' :
                                            t.priority === 'high' ? 'text-orange-400' : 'text-gray-500'
                                    }>{t.priority}</span>
                                    <span>·</span>
                                    <span>{t.estimatedMinutes}m</span>
                                </div>
                            </div>
                        ))}
                        <button onClick={importBreakdownTasks} className="btn-primary w-full text-sm">
                            Import all tasks →
                        </button>
                    </motion.div>
                )}

            </div>
        </div>
    )
}