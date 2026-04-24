import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useUIStore = create(
    persist(
        (set) => ({
            sidebarOpen: true,
            paletteOpen: false,
            activeModal: null,   // 'createTask' | 'editTask' | null
            modalData: null,
            notifications: [],
            unreadCount: 0,

            toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
            openPalette: () => set({ paletteOpen: true }),
            closePalette: () => set({ paletteOpen: false }),

            openModal: (name, data = null) => set({ activeModal: name, modalData: data }),
            closeModal: () => set({ activeModal: null, modalData: null }),

            addNotification: (n) => set(s => ({
                notifications: [n, ...s.notifications].slice(0, 50),
                unreadCount: s.unreadCount + 1,
            })),
            markAllRead: () => set({ unreadCount: 0 }),
        }),
        { name: 'taskflow-ui', partialize: s => ({ sidebarOpen: s.sidebarOpen }) }
    )
)