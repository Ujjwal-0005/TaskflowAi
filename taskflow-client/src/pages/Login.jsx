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

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const { login, isLoading } = useAuthStore()
  const navigate = useNavigate()

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    if (!form.email) errs.email = 'Email required'
    if (!form.password) errs.password = 'Password required'
    if (Object.keys(errs).length) { setErrors(errs); return }

    const result = await login(form.email, form.password)
    if (result.ok) navigate('/dashboard')
    else toast.error(result.message || 'Login failed')
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      {/* Background glow */}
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

      <motion.div {...cardAnim} className="w-full max-w-md relative">
        <div className="card space-y-6">
          <div className="text-center space-y-2">
            <button
              onClick={() => navigate('/')}
              className="w-12 h-12 rounded-2xl bg-brand/20 border border-brand/30
              flex items-center justify-center mx-auto text-brand font-bold text-lg hover:bg-brand/30 transition-colors cursor-pointer"
            >
              TF
            </button>
            <h1 className="text-2xl font-bold text-white">Welcome back</h1>
            <p className="text-sm text-gray-500">Sign in to your TaskFlow account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-gray-500 font-medium">Email</label>
              <input
                type="email" value={form.email}
                onChange={e => set('email', e.target.value)}
                placeholder="you@example.com"
                className={`input-field ${errors.email ? 'border-red-500/50' : ''}`}
              />
              {errors.email && <p className="text-xs text-red-400">{errors.email}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-gray-500 font-medium">Password</label>
              <input
                type="password" value={form.password}
                onChange={e => set('password', e.target.value)}
                placeholder="••••••••"
                className={`input-field ${errors.password ? 'border-red-500/50' : ''}`}
              />
              {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
            </div>

            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="btn-primary w-full py-3 mt-2"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : 'Sign in'}
            </motion.button>
          </form>

          <p className="text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link to="/signup" className="text-brand-light hover:underline">Sign up free</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
