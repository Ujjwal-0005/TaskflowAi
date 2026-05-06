
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'
import { ChevronLeft } from 'lucide-react'

// Shared card animation
const cardAnim = {
    initial: { opacity: 0, y: 32, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}


// ── Signup.jsx — same structure, extra name field + password rules ────────────
export default function Signup() {
    const [form, setForm] = useState({ name: '', email: '', password: '' })
    const [errors, setErrors] = useState({})
    const [strength, setStrength] = useState(0)
    const { register, isLoading } = useAuthStore()
    const navigate = useNavigate()

    const calcStrength = (p) => {
        let s = 0
        if (p.length >= 8) s++
        if (/[A-Z]/.test(p)) s++
        if (/[0-9]/.test(p)) s++
        if (/[^A-Za-z0-9]/.test(p)) s++
        return s
    }

    const set = (k, v) => {
        setForm(f => ({ ...f, [k]: v }))
        setErrors(e => ({ ...e, [k]: '' }))
        if (k === 'password') setStrength(calcStrength(v))
    }

    async function handleSubmit(e) {
        e.preventDefault()
        const errs = {}
        if (!form.name || form.name.length < 2) errs.name = 'Name too short'
        if (!form.email) errs.email = 'Email required'
        if (strength < 2) errs.password = 'Password too weak'
        if (Object.keys(errs).length) { setErrors(errs); return }

        const result = await register(form.name, form.email, form.password)
        if (result.ok) navigate('/onboarding')
        else toast.error(result.message || 'Registration failed')
    }

    const STRENGTH_LABEL = ['', 'Weak', 'Fair', 'Good', 'Strong']
    const STRENGTH_COLOR = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500']

    return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
            <div className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 30%, rgba(99,102,241,0.08) 0%, transparent 70%)' }}
            />

            {/* Back button */}
            <button
                onClick={() => navigate('/')}
                className="absolute top-8 left-8 flex items-center gap-2 text-gray-400 hover:text-gray-200 transition-colors text-sm"
            >
                <ChevronLeft size={18} />
                Back
            </button>

            <motion.div {...cardAnim} className="w-full max-w-md">
                <div className="card space-y-6">
                    <div className="text-center space-y-2">
                        <button
                            onClick={() => navigate('/')}
                            className="w-12 h-12 rounded-2xl bg-brand/20 border border-brand/30
              flex items-center justify-center mx-auto text-brand font-bold text-lg hover:bg-brand/30 transition-colors cursor-pointer"
                        >
                            TF
                        </button>
                        <h1 className="text-2xl font-bold text-white">Create your account</h1>
                        <p className="text-sm text-gray-500">Start building better habits today</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {[
                            { key: 'name', label: 'Full name', type: 'text', placeholder: 'Ada Lovelace' },
                            { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
                        ].map(({ key, label, type, placeholder }) => (
                            <div key={key} className="space-y-1">
                                <label className="text-xs text-gray-500 font-medium">{label}</label>
                                <input type={type} value={form[key]}
                                    onChange={e => set(key, e.target.value)}
                                    placeholder={placeholder}
                                    className={`input-field ${errors[key] ? 'border-red-500/50' : ''}`}
                                />
                                {errors[key] && <p className="text-xs text-red-400">{errors[key]}</p>}
                            </div>
                        ))}

                        <div className="space-y-2">
                            <label className="text-xs text-gray-500 font-medium">Password</label>
                            <input type="password" value={form.password}
                                onChange={e => set('password', e.target.value)}
                                placeholder="Min 8 chars, 1 uppercase, 1 number"
                                className={`input-field ${errors.password ? 'border-red-500/50' : ''}`}
                            />
                            {form.password && (
                                <div className="space-y-1">
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4].map(i => (
                                            <motion.div key={i}
                                                className={`h-1 flex-1 rounded-full transition-colors duration-300
                          ${i <= strength ? STRENGTH_COLOR[strength] : 'bg-white/10'}`}
                                                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                                                style={{ transformOrigin: 'left' }}
                                            />
                                        ))}
                                    </div>
                                    <p className={`text-xs ${strength >= 3 ? 'text-emerald-400' :
                                        strength >= 2 ? 'text-yellow-400' : 'text-red-400'
                                        }`}>{STRENGTH_LABEL[strength]}</p>
                                </div>
                            )}
                            {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
                        </div>

                        <motion.button type="submit" disabled={isLoading}
                            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                            className="btn-primary w-full py-3 mt-2"
                        >
                            {isLoading ? 'Creating account...' : 'Create account →'}
                        </motion.button>
                    </form>

                    <p className="text-center text-sm text-gray-600">
                        Already have an account?{' '}
                        <Link to="/login" className="text-brand-light hover:underline">Sign in</Link>
                    </p>
                </div>
            </motion.div>
        </div>
    )
}