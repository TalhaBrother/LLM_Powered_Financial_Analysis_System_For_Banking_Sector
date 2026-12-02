import { useEffect, useState } from 'react'
import { api, parseApiError } from '../api/client'
import { useAuth } from '../auth/authContext'
import Field from '../components/Field'

const EMPTY = { first_name: '', last_name: '', username: '', email: '', role: 'LOAN_OFFICER', password: '' }

function CreateUser({ onCreated }) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  function update(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const { data } = await api.post('/auth/users/', { ...form, username: form.username.trim(), email: form.email.trim() })
      onCreated(data)
      setForm(EMPTY)
      setErrors({})
    } catch (err) {
      const parsed = parseApiError(err, 'Could not create the user.')
      setErrors(parsed.fields)
      setMessage(parsed.message)
    } finally {
      setSaving(false)
    }
  }

  const input = (name, label, attributes = {}) => (
    <Field id={`new-${name}`} label={label} error={errors[name]}>
      {(props) => <input {...props} name={name} value={form[name]} onChange={update} required {...attributes} />}
    </Field>
  )

  return (
    <form className="panel stack" onSubmit={submit}>
      <h2>Add a user</h2>
      {message && <div className="alert" role="alert">{message}</div>}
      <div className="three-col">
        {input('first_name', 'First name')}
        {input('last_name', 'Last name')}
        {input('username', 'Username', { autoComplete: 'off' })}
        {input('email', 'Email', { type: 'email', autoComplete: 'off' })}
        <Field id="new-role" label="Role" error={errors.role}>
          {(props) => (
            <select {...props} name="role" value={form.role} onChange={update}>
              <option value="LOAN_OFFICER">Loan Officer</option>
              <option value="ADMIN">Admin</option>
            </select>
          )}
        </Field>
        {input('password', 'Temporary password', { type: 'password', autoComplete: 'new-password', minLength: 8 })}
      </div>
      <div className="form-actions">
        <button className="button primary" disabled={saving}>{saving ? 'Adding…' : 'Add user'}</button>
        <span className="muted small-text">Share the temporary password privately. The user can be given a new one at any time.</span>
      </div>
    </form>
  )
}

function UserRow({ user, isSelf, onChanged }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resetting, setResetting] = useState(false)
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')

  async function change(changes) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { data } = await api.patch(`/auth/users/${user.id}/`, changes)
      onChanged(data)
    } catch (err) {
      setError(parseApiError(err, 'Could not update the user.').message)
    } finally {
      setBusy(false)
    }
  }

  async function reset(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post(`/auth/users/${user.id}/reset-password/`, { password })
      setResetting(false)
      setPassword('')
      setNotice('Password changed.')
    } catch (err) {
      const parsed = parseApiError(err, 'Could not reset the password.')
      setError(parsed.fields.password || parsed.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="panel history-item">
      <div className="history-row">
        <div>
          <strong>{user.first_name} {user.last_name}</strong> <span className="muted">@{user.username}</span>
          {!user.is_active && <> <span className="tier tier-review">Deactivated</span></>}
          {isSelf && <> <span className="role">You</span></>}
          <p className="muted small-text">{user.email} · Joined {new Date(user.date_joined).toLocaleDateString()}{user.last_login ? ` · Last login ${new Date(user.last_login).toLocaleDateString()}` : ''}</p>
        </div>
        <div className="form-actions">
          <label className="sr-only" htmlFor={`role-${user.id}`}>Role for {user.username}</label>
          <select id={`role-${user.id}`} value={user.role} onChange={(event) => change({ role: event.target.value })} disabled={busy || isSelf} className="compact-select">
            <option value="LOAN_OFFICER">Loan Officer</option>
            <option value="ADMIN">Admin</option>
          </select>
          {!isSelf && (
            <button className="button ghost small" type="button" disabled={busy} onClick={() => change({ is_active: !user.is_active })}>
              {user.is_active ? 'Deactivate' : 'Reactivate'}
            </button>
          )}
          <button className="button ghost small" type="button" disabled={busy} onClick={() => { setResetting((v) => !v); setError(''); setNotice('') }}>Reset password</button>
        </div>
      </div>
      {resetting && (
        <form className="outcome-form" onSubmit={reset}>
          <Field id={`pw-${user.id}`} label="New password">
            {(props) => <input {...props} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />}
          </Field>
          <div className="form-actions"><button className="button primary small" disabled={busy}>Save password</button></div>
        </form>
      )}
      {error && <div className="alert page-alert" role="alert">{error}</div>}
      {notice && <div className="notice" role="status">{notice}</div>}
    </article>
  )
}

export default function Users() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/auth/users/')
      .then(({ data }) => { if (active) setUsers(data) })
      .catch((err) => { if (active) setError(parseApiError(err, 'Could not load users.').message) })
    return () => { active = false }
  }, [])

  const replace = (updated) => setUsers((current) => current.map((u) => (u.id === updated.id ? updated : u)))

  return (
    <main className="workspace">
      <div className="page-heading">
        <div>
          <h1>Users</h1>
          <p className="muted">Create accounts, change roles, deactivate users, and reset passwords (thesis UC-07).</p>
        </div>
      </div>
      <div className="stack">
        <CreateUser onCreated={(created) => setUsers((current) => [...(current ?? []), created].sort((a, b) => a.username.localeCompare(b.username)))} />
        {error && <div className="alert" role="alert">{error}</div>}
        {!users && !error && <p className="muted" role="status">Loading users…</p>}
        <div className="history-list">
          {users?.map((u) => <UserRow key={u.id} user={u} isSelf={u.id === me.id} onChanged={replace} />)}
        </div>
      </div>
    </main>
  )
}
