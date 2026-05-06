import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

// ── Framer Motion variants ────────────────────────────────────────────────────
const heroVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }
}
const stagger = { visible: { transition: { staggerChildren: 0.12 } } }

const cardVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
}

const FEATURES = [
    { icon: '◈', title: 'AI task breakdown', desc: 'Turn any goal into a clear, prioritised task list in seconds.' },
    { icon: '⟳', title: 'Smart scheduling', desc: 'AI maps your tasks to your calendar based on deadlines and energy levels.' },
    { icon: '◎', title: 'Live insights', desc: 'Weekly productivity scores, trends, and actionable recommendations.' },
    { icon: '⌘', title: 'Command palette', desc: 'Ctrl+K to navigate, create, and search — without touching the mouse.' },
    { icon: '⟡', title: 'AI assistant', desc: 'Chat with your tasks. Ask "what should I work on today?" and get a real answer.' },
    { icon: '▦', title: 'Kanban board', desc: 'Drag-and-drop tasks across columns with real-time multi-device sync.' },
]

export default function Landing() {
    return (
        <div className="min-h-screen bg-gray-950 text-gray-100 overflow-x-hidden">

            {/* ── Hero ── */}
            <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
                {/* Static gradient background */}
                <div className="absolute inset-0 bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 pointer-events-none" />

                {/* Radial glow effect */}
                <div className="absolute inset-0 pointer-events-none"
                    style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(99,102,241,0.15) 0%, transparent 70%)' }}
                />

                <motion.div variants={stagger} initial="hidden" animate="visible" className="relative z-10 flex flex-col items-center text-center px-6">
                    <motion.div variants={heroVariants}
                        className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm text-brand-light mb-8"
                    >
                        <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
                        AI-powered productivity — now in beta
                    </motion.div>

                    <motion.h1 variants={heroVariants}
                        className="text-6xl md:text-8xl font-bold leading-none mb-6 max-w-4xl"
                    >
                        Work smarter{' '}
                        <span className="text-gradient">with AI</span>
                    </motion.h1>

                    <motion.p variants={heroVariants}
                        className="text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed"
                    >
                        TaskFlow AI breaks down your goals, schedules your day, and
                        keeps you in flow — all powered by Gemini.
                    </motion.p>

                    <motion.div variants={heroVariants} className="flex gap-4 justify-center flex-wrap">
                        <Link to="/signup" className="btn-primary text-lg px-8 py-3">Get started free</Link>
                        <Link to="/login" className="btn-ghost text-lg px-8 py-3">Sign in</Link>
                    </motion.div>
                </motion.div>

                {/* Scroll indicator */}
                <motion.div
                    className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-gray-600"
                    animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}
                >
                    <div className="w-px h-12 bg-gradient-to-b from-transparent to-gray-600" />
                    <span className="text-xs tracking-widest uppercase">scroll</span>
                </motion.div>
            </section>

            {/* ── Stats ── */}
            <section className="py-20 border-y border-white/5">
                <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true }}
                        className="stat-item"
                    >
                        <div className="text-4xl font-bold text-gradient mb-1">10k+</div>
                        <div className="text-sm text-gray-500">tasks automated</div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.1 }}
                        viewport={{ once: true }}
                        className="stat-item"
                    >
                        <div className="text-4xl font-bold text-gradient mb-1">98%</div>
                        <div className="text-sm text-gray-500">completion rate</div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        viewport={{ once: true }}
                        className="stat-item"
                    >
                        <div className="text-4xl font-bold text-gradient mb-1">3×</div>
                        <div className="text-sm text-gray-500">faster planning</div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                        viewport={{ once: true }}
                        className="stat-item"
                    >
                        <div className="text-4xl font-bold text-gradient mb-1">5min</div>
                        <div className="text-sm text-gray-500">to onboard</div>
                    </motion.div>
                </div>
            </section>

            {/* ── Features ── */}
            <section className="py-32 max-w-6xl mx-auto px-6">
                <div className="text-center mb-20">
                    <h2 className="text-5xl font-bold mb-4">
                        Everything you need to{' '}
                        <span className="text-gradient">stay in flow</span>
                    </h2>
                    <p className="text-gray-400 text-lg max-w-xl mx-auto">
                        Built for makers, engineers, and founders who think in systems.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {FEATURES.map(({ icon, title, desc }, idx) => (
                        <motion.div
                            key={title}
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: idx * 0.1 }}
                            viewport={{ once: true }}
                            className="feature-card card group cursor-default"
                        >
                            <div className="text-3xl mb-4 text-brand group-hover:scale-110 transition-transform duration-300">
                                {icon}
                            </div>
                            <h3 className="text-lg font-semibold mb-2">{title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* ── CTA ── */}
            <section className="py-32 text-center px-6">
                <div className="max-w-2xl mx-auto glass rounded-3xl p-16 glow">
                    <h2 className="text-4xl font-bold mb-4">Ready to 10× your output?</h2>
                    <p className="text-gray-400 mb-8">Join thousands of makers using TaskFlow AI every day.</p>
                    <Link to="/signup" className="btn-primary text-lg px-10 py-4">
                        Start for free →
                    </Link>
                </div>
            </section>

        </div >
    )
}