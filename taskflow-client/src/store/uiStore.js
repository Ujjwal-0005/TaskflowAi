import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useUIStore = create(
    persist(
        (set) => ({
            sidebarOpen: true,
            paletteOpen: false,
            notificationPanelOpen: false,
            activeModal: null,   // 'createTask' | 'editTask' | null
            modalData: null,
            notifications: [],
            taskNotifications: [], // grouped by date
            unreadCount: 0,

            toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
            openPalette: () => set({ paletteOpen: true }),
            closePalette: () => set({ paletteOpen: false }),

            toggleNotificationPanel: () => set(s => ({ notificationPanelOpen: !s.notificationPanelOpen })),
            openNotificationPanel: () => set({ notificationPanelOpen: true }),
            closeNotificationPanel: () => set({ notificationPanelOpen: false }),

            openModal: (name, data = null) => set({ activeModal: name, modalData: data }),
            closeModal: () => set({ activeModal: null, modalData: null }),

            addNotification: (n) => set(s => ({
                notifications: [n, ...s.notifications].slice(0, 50),
                unreadCount: s.unreadCount + 1,
            })),
            setNotifications: (notifications) => set({ notifications }),
            setTaskNotifications: (taskNotifications) => set({ taskNotifications }),
            setUnreadCount: (count) => set({ unreadCount: count }),
            markNotificationAsRead: (notifId) => set(s => ({
                notifications: s.notifications.map(n =>
                    n._id === notifId ? { ...n, isRead: true } : n
                ),
                unreadCount: Math.max(0, s.unreadCount - 1),
            })),
            markAllRead: () => set(s => ({
                notifications: s.notifications.map(n => ({ ...n, isRead: true })),
                unreadCount: 0,
            })),
            removeNotification: (notifId) => set(s => ({
                notifications: s.notifications.filter(n => n._id !== notifId),
            })),
        }),
        { name: 'taskflow-ui', partialize: s => ({ sidebarOpen: s.sidebarOpen }) }
    )
)