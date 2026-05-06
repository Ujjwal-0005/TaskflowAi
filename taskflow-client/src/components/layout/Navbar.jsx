import { useUIStore } from '@/store/uiStore'
import { motion } from 'framer-motion'
import NotificationPanel from './NotificationPanel'

export default function Navbar() {
    const { openPalette, unreadCount, openModal, toggleNotificationPanel } = useUIStore()

    return (
        <header className="h-16 flex items-center justify-between px-6
      border-b border-white/5 bg-gray-950/80 backdrop-blur-md shrink-0 sticky top-0 z-30">

            {/* Command palette trigger — looks like a search bar */}
            <button
                onClick={openPalette}
                className="flex items-center gap-3 glass px-4 py-2 rounded-lg text-sm
          text-gray-500 hover:text-gray-300 transition-all duration-200 w-64 ml-4"
            >
                <span>⌕</span>
                <span>Search or jump to...</span>
                <kbd className="ml-auto text-xs glass px-1.5 py-0.5 rounded text-gray-600">⌘K</kbd>
            </button>

            <div className="flex items-center gap-3">
                {/* Quick create */}
                <button
                    onClick={() => openModal('createTask')}
                    className="btn-primary text-sm px-4 py-2"
                >
                    + New task
                </button>

                {/* Notification bell */}
                <button
                    onClick={toggleNotificationPanel}
                    className="relative glass p-2.5 rounded-lg text-gray-400 hover:text-white transition-colors"
                >
                    <span>🔔</span>
                    {unreadCount > 0 && (
                        <motion.span
                            initial={{ scale: 0 }} animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full
                text-white text-xs flex items-center justify-center font-bold"
                        >
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </motion.span>
                    )}
                </button>

                <NotificationPanel />
            </div>
        </header>
    )
}