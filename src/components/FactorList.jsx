const formatValue = (value) => {
  if (typeof value === 'number') return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return String(value).replaceAll('_', ' ')
}
const formatPoints = (value) => `${value > 0 ? '+' : '−'}${Math.abs(value * 100).toFixed(1)} pts`

export default function FactorList({ factors, baseline }) {
  const shown = factors.filter((factor) => Math.abs(factor.shap) >= 0.0005)
  if (shown.length === 0) return null
  const largest = Math.max(...shown.map((factor) => Math.abs(factor.shap)))

  return (
    <section className="factors" aria-label="Why the model gave this estimate">
      <h3>Why this estimate</h3>
      {typeof baseline === 'number' && (
        <p className="muted small-text">Starting point for every applicant: {(baseline * 100).toFixed(1)}%</p>
      )}
      <ul>
        {shown.map((factor) => {
          const up = factor.shap > 0
          return (
            <li key={factor.feature}>
              <div className="factor-text">
                <span>{factor.label} <span className="muted">{formatValue(factor.value)}</span></span>
                <strong className={up ? 'risk-up' : 'risk-down'}>{formatPoints(factor.shap)}</strong>
              </div>
              <div className="factor-track" aria-hidden="true">
                <span className={up ? 'up' : 'down'} style={{ width: `${(Math.abs(factor.shap) / largest) * 100}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
