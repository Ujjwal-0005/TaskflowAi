import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '@/services/api'

export const useAuthStore = create(
    persist(
        (set, get) => ({
            user: null,
            accessToken: null,
            isLoading: false,

            login: async (email, password) => {
                set({ isLoading: true })
                try {
                    const { data } = await api.post('/auth/login', { email, password })
                    localStorage.setItem('accessToken', data.data.accessToken)
                    set({ user: data.data.user, accessToken: data.data.accessToken })
                    return { ok: true }
                } catch (err) {
                    return { ok: false, message: err.response?.data?.message }
                } finally {
                    set({ isLoading: false })
                }
            },

            register: async (name, email, password) => {
                set({ isLoading: true })
                try {
                    const { data } = await api.post('/auth/register', { name, email, password })
                    localStorage.setItem('accessToken', data.data.accessToken)
                    set({ user: data.data.user, accessToken: data.data.accessToken })
                    return { ok: true }
                } catch (err) {
                    return { ok: false, message: err.response?.data?.message }
                } finally {
                    set({ isLoading: false })
                }
            },

            logout: async () => {
                try { await api.post('/auth/logout') } catch { }
                localStorage.removeItem('accessToken')
                set({ user: null, accessToken: null })
            },

            updateUser: (updates) =>
                set(state => ({ user: { ...state.user, ...updates } })),

            isAuthenticated: () => !!get().user,
        }),
        {
            name: 'taskflow-auth',
            partialize: (state) => ({ user: state.user }),
            // Don't persist accessToken — it's in localStorage via the Axios interceptor
        }
    )
)
