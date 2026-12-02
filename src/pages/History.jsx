import { useEffect, useState } from 'react'
import { api, parseApiError } from '../api/client'
import Field from '../components/Field'

const today = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const percent = (value) => `${(value * 100).toFixed(2)}%`
const OUTCOME_LABEL = { FULLY_PAID: 'Fully paid', DEFAULTED: 'Charged off / default' }

function OutcomeForm({ prediction, onSaved, onCancel }) {
  const [form, setForm] = useState({ loan_reference: '', outcome: '', resolved_on: today() })
  const [confirmed, setConfirmed] = useState(false)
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
    setMessage('')
    setSaving(true)
    try {
      const { data } = await api.post(`/predictions/${prediction.id}/outcome/`, form)
      onSaved(prediction.id, data)
    } catch (err) {
      const parsed = parseApiError(err, 'Could not save the outcome.')
      setErrors(parsed.fields)
      setMessage(parsed.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="outcome-form" onSubmit={submit}>
      {message && <div className="alert" role="alert">{message}</div>}
      <div className="three-col">
        <Field id={`ref-${prediction.id}`} label="Real loan ID" error={errors.loan_reference}>
          {(props) => <input {...props} name="loan_reference" value={form.loan_reference} onChange={update} maxLength={100} required />}
        </Field>
        <Field id={`outcome-${prediction.id}`} label="Actual outcome" error={errors.outcome}>
          {(props) => (
            <select {...props} name="outcome" value={form.outcome} onChange={update} required>
              <option value="" disabled>Select</option>
              <option value="FULLY_PAID">Fully paid</option>
              <option value="DEFAULTED">Charged off / default</option>
            </select>
          )}
        </Field>
        <Field id={`date-${prediction.id}`} label="Outcome date" error={errors.resolved_on}>
          {(props) => <input {...props} name="resolved_on" type="date" max={today()} value={form.resolved_on} onChange={update} required />}
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} required />
        <span>This was a real funded loan and this repayment outcome is final.</span>
      </label>
      <div className="form-actions">
        <button className="button primary small" disabled={saving}>{saving ? 'Saving…' : 'Save outcome'}</button>
        <button className="button ghost small" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function History() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/predictions/')
      .then(({ data }) => { if (active) setItems(data.results) })
      .catch((err) => { if (active) setError(parseApiError(err, 'Could not load history.').message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function saved(id, outcome) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, outcome } : item)))
    setOpenId(null)
  }

  return (
    <main className="workspace">
      <div className="page-heading">
        <div>
          <h1>Prediction history</h1>
          <p className="muted">When a real loan is finally repaid or defaults, record it here so future models can learn from it.</p>
        </div>
      </div>
      {error && <div className="alert" role="alert">{error}</div>}
      {loading && <p className="muted" role="status">Loading history…</p>}
      {!loading && !error && items.length === 0 && <div className="panel"><p className="muted">No predictions yet.</p></div>}
      <div className="history-list">
        {items.map((item) => (
          <article className="panel history-item" key={item.id}>
            <div className="history-row">
              <div>
                <strong>{percent(item.default_probability)}</strong>{' '}
                <span className={`tier tier-${item.risk_tier.toLowerCase()}`}>{item.risk_tier}</span>
                {item.review_status === 'MANUAL_REVIEW' && <> <span className="tier tier-review">Manual review</span></>}
                <p className="muted small-text">
                  {new Date(item.created_at).toLocaleString()} · {item.model_version} · {item.created_by}
                </p>
                <p className="small-text">
                  {item.applicant_features.term} · {item.applicant_features.purpose?.replaceAll('_', ' ')} · Income {Number(item.applicant_features.annual_inc).toLocaleString()} · DTI {item.applicant_features.dti}%
                  {item.applicant_features.fico_range_low ? ` · FICO ${item.applicant_features.fico_range_low}` : ''}
                </p>
              </div>
              {item.outcome ? (
                <div className="outcome-saved">
                  <strong>{OUTCOME_LABEL[item.outcome.outcome]}</strong>
                  <span className="muted small-text">{item.outcome.loan_reference} · {item.outcome.resolved_on}</span>
                </div>
              ) : openId !== item.id && item.applicant_features.fico_range_low !== undefined ? (
                <button className="button ghost small" type="button" onClick={() => setOpenId(item.id)}>Record outcome</button>
              ) : item.applicant_features.fico_range_low === undefined ? (
                <span className="muted small-text">Older model, cannot be used for learning</span>
              ) : null}
            </div>
            {openId === item.id && <OutcomeForm prediction={item} onSaved={saved} onCancel={() => setOpenId(null)} />}
          </article>
        ))}
      </div>
    </main>
  )
}
