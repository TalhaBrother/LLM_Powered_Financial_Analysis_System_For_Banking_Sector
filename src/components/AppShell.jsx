import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/authContext'

export default function AppShell() {
  const { user, logout } = useAuth()
  const isAdmin = user.role === 'ADMIN'

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand">Loan Risk Assessment</span>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/predict">Assess</NavLink>
          <NavLink to="/history">History</NavLink>
          <NavLink to="/overview">Data</NavLink>
          <NavLink to="/statistics">Statistics</NavLink>
          <NavLink to="/models">Models</NavLink>
          <NavLink to="/forecast">Forecast</NavLink>
          {isAdmin && <NavLink to="/learning">Model learning</NavLink>}
          {isAdmin && <NavLink to="/users">Users</NavLink>}
        </nav>
        <div className="account">
          <span><strong>{user.first_name || user.username}</strong> <span className="role">{isAdmin ? 'Admin' : 'Loan Officer'}</span></span>
          <button className="button ghost" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>
      <Outlet />
    </div>
  )
}
