import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { parseApiError } from '../api/client'
import { useAuth } from '../auth/authContext'
import AuthShell from '../components/AuthShell'
import Field from '../components/Field'

const EMPTY = { first_name: '', last_name: '', username: '', email: '', password: '', password_confirm: '' }

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    if (form.password !== form.password_confirm) {
      setErrors({ password_confirm: 'Passwords do not match.' })
      return
    }
    setSubmitting(true)
    try {
      await signup({
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
      })
      navigate('/predict', { replace: true })
    } catch (err) {
      const parsed = parseApiError(err, 'Could not create the account.')
      setErrors(parsed.fields)
      setMessage(parsed.message)
    } finally {
      setSubmitting(false)
    }
  }

  const input = (name, label, attributes = {}, hint) => (
    <Field id={name} label={label} hint={hint} error={errors[name]}>
      {(props) => <input {...props} name={name} value={form[name]} onChange={update} required {...attributes} />}
    </Field>
  )

  return (
    <AuthShell
      title="Create account"
      subtitle="New accounts are created as Loan Officers."
      footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} className="stack">
        {message && <div className="alert" role="alert">{message}</div>}
        <div className="two-col">
          {input('first_name', 'First name', { autoComplete: 'given-name', autoFocus: true })}
          {input('last_name', 'Last name', { autoComplete: 'family-name' })}
        </div>
        {input('username', 'Username', { autoComplete: 'username' })}
        {input('email', 'Email', { type: 'email', autoComplete: 'email' })}
        {input('password', 'Password', { type: 'password', autoComplete: 'new-password', minLength: 8 }, 'At least 8 characters, not too common.')}
        {input('password_confirm', 'Confirm password', { type: 'password', autoComplete: 'new-password' })}
        <button className="button primary" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  )
}
