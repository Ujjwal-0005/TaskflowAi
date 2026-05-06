import { Outlet } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import { useUIStore } from '@/store/uiStore'
import { useSocket } from '@/hooks/useSocket'

export default function AppLayout() {
  const sidebarOpen = useUIStore(s => s.sidebarOpen)
  useSocket()  // Initialize socket connection and fetch initial notifications

  return (
    <div className="flex h-screen w-screen bg-gray-950 overflow-hidden">
      <Sidebar />

      {/* Main area shifts right when sidebar is open */}
      <motion.div
        className="flex flex-col flex-1 min-w-0 h-screen"
        animate={{ marginLeft: sidebarOpen ? 240 : 72 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <Navbar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-6 pointer-events-auto touch-action-auto" style={{ overscrollBehavior: 'auto' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </motion.div>
    </div>
  )
}