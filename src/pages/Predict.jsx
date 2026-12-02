import { useRef, useState } from 'react'
import { api, parseApiError } from '../api/client'
import FactorList from '../components/FactorList'
import Field from '../components/Field'

const EMPLOYMENT = ['< 1 year', '1 year', '2 years', '3 years', '4 years', '5 years', '6 years', '7 years', '8 years', '9 years', '10+ years', 'Unknown']
const HOME = [['RENT', 'Rent'], ['MORTGAGE', 'Mortgage'], ['OWN', 'Own'], ['OTHER_RARE', 'Other']]
const PURPOSES = [
  ['debt_consolidation', 'Debt consolidation'], ['credit_card', 'Credit card'], ['home_improvement', 'Home improvement'],
  ['major_purchase', 'Major purchase'], ['small_business', 'Small business'], ['car', 'Car'], ['medical', 'Medical'],
  ['moving', 'Moving'], ['vacation', 'Vacation'], ['house', 'House'], ['wedding', 'Wedding'],
  ['renewable_energy', 'Renewable energy'], ['educational', 'Educational'], ['other', 'Other'],
]
const NUMBER_FIELDS = ['annual_inc', 'dti', 'fico_range_low', 'inq_last_6mths', 'revol_util', 'revol_bal', 'delinq_2yrs', 'open_acc', 'pub_rec', 'total_acc']
const BUREAU_FIELDS = [
  ['fico_range_low', 'FICO score (lower bound)', 'From the credit report, 300 to 850.', { min: 300, max: 850, step: 1 }, '700'],
  ['inq_last_6mths', 'Credit inquiries, last 6 months', 'Number of inquiries.', { min: 0, step: 1 }, '1'],
  ['revol_util', 'Revolving utilization (%)', 'Revolving balance ÷ credit limit × 100.', { min: 0, step: 'any' }, '45'],
  ['revol_bal', 'Revolving balance', 'Total revolving balance.', { min: 0, step: 'any' }, '9000'],
  ['delinq_2yrs', 'Delinquencies, last 2 years', '30+ days past due.', { min: 0, step: 1 }, '0'],
  ['pub_rec', 'Derogatory public records', 'Number of records.', { min: 0, step: 1 }, '0'],
  ['open_acc', 'Open credit lines', 'Currently open.', { min: 0, step: 1 }, '10'],
  ['total_acc', 'Total credit lines', 'Open and closed.', { min: 0, step: 1 }, '24'],
]
const EMPTY = {
  term: '36 months', emp_length: '', home_ownership: '', annual_inc: '', purpose: '', dti: '', application_type: 'Individual',
  fico_range_low: '', inq_last_6mths: '', revol_util: '', revol_bal: '', delinq_2yrs: '', open_acc: '', pub_rec: '', total_acc: '',
}
const LOWER_RISK = {
  term: '36 months', emp_length: '10+ years', home_ownership: 'MORTGAGE', annual_inc: '120000', purpose: 'car', dti: '8', application_type: 'Individual',
  fico_range_low: '780', inq_last_6mths: '0', revol_util: '15', revol_bal: '5000', delinq_2yrs: '0', open_acc: '10', pub_rec: '0', total_acc: '28',
}
const HIGHER_RISK = {
  term: '60 months', emp_length: 'Unknown', home_ownership: 'RENT', annual_inc: '35000', purpose: 'small_business', dti: '32', application_type: 'Individual',
  fico_range_low: '660', inq_last_6mths: '4', revol_util: '92', revol_bal: '25000', delinq_2yrs: '2', open_acc: '14', pub_rec: '1', total_acc: '22',
}
const TIER_TEXT = {
  LOW: 'Below the model’s lower risk band.',
  MEDIUM: 'Below the review threshold, but close enough to consider carefully.',
  HIGH: 'At or above the review threshold. Review this application closely.',
}
const METER_MAX = 0.5
const percent = (value) => `${(value * 100).toFixed(2)}%`
const meterPosition = (value) => `${Math.min(value / METER_MAX, 1) * 100}%`

