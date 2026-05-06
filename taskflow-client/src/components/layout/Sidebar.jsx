import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'

const NAV = [
    { to: '/dashboard', icon: '▦', label: 'Dashboard' },
    { to: '/tasks', icon: '◈', label: 'Tasks' },
    { to: '/ai', icon: '◎', label: 'AI assistant' },
    { to: '/analytics', icon: '⟁', label: 'Analytics' },
    { to: '/calendar', icon: '⊟', label: 'Calendar' },
]
const BOTTOM_NAV = [
    { to: '/profile', icon: '◉', label: 'Profile' },
    // { to: '/settings', icon: '⚙', label: 'Settings' },
]

export default function Sidebar() {
    const { sidebarOpen, toggleSidebar } = useUIStore()
    const user = useAuthStore(s => s.user)
    const logout = useAuthStore(s => s.logout)
    const navigate = useNavigate()

    return (
        <motion.aside
            className="fixed left-0 top-0 h-full z-40 flex flex-col glass border-r border-white/5"
            animate={{ width: sidebarOpen ? 240 : 72 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
            {/* Logo + toggle */}
            <div className="flex items-center h-16 px-4 border-b border-white/5 shrink-0">
                <motion.button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-3 overflow-hidden hover:opacity-80 transition-opacity"
                >
                    <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center shrink-0 text-white font-bold text-sm">
                        TF
                    </div>
                    <AnimatedLabel open={sidebarOpen} className="text-white font-semibold text-sm whitespace-nowrap">
                        TaskFlow AI
                    </AnimatedLabel>
                </motion.button>
                <button onClick={toggleSidebar}
                    className="ml-auto text-gray-500 hover:text-gray-300 transition-colors p-1"
                >
                    {sidebarOpen ? '◁' : '▷'}
                </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 px-2 py-4 space-y-1 overflow-hidden">
                {NAV.map(({ to, icon, label }) => (
                    <NavLink key={to} to={to} className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200
             ${isActive
                            ? 'bg-brand/15 text-brand-light border border-brand/20'
                            : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`
                    }>
                        <span className="text-base w-5 text-center shrink-0">{icon}</span>
                        <AnimatedLabel open={sidebarOpen} className="whitespace-nowrap">{label}</AnimatedLabel>
                    </NavLink>
                ))}
            </nav>

            {/* Bottom: user + settings */}
            <div className="px-2 py-4 space-y-1 border-t border-white/5">
                {BOTTOM_NAV.map(({ to, icon, label }) => (
                    <NavLink key={to} to={to} className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200
             ${isActive ? 'bg-brand/15 text-brand-light' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`
                    }>
                        <span className="text-base w-5 text-center shrink-0">{icon}</span>
                        <AnimatedLabel open={sidebarOpen} className="whitespace-nowrap">{label}</AnimatedLabel>
                    </NavLink>
                ))}

                {/* User avatar row */}
                <div className="flex items-center gap-3 px-3 py-2.5 mt-2">
                    <div className="w-7 h-7 rounded-full bg-brand/30 border border-brand/40
            flex items-center justify-center text-xs text-brand-light font-medium shrink-0">
                        {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <AnimatedLabel open={sidebarOpen} className="flex-1 min-w-0">
                        <p className="text-xs text-gray-300 truncate font-medium">{user?.name}</p>
                        <p className="text-xs text-gray-600 truncate">{user?.email}</p>
                    </AnimatedLabel>
                    <AnimatedLabel open={sidebarOpen}>
                        <button onClick={logout}
                            className="text-gray-600 hover:text-red-400 transition-colors text-xs">
                            out
                        </button>
                    </AnimatedLabel>
                </div>
            </div>
        </motion.aside>
    )
}

// Fades + slides label text in/out on sidebar collapse
function AnimatedLabel({ open, children, className = '' }) {
    return (
        <motion.div
            animate={{ opacity: open ? 1 : 0, width: open ? 'auto' : 0 }}
            transition={{ duration: 0.2 }}
            className={`overflow-hidden ${className}`}
        >
            {children}
        </motion.div>
    )
}