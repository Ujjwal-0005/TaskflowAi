export default function SkeletonCard({ lines = 2 }) {
    return (
        <div className="card animate-pulse space-y-3">
            <div className="h-3 bg-white/10 rounded-full w-1/3" />
            <div className="h-8 bg-white/10 rounded-lg w-2/3" />
            {lines > 1 && <div className="h-2 bg-white/5 rounded-full w-full" />}
        </div>
    )
}

// src/components/ui/PageLoader.jsx — Suspense fallback
export function PageLoader() {
    return (
        <div className="flex items-center justify-center h-full min-h-64">
            <div className="w-8 h-8 border-2 border-brand/30 border-t-brand
        rounded-full animate-spin" />
        </div>
    )
}