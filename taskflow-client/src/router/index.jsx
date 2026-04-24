// src/router/index.jsx
import { createBrowserRouter } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { ProtectedRoute, PublicRoute } from './ProtectedRoute'
import AppLayout from '@/components/layout/AppLayout'
import PageLoader from '@/components/ui/PageLoader'

// Code-split every page — only Landing loads on first visit
const Landing = lazy(() => import('@/pages/Landing'))
const Login = lazy(() => import('@/pages/Login'))
const Signup = lazy(() => import('@/pages/Signup'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const TaskBoard = lazy(() => import('@/pages/TaskBoard'))
const AIAssistant = lazy(() => import('@/pages/AIAssistant'))
const Analytics = lazy(() => import('@/pages/Analytics'))
const Calendar = lazy(() => import('@/pages/Calendar'))
const Profile = lazy(() => import('@/pages/Profile'))
const Settings = lazy(() => import('@/pages/Settings'))
const Onboarding = lazy(() => import('@/pages/Onboarding'))

const S = (C) => <Suspense fallback={<PageLoader />}><C /></Suspense>

export const router = createBrowserRouter([
    { path: '/', element: S(Landing) },
    {
        element: <PublicRoute />,
        children: [
            { path: '/login', element: S(Login) },
            { path: '/signup', element: S(Signup) },
        ],
    },
    {
        element: <ProtectedRoute />,
        children: [
            { path: '/onboarding', element: S(Onboarding) },
            {
                element: <AppLayout />,   // sidebar + navbar shell
                children: [
                    { path: '/dashboard', element: S(Dashboard) },
                    { path: '/tasks', element: S(TaskBoard) },
                    { path: '/ai', element: S(AIAssistant) },
                    { path: '/analytics', element: S(Analytics) },
                    { path: '/calendar', element: S(Calendar) },
                    { path: '/profile', element: S(Profile) },
                    { path: '/settings', element: S(Settings) },
                ],
            },
        ],
    },
])