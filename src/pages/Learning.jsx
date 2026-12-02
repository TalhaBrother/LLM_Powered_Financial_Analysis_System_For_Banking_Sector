import { useCallback, useEffect, useState } from 'react'
import { api, parseApiError } from '../api/client'

const CHECK_LABELS = {
  validation_auc_not_worse: 'Historical ranking did not get worse',
  validation_brier_not_worse: 'Probability quality did not get worse',
  recent_auc_improved: 'Better on the newest confirmed loans',
}
const auc = (value) => (typeof value === 'number' ? value.toFixed(4) : 'N/A')
const progress = (value, target) => `${Math.min((value / target) * 100, 100)}%`

export default function Learning() {
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const liveImportance = status?.versions?.find((version) => version.is_active)?.global_importance ?? []

  const load = useCallback(async () => {
    const { data } = await api.get('/registry/learning/')
    setStatus(data)
  }, [])

  useEffect(() => {
    let active = true
    api.get('/registry/learning/')
      .then(({ data }) => { if (active) setStatus(data) })
      .catch((err) => { if (active) setError(parseApiError(err, 'Could not load model learning.').message) })
    return () => { active = false }
  }, [])

  async function retrain() {
    setBusy('retrain')
    setError('')
    setNotice('')
    try {
      const { data } = await api.post('/registry/retrain/', null, { timeout: 300000 })
      setNotice(data.gate?.passed
        ? `${data.label} passed the safety checks. It is not live until you activate it.`
        : `${data.label} did not pass the safety checks, so the current model stays live.`)
      await load()
    } catch (err) {
      setError(parseApiError(err, 'Retraining failed.').message)
    } finally {
      setBusy('')
    }
  }

  async function activate(version) {
    if (!window.confirm(`Make ${version.label} the live model for all new predictions?`)) return
    setBusy(version.id)
    setError('')
    setNotice('')
    try {
      const { data } = await api.post(`/registry/models/${version.id}/activate/`)
      setNotice(`${data.label} is now the live model.`)
      await load()
    } catch (err) {
      setError(parseApiError(err, 'Could not activate this model.').message)
    } finally {
      setBusy('')
    }
  }

  return (
    <main className="workspace">
      <div className="page-heading">
        <div>
          <h1>Model learning</h1>
          <p className="muted">Models learn only from confirmed real outcomes, never from their own predictions.</p>
        </div>
      </div>
      {error && <div className="alert page-alert" role="alert">{error}</div>}
      {notice && <div className="notice page-alert" role="status">{notice}</div>}
      {!status && !error && <p className="muted" role="status">Loading…</p>}
      {status && (
        <div className="stack">
          <section className="panel stack">
            <h2>Confirmed outcomes</h2>
            <div className="two-col">
              <div>
                <div className="progress-label"><span>Loans with outcomes</span><strong>{status.confirmed_outcomes} / {status.required_outcomes}</strong></div>
                <div className="progress"><span style={{ width: progress(status.confirmed_outcomes, status.required_outcomes) }} /></div>
              </div>
              <div>
                <div className="progress-label"><span>Confirmed defaults</span><strong>{status.confirmed_defaults} / {status.required_defaults}</strong></div>
                <div className="progress"><span style={{ width: progress(status.confirmed_defaults, status.required_defaults) }} /></div>
              </div>
            </div>
            <div className="form-actions">
              <button className="button primary" type="button" onClick={retrain} disabled={!status.ready || Boolean(busy)}>
                {busy === 'retrain' ? 'Retraining…' : 'Retrain model'}
              </button>
              {!status.ready && <span className="muted small-text">Retraining unlocks when both targets are reached.</span>}
            </div>
          </section>

          {liveImportance.length > 0 && (
            <section className="panel stack" aria-label="What the live model relies on">
              <div>
                <h2>What the live model relies on</h2>
                <p className="muted small-text">Average SHAP influence on 5,000 validation loans. This shows how the model uses each input, not what causes default.</p>
              </div>
              <ul className="importance">
                {liveImportance.map((item) => (
                  <li key={item.feature}>
                    <span>{item.label}{item.proxy_review && <span className="proxy-flag" title={item.proxy_note}>Proxy review</span>}</span>
                    <div className="factor-track" aria-hidden="true"><span className="neutral" style={{ width: `${(item.share / liveImportance[0].share) * 100}%` }} /></div>
                    <strong>{(item.share * 100).toFixed(1)}%</strong>
                  </li>
                ))}
              </ul>
              {liveImportance.some((item) => item.proxy_review) && (
                <p className="muted small-text">Proxy review: these inputs may indirectly reflect wealth, age, or missing information, so their influence should be reviewed for fairness.</p>
              )}
            </section>
          )}

          <section className="stack" aria-label="Model versions">
            <h2>Model versions</h2>
            {status.versions.map((version) => (
              <article className="panel version" key={version.id}>
                <div className="history-row">
                  <div>
                    <strong>{version.label}</strong>{' '}
                    {version.is_active && <span className="tier tier-low">Live</span>}
                    <p className="muted small-text">
                      {version.final_test_auc ? `Final test ROC-AUC ${auc(version.final_test_auc)}` : version.gate ? 'Retrained challenger' : 'Earlier baseline'}
                      {version.term_thresholds?.['36 months'] ? ` · Thresholds: 36m ${version.term_thresholds['36 months']}, 60m ${version.term_thresholds['60 months']}` : ''}
                    </p>
                  </div>
                  {version.can_activate && (
                    <button className="button ghost small" type="button" onClick={() => activate(version)} disabled={Boolean(busy)}>
                      {busy === version.id ? 'Activating…' : 'Activate'}
                    </button>
                  )}
                </div>
                {version.gate && (
                  <ul className="checks">
                    {Object.entries(version.gate.checks).map(([name, passed]) => (
                      <li key={name} className={passed ? 'pass' : 'fail'}>{passed ? 'Passed' : 'Failed'}: {CHECK_LABELS[name] || name}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </section>
        </div>
      )}
    </main>
  )
}
