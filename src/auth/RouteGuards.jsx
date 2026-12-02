import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './authContext'

function FullPageMessage({ children }) {
  return (
    <main className="center-page" role="status">
      <p className="muted">{children}</p>
    </main>
  )
}

export function ProtectedRoute() {
  const { user, loading, startupError } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageMessage>Loading your workspace…</FullPageMessage>
  if (startupError) return <FullPageMessage>{startupError}</FullPageMessage>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function AdminRoute() {
  const { user } = useAuth()
  if (user?.role !== 'ADMIN') return <Navigate to="/predict" replace />
  return <Outlet />
}

export function GuestRoute() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageMessage>Loading…</FullPageMessage>
  if (user) return <Navigate to="/predict" replace />
  return <Outlet />
}
