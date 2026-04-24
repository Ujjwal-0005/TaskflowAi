// src/router/ProtectedRoute.jsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

export function ProtectedRoute() {
    const user = useAuthStore(s => s.user)
    return user ? <Outlet /> : <Navigate to="/login" replace />
}

export function PublicRoute() {
    const user = useAuthStore(s => s.user)
    return !user ? <Outlet /> : <Navigate to="/dashboard" replace />
}