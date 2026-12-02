import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { parseApiError } from '../api/client'
import { useAuth } from '../auth/authContext'
import AuthShell from '../components/AuthShell'
import Field from '../components/Field'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(form.username.trim(), form.password)
      navigate(location.state?.from || '/predict', { replace: true })
    } catch (err) {
      setError(
        err.response?.status === 401
          ? 'Incorrect username or password.'
          : parseApiError(err, 'Could not sign in.').message,
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Use your loan officer or admin account."
      footer={<>New here? <Link to="/signup">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} className="stack">
        {error && <div className="alert" role="alert">{error}</div>}
        <Field id="username" label="Username">
          {(props) => <input {...props} name="username" value={form.username} onChange={update} autoComplete="username" required autoFocus />}
        </Field>
        <Field id="password" label="Password">
          {(props) => <input {...props} name="password" type="password" value={form.password} onChange={update} autoComplete="current-password" required />}
        </Field>
        <button className="button primary" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  )
}
