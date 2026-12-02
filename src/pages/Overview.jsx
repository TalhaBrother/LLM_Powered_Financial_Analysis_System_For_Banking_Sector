import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import RateBars from '../components/RateBars'
import ResultPage from '../components/ResultPage'
import { axisProps, legendText, num, pct, tooltipProps } from '../components/resultUtils'

const DISTRIBUTIONS = [
  ['fico_range_low', 'FICO score', (v) => v.toFixed(0)],
  ['dti', 'Debt-to-income (%)', (v) => v.toFixed(1)],
  ['annual_inc', 'Annual income', (v) => `${(v / 1000).toFixed(0)}k`],
]

function Distribution({ title, dist, format }) {
  const rows = dist.paid.map((paid, index) => ({
    bin: format(dist.edges[index]),
    paid,
    defaulted: dist.default[index],
  }))
  return (
    <section className="panel chart-panel">
      <h2>{title}</h2>
      <p className="muted small-text">Share of each group in each range. Bars further right for repaid loans means a higher value goes with repaying.</p>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 4, left: 0 }} barGap={2}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="bin" interval="preserveStartEnd" minTickGap={12} {...axisProps} />
          <YAxis tickFormatter={(v) => pct(v, 0)} width={44} {...axisProps} />
          <Tooltip formatter={(v) => pct(v)} {...tooltipProps} />
          <Legend formatter={legendText} wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
          <Bar dataKey="paid" name="Fully paid" isAnimationActive={false} fill="var(--series-1)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="defaulted" name="Defaulted" isAnimationActive={false} fill="var(--series-2)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}

export default function Overview() {
  return (
    <ResultPage title="Data overview" intro="The LendingClub loans the models learned from (thesis UC-01)." path="/analytics/overview/">
      {(data) => {
        const p = data.population
        return (
          <>
            <div className="kpis">
              <div className="panel kpi"><span className="muted">Resolved loans</span><strong>{num(p.loans)}</strong></div>
              <div className="panel kpi"><span className="muted">Default rate</span><strong>{pct(p.default_rate, 2)}</strong></div>
              <div className="panel kpi"><span className="muted">Defaulted / repaid</span><strong>{num(p.defaults)} / {num(p.paid)}</strong></div>
              <div className="panel kpi"><span className="muted">Issued</span><strong>{p.first_issue} to {p.last_issue}</strong></div>
            </div>

            <section className="panel">
              <h2>How the analysis population was built</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Stage</th><th className="num">Records</th><th>Rule</th></tr></thead>
                  <tbody>
                    {p.funnel.map((row) => (
                      <tr key={row.stage} className={row.removed ? 'muted' : ''}>
                        <td>{row.stage}</td><td className="num">{row.removed ? '−' : ''}{num(row.records)}</td><td>{row.rule}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="chart-grid">
              <RateBars title="Default rate by issue year" data={data.by_year} overall={p.default_rate} />
              <RateBars title="Default rate by loan term" data={data.by_term} overall={p.default_rate} />
              <RateBars title="Default rate by FICO score" data={data.by_fico_band} overall={p.default_rate} />
              <RateBars title="Default rate by debt-to-income" data={data.by_dti_band} overall={p.default_rate} />
              <RateBars title="Default rate by annual income" data={data.by_income_band} overall={p.default_rate} />
              <RateBars title="Default rate by income verification" data={data.by_verification} overall={p.default_rate} />
              <RateBars title="Default rate by home ownership" data={data.by_home_ownership} overall={p.default_rate} />
              <RateBars title="Default rate by employment length" data={data.by_employment} overall={p.default_rate} horizontal />
            </div>
            <RateBars title="Default rate by loan purpose" data={data.by_purpose} overall={p.default_rate} horizontal />

            <div className="chart-grid">
              {DISTRIBUTIONS.map(([key, title, format]) => (
                <Distribution key={key} title={title} dist={data.distributions[key]} format={format} />
              ))}
            </div>

            <section className="panel">
              <h2>Notes</h2>
              <ul className="notes">{data.notes.map((note) => <li key={note}>{note}</li>)}</ul>
            </section>
          </>
        )
      }}
    </ResultPage>
  )
}
