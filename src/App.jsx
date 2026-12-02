import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import { AdminRoute, GuestRoute, ProtectedRoute } from './auth/RouteGuards'
import AppShell from './components/AppShell'
import History from './pages/History'
import Learning from './pages/Learning'
import Login from './pages/Login'
import Predict from './pages/Predict'
import Signup from './pages/Signup'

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
              <Route element={<AdminRoute />}>
                <Route path="/learning" element={<Learning />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/predict" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
