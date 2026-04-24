import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as THREE from 'three'

gsap.registerPlugin(ScrollTrigger)

// ── Three.js floating particle field ─────────────────────────────────────────
function useThreeScene(canvasRef) {
    useEffect(() => {
        const canvas = canvasRef.current
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false })
        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100)
        camera.position.set(0, 0, 5)

        renderer.setSize(innerWidth, innerHeight)
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
        renderer.shadowMap.enabled = false

        // Particle geometry — 1000 points (reduced from 2000) scattered in a sphere
        const geo = new THREE.BufferGeometry()
        const N = 1000
        const pos = new Float32Array(N * 3)
        for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 12
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))

        const mat = new THREE.PointsMaterial({
            color: 0x6366f1, size: 0.035, transparent: true, opacity: 0.6
        })
        const points = new THREE.Points(geo, mat)
        scene.add(points)

        // Mouse parallax with throttling
        let mx = 0, my = 0, mouseTimeout
        const onMouse = (e) => {
            mx = (e.clientX / innerWidth - 0.5) * 0.3
            my = (e.clientY / innerHeight - 0.5) * 0.3
        }
        window.addEventListener('mousemove', onMouse, { passive: true })

        const onResize = () => {
            camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
            renderer.setSize(innerWidth, innerHeight)
        }
        window.addEventListener('resize', onResize)

        let raf
        const animate = () => {
            raf = requestAnimationFrame(animate)
            points.rotation.y += 0.0005
            points.rotation.x += 0.0002
            // Smooth mouse tracking with less frequent updates
            camera.position.x += (mx - camera.position.x) * 0.015
            camera.position.y += (-my - camera.position.y) * 0.015
            renderer.render(scene, camera)
        }
        animate()

        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('mousemove', onMouse)
            window.removeEventListener('resize', onResize)
            renderer.dispose()
            geo.dispose()
            mat.dispose()
        }
    }, [canvasRef])
}

// ── GSAP scroll animations ────────────────────────────────────────────────────
function useScrollAnimations() {
    useEffect(() => {
        // Stagger reveal for feature cards
        gsap.fromTo('.feature-card',
            { opacity: 0, y: 60 },
            {
                opacity: 1, y: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out',
                scrollTrigger: { trigger: '.features-section', start: 'top 75%' }
            }
        )
        // Horizontal text marquee feel for the stats row
        gsap.fromTo('.stat-item',
            { opacity: 0, scale: 0.85 },
            {
                opacity: 1, scale: 1, stagger: 0.1, duration: 0.6, ease: 'back.out(1.4)',
                scrollTrigger: { trigger: '.stats-section', start: 'top 80%' }
            }
        )
        return () => ScrollTrigger.getAll().forEach(t => t.kill())
    }, [])
}

// ── Framer Motion variants ────────────────────────────────────────────────────
const heroVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }
}
const stagger = { visible: { transition: { staggerChildren: 0.12 } } }

const FEATURES = [
    { icon: '◈', title: 'AI task breakdown', desc: 'Turn any goal into a clear, prioritised task list in seconds.' },
    { icon: '⟳', title: 'Smart scheduling', desc: 'AI maps your tasks to your calendar based on deadlines and energy levels.' },
    { icon: '◎', title: 'Live insights', desc: 'Weekly productivity scores, trends, and actionable recommendations.' },
    { icon: '⌘', title: 'Command palette', desc: 'Ctrl+K to navigate, create, and search — without touching the mouse.' },
    { icon: '⟡', title: 'AI assistant', desc: 'Chat with your tasks. Ask "what should I work on today?" and get a real answer.' },
    { icon: '▦', title: 'Kanban board', desc: 'Drag-and-drop tasks across columns with real-time multi-device sync.' },
]

export default function Landing() {
    const canvasRef = useRef(null)
    useThreeScene(canvasRef)
    useScrollAnimations()

    return (
        <div className="min-h-screen bg-gray-950 text-gray-100 overflow-x-hidden">

            {/* ── Hero ── */}
            <section className="relative min-h-screen flex items-center justify-center">
                <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

                {/* Radial gradient overlay */}
                <div className="absolute inset-0 bg-radial-gradient pointer-events-none"
                    style={{ background: 'radial-gradient(ellipse 80% 50% at 50% 40%, rgba(99,102,241,0.12) 0%, transparent 70%)' }}
                />
                <motion.div variants={stagger} initial="hidden" animate="visible" className="relative z-10 flex flex-col items-center text-center">
                    <motion.div variants={heroVariants}
                        className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm text-brand-light mb-8"
                    >
                        <span className="w-2 h-2 rounded-full bg-brand animate-pulse " />
                        AI-powered productivity — now in beta
                    </motion.div>

                    <motion.h1 variants={heroVariants}
                        className="text-6xl md:text-8xl font-bold leading-none mb-6"
                    >
                        Work smarter{' '}
                        <span className="text-gradient ">with AI</span>
                    </motion.h1>

                    <motion.p variants={heroVariants}
                        className="text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed"
                    >
                        TaskFlow AI breaks down your goals, schedules your day, and
                        keeps you in flow — all powered by Gemini.
                    </motion.p>

                    <motion.div variants={heroVariants} className="flex gap-4 justify-center flex-wrap">
                        <Link to="/signup" className="btn-primary text-lg px-8 py-3 ">Get started free</Link>
                        <Link to="/login" className="btn-ghost  text-lg px-8 py-3">Sign in</Link>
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
            <section className="stats-section py-20 border-y border-white/5">
                <div className="max-w-5xl  mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                    {[{ n: '10k+', l: 'tasks automated' }, { n: '98%', l: 'completion rate' },
                    { n: '3×', l: 'faster planning' }, { n: '5min', l: 'to onboard' }].map(({ n, l }) => (
                        <div key={l} className="stat-item">
                            <div className="text-4xl font-bold text-gradient mb-1">{n}</div>
                            <div className="text-sm text-gray-500">{l}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Features ── */}
            <section className="features-section py-32 max-w-6xl mx-auto px-6">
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
                    {FEATURES.map(({ icon, title, desc }) => (
                        <div key={title} className="feature-card card group cursor-default">
                            <div className="text-3xl mb-4 text-brand group-hover:scale-110 transition-transform duration-300">
                                {icon}
                            </div>
                            <h3 className="text-lg font-semibold mb-2">{title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
                        </div>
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