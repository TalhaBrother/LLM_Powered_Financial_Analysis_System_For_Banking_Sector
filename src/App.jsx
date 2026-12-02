import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import { AdminRoute, GuestRoute, ProtectedRoute } from './auth/RouteGuards'
import AppShell from './components/AppShell'
import History from './pages/History'
import Learning from './pages/Learning'
import Login from './pages/Login'
import Predict from './pages/Predict'
import Signup from './pages/Signup'
import Users from './pages/Users'

const Overview = lazy(() => import('./pages/Overview'))
const StatisticalTests = lazy(() => import('./pages/StatisticalTests'))
const ModelComparison = lazy(() => import('./pages/ModelComparison'))
const Forecast = lazy(() => import('./pages/Forecast'))

function Charts({ children }) {
  return <Suspense fallback={<main className="workspace"><p className="muted" role="status">Loading…</p></main>}>{children}</Suspense>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/predict" element={<Predict />} />
              <Route path="/history" element={<History />} />
              <Route path="/overview" element={<Charts><Overview /></Charts>} />
              <Route path="/statistics" element={<Charts><StatisticalTests /></Charts>} />
              <Route path="/models" element={<Charts><ModelComparison /></Charts>} />
              <Route path="/forecast" element={<Charts><Forecast /></Charts>} />
              <Route element={<AdminRoute />}>
                <Route path="/learning" element={<Learning />} />
                <Route path="/users" element={<Users />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/predict" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