export default function Predict() {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const resultRef = useRef(null)
  const manualReview = result?.review_status === 'MANUAL_REVIEW'
  const highWarnings = result?.warnings?.filter((warning) => warning.severity === 'high') ?? []
  const otherWarnings = result?.warnings?.filter((warning) => warning.severity !== 'high') ?? []

  function update(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setResult(null)
  }

  function fill(values) {
    setForm(values)
    setErrors({})
    setMessage('')
    setResult(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setErrors({})
    setResult(null)
    setSubmitting(true)
    try {
      const payload = { ...form }
      NUMBER_FIELDS.forEach((name) => { payload[name] = Number(form[name]) })
      const { data } = await api.post('/predictions/', payload)
      setResult(data)
      requestAnimationFrame(() => resultRef.current?.focus())
    } catch (err) {
      const parsed = parseApiError(err, 'Could not get a prediction.')
      setErrors(parsed.fields)
      setMessage(parsed.message)
    } finally {
      setSubmitting(false)
    }
  }

  const select = (name, label, options, placeholder) => (
    <Field id={name} label={label} error={errors[name]}>
      {(props) => (
        <select {...props} name={name} value={form[name]} onChange={update} required>
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {options.map((option) => {
            const [value, text] = Array.isArray(option) ? option : [option, option]
            return <option key={value} value={value}>{text}</option>
          })}
        </select>
      )}
    </Field>
  )

  return (
    <main className="workspace">
      <div className="page-heading">
        <div>
          <h1>New risk assessment</h1>
          <p className="muted">Enter the application and credit-report details to estimate the probability of default.</p>
        </div>
        <div className="samples" aria-label="Fill with a sample application">
          <span className="muted">Try a sample:</span>
          <button className="button ghost small" type="button" onClick={() => fill(LOWER_RISK)}>Lower risk</button>
          <button className="button ghost small" type="button" onClick={() => fill(HIGHER_RISK)}>Higher risk</button>
        </div>
      </div>

      <div className="predict-grid">
        <form className="panel stack" onSubmit={handleSubmit}>
          {message && <div className="alert" role="alert">{message}</div>}
          <h2>Application details</h2>
          <div className="two-col">
            {select('term', 'Loan term', ['36 months', '60 months'])}
            {select('application_type', 'Application type', [['Individual', 'Individual'], ['Joint App', 'Joint']])}
            <Field id="annual_inc" label="Annual income" hint="Combined income for joint applications." error={errors.annual_inc}>
              {(props) => <input {...props} name="annual_inc" type="number" inputMode="decimal" min="0.01" step="any" value={form.annual_inc} onChange={update} placeholder="60000" required />}
            </Field>
            <Field id="dti" label="Debt-to-income (%)" hint="Monthly debt ÷ monthly income × 100." error={errors.dti}>
              {(props) => <input {...props} name="dti" type="number" inputMode="decimal" min="0" step="any" value={form.dti} onChange={update} placeholder="18" required />}
            </Field>
            {select('emp_length', 'Employment length', EMPLOYMENT, 'Select')}
            {select('home_ownership', 'Home ownership', HOME, 'Select')}
          </div>
          {select('purpose', 'Loan purpose', PURPOSES, 'Select')}

          <h2 className="section-title">Credit report</h2>
          <div className="two-col">
            {BUREAU_FIELDS.map(([name, label, hint, limits, placeholder]) => (
              <Field key={name} id={name} label={label} hint={hint} error={errors[name]}>
                {(props) => <input {...props} {...limits} name={name} type="number" inputMode="decimal" value={form[name]} onChange={update} placeholder={placeholder} required />}
              </Field>
            ))}
          </div>
          <button className="button primary" disabled={submitting}>
            {submitting ? 'Assessing…' : 'Assess risk'}
          </button>
        </form>

        <section className="panel result" aria-live="polite" aria-label="Prediction result" tabIndex={-1} ref={resultRef}>
          {!result ? (
            <div className="empty-result">
              <h2>Result</h2>
              <p className="muted">{submitting ? 'Running the model…' : 'Complete the form to see the estimated risk.'}</p>
            </div>
          ) : (
            <>
              <div className="result-head">
                <h2>Result</h2>
                {manualReview
                  ? <span className="tier tier-review">Manual review</span>
                  : <span className={`tier tier-${result.risk_tier.toLowerCase()}`}>{result.risk_tier} risk</span>}
              </div>
              {manualReview && (
                <div className="review-banner" role="alert">
                  <strong>Refer to manual review</strong>
                  <p>This applicant is outside what the model learned from, so the estimate below is not reliable enough to use on its own.</p>
                  <ul>{highWarnings.map((warning) => <li key={warning.code + (warning.feature || '')}>{warning.message}</li>)}</ul>
                </div>
              )}
              <p className={`probability${manualReview ? ' unreliable' : ''}`}>{percent(result.probability_of_default)}</p>
              <p className="muted">{manualReview ? 'Model estimate, for reference only' : 'Estimated probability of default'}</p>
              <div className="meter" role="img" aria-label={`Probability ${percent(result.probability_of_default)}, review threshold ${percent(result.threshold_used)}`}>
                <span className="band low" style={{ width: meterPosition(result.threshold_used * 0.5) }} />
                <span className="band medium" style={{ width: `calc(${meterPosition(result.threshold_used)} - ${meterPosition(result.threshold_used * 0.5)})` }} />
                <span className="band high" />
                <i style={{ left: meterPosition(result.probability_of_default) }} />
              </div>
              <div className="meter-scale"><span>0%</span><span>50%+</span></div>
              {!manualReview && <p className="tier-note">{TIER_TEXT[result.risk_tier]}</p>}
              <dl className="facts">
                <div><dt>Model flag</dt><dd>{result.predicted_label === 'LIKELY_DEFAULT' ? 'Likely default' : 'Likely repay'}</dd></div>
                <div><dt>Review threshold ({form.term})</dt><dd>{percent(result.threshold_used)}</dd></div>
                <div><dt>Model version</dt><dd>{result.model_version}</dd></div>
              </dl>
              {result.explanation_text && <p className="explanation">{result.explanation_text}</p>}
              <FactorList factors={result.top_factors ?? []} baseline={result.baseline_probability} />
              {otherWarnings.length > 0 && (
                <div className="caution">
                  <strong>Things to check</strong>
                  <ul>{otherWarnings.map((warning) => <li key={warning.code + (warning.feature || '')}>{warning.message}</li>)}</ul>
                </div>
              )}
              <p className="disclaimer">{result.disclaimer}</p>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
