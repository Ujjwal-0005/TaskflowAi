
// App.jsx
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useEffect, useState } from 'react'
import Lenis from '@studio-freight/lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
import { router } from '@/router'
import CommandPalette from '@/components/layout/CommandPalette'
import CreateTaskModal from '@/components/task/CreateTaskModal'
import { useSocket } from '@/hooks/useSocket'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import PageLoader from '@/components/ui/PageLoader'
import api from '@/services/api'

function AppInner() {
  useSocket()   // initialise socket when user is logged in
  const paletteOpen = useUIStore(s => s.paletteOpen)
  return (
    <>
      <RouterProvider router={router} />
      {paletteOpen && <CommandPalette />}
      <CreateTaskModal />
      <Toaster
        position="bottom-right"
        toastOptions={{ style: { background: '#1e1e2e', color: '#cdd6f4', border: '1px solid rgba(255,255,255,0.1)' } }}
      />
    </>
  )
}

export default function App() {
  const [isInitialized, setIsInitialized] = useState(false)
  const setUser = useAuthStore(s => s.updateUser)
  const setAuthState = useAuthStore(s => s)

  // Initialize auth session on app load
  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('accessToken')
        if (token) {
          // Try to fetch current user to validate session
          const { data } = await api.get('/auth/me')
          useAuthStore.setState({ user: data.data.user, accessToken: token })
        }
      } catch (err) {
        // Token invalid or expired — clear it
        localStorage.removeItem('accessToken')
      } finally {
        setIsInitialized(true)
      }
    }

    initAuth()
  }, [])

  // Smooth scroll setup
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true })

    lenis.on('scroll', ScrollTrigger.update)

    const loop = (time) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(loop)
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.destroy()
      gsap.ticker.remove(loop)
    }
  }, [])

  // Ctrl+K / Cmd+K → open command palette
  useEffect(() => {
    const { openPalette } = useUIStore.getState()
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        openPalette()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  if (!isInitialized) return <PageLoader />

  return <AppInner />
}