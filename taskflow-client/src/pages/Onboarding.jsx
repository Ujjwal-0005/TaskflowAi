import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '@/store/authStore'
import { useTaskStore } from '@/store/taskStore'
import { aiService } from '@/services/aiService'
import api from '@/services/api'
import toast from 'react-hot-toast'

const ROLES = ['Engineer', 'Designer', 'Founder', 'Student', 'Manager', 'Freelancer', 'Other']
const GOALS = [
    { id: 'focus', label: 'Deep focus', icon: '◉' },
    { id: 'ship', label: 'Ship faster', icon: '◈' },
    { id: 'habits', label: 'Build habits', icon: '⟳' },
    { id: 'balance', label: 'Work-life balance', icon: '⊟' },
    { id: 'learn', label: 'Learn faster', icon: '⟡' },
    { id: 'projects', label: 'Manage projects', icon: '▦' },
]

const SLIDE = {
    enter: (dir) => ({ opacity: 0, x: dir > 0 ? 48 : -48 }),
    center: { opacity: 1, x: 0 },
    exit: (dir) => ({ opacity: 0, x: dir > 0 ? -48 : 48 }),
}

export default function Onboarding() {
    const [step, setStep] = useState(0)
    const [dir, setDir] = useState(1)
    const [loading, setLoading] = useState(false)
    const [data, setData] = useState({
        role: '', goals: [], firstGoal: '', workStart: '09:00', workEnd: '18:00',
    })
    const [breakdown, setBreakdown] = useState(null)
    const navigate = useNavigate()
    const updateUser = useAuthStore(s => s.updateUser)
    const createTask = useTaskStore(s => s.createTask)

    const go = (n) => { setDir(n > step ? 1 : -1); setStep(n) }

    async function runBreakdown() {
        if (!data.firstGoal.trim()) { go(3); return }
        setLoading(true)
        try {
            const { data: res } = await aiService.breakdown(data.firstGoal)
            setBreakdown(res.data)
            go(3)
        } catch { toast.error('AI unavailable — skipping breakdown'); go(3) }
        finally { setLoading(false) }
    }

    async function finish() {
        setLoading(true)
        try {
            // Persist preferences to backend
            await api.patch('/users/me', {
                isOnboarded: true,
                preferences: { workStart: data.workStart, workEnd: data.workEnd },
            })
            updateUser({ isOnboarded: true })

            // Import AI-generated tasks if they accepted the breakdown
            if (breakdown) {
                await Promise.all(
                    breakdown.tasks.map(t => createTask({
                        title: t.title, description: t.description,
                        priority: t.priority, estimatedMinutes: t.estimatedMinutes,
                        tags: t.tags, dueDate: t.suggestedDueDate,
                    }))
                )
            }
            toast.success('Welcome to TaskFlow AI!')
            navigate('/dashboard')
        } catch { toast.error('Something went wrong'); setLoading(false) }
    }

    const STEPS = [
        // Step 0 — role
        <div className="space-y-6">
            <StepHeader icon="◉" title="What's your role?" sub="Helps us tailor your experience" />
            <div className="grid grid-cols-2 gap-3">
                {ROLES.map(r => (
                    <button key={r}
                        onClick={() => setData(d => ({ ...d, role: r }))}
                        className={`py-3 rounded-xl text-sm font-medium transition-all duration-200
              ${data.role === r
                                ? 'bg-brand/20 border-2 border-brand text-brand-light'
                                : 'glass-hover text-gray-400'}`}
                    >{r}</button>
                ))}
            </div>
            <StepNav onNext={() => go(1)} nextDisabled={!data.role} />
        </div>,

        // Step 1 — goals
        <div className="space-y-6">
            <StepHeader icon="⟡" title="What are you optimising for?" sub="Pick everything that applies" />
            <div className="grid grid-cols-2 gap-3">
                {GOALS.map(g => {
                    const active = data.goals.includes(g.id)
                    return (
                        <button key={g.id}
                            onClick={() => setData(d => ({
                                ...d,
                                goals: active ? d.goals.filter(x => x !== g.id) : [...d.goals, g.id]
                            }))}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                transition-all duration-200
                ${active ? 'bg-brand/20 border-2 border-brand text-brand-light'
                                    : 'glass-hover text-gray-400'}`}
                        >
                            <span>{g.icon}</span>
                            {g.label}
                        </button>
                    )
                })}
            </div>
            <StepNav onBack={() => go(0)} onNext={() => go(2)} nextDisabled={!data.goals.length} />
        </div>,

        // Step 2 — first goal + work hours
        <div className="space-y-6">
            <StepHeader icon="◎" title="Let AI plan your first goal" sub="Type a goal and we'll break it into tasks" />
            <textarea
                value={data.firstGoal}
                onChange={e => setData(d => ({ ...d, firstGoal: e.target.value }))}
                placeholder="e.g. Build and launch my portfolio website in 3 weeks"
                rows={3}
                className="input-field resize-none"
            />
            <div className="grid grid-cols-2 gap-4">
                {[{ k: 'workStart', l: 'Work starts' }, { k: 'workEnd', l: 'Work ends' }].map(({ k, l }) => (
                    <div key={k} className="space-y-1">
                        <label className="text-xs text-gray-500">{l}</label>
                        <input type="time" value={data[k]}
                            onChange={e => setData(d => ({ ...d, [k]: e.target.value }))}
                            className="input-field"
                        />
                    </div>
                ))}
            </div>
            <StepNav
                onBack={() => go(1)}
                onNext={runBreakdown}
                nextLabel={loading ? 'AI is thinking...' : data.firstGoal ? 'Break it down ◎' : 'Skip →'}
                nextDisabled={loading}
            />
        </div>,

        // Step 3 — review + launch
        <div className="space-y-6">
            <StepHeader icon="▦" title="You're all set!" sub={
                breakdown
                    ? `${breakdown.tasks.length} tasks ready to import`
                    : 'Your workspace is configured'
            } />

            {breakdown && (
                <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
                    {breakdown.tasks.map((t, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, x: 12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.06 }}
                            className="flex items-center gap-3 glass rounded-xl px-4 py-3"
                        >
                            <span className={`w-2 h-2 rounded-full shrink-0 ${t.priority === 'urgent' ? 'bg-red-500' : t.priority === 'high' ? 'bg-orange-500' : 'bg-brand'
                                }`} />
                            <span className="text-sm text-gray-300 truncate">{t.title}</span>
                            <span className="text-xs text-gray-600 shrink-0 ml-auto">{t.estimatedMinutes}m</span>
                        </motion.div>
                    ))}
                </div>
            )}

            <motion.button
                onClick={finish}
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn-primary w-full py-4 text-base"
            >
                {loading ? 'Setting up...' : breakdown ? 'Import tasks & go to dashboard →' : 'Go to dashboard →'}
            </motion.button>
        </div>,
    ]

    return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
            <div className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 30%, rgba(99,102,241,0.1) 0%, transparent 70%)' }}
            />

            <div className="w-full max-w-md relative">
                {/* Progress dots */}
                <div className="flex justify-center gap-2 mb-8">
                    {STEPS.map((_, i) => (
                        <motion.div key={i}
                            animate={{ width: i === step ? 24 : 8, opacity: i <= step ? 1 : 0.3 }}
                            className={`h-2 rounded-full ${i === step ? 'bg-brand' : 'bg-white/20'}`}
                        />
                    ))}
                </div>

                <div className="card overflow-hidden">
                    <AnimatePresence mode="wait" custom={dir}>
                        <motion.div
                            key={step}
                            custom={dir}
                            variants={SLIDE}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {STEPS[step]}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    )
}

function StepHeader({ icon, title, sub }) {
    return (
        <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-brand/20 border border-brand/30
        flex items-center justify-center mx-auto text-2xl text-brand">
                {icon}
            </div>
            <h2 className="text-xl font-bold text-white">{title}</h2>
            <p className="text-sm text-gray-500">{sub}</p>
        </div>
    )
}

function StepNav({ onBack, onNext, nextDisabled, nextLabel = 'Continue →' }) {
    return (
        <div className="flex gap-3 pt-2">
            {onBack && (
                <button onClick={onBack} className="btn-ghost flex-1">← Back</button>
            )}
            <motion.button
                onClick={onNext}
                disabled={nextDisabled}
                whileTap={{ scale: 0.97 }}
                className="btn-primary flex-1 disabled:opacity-40"
            >
                {nextLabel}
            </motion.button>
        </div>
    )
}