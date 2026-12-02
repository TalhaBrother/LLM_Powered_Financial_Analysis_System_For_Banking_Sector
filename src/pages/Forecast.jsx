import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ResultPage from '../components/ResultPage'
import { axisProps, legendText, num, pct, tooltipProps } from '../components/resultUtils'

const points = (value) => `${(value * 100).toFixed(3)} pts`

function SmallTrend({ title, months, values, format }) {
  const rows = months.map((month, i) => ({ month, value: values[i] }))
  return (
    <section className="panel chart-panel">
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="month" interval="preserveStartEnd" minTickGap={40} {...axisProps} />
          <YAxis tickFormatter={format} width={56} {...axisProps} />
          <Tooltip formatter={(v) => format(v)} {...tooltipProps} cursor={{ stroke: 'var(--muted)' }} />
          <Line dataKey="value" name={title} stroke="var(--series-1)" strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}

function Correlogram({ title, lags, values, bound }) {
  const rows = lags.map((lag, i) => ({ lag, value: values[i] }))
  return (
    <section className="panel chart-panel">
      <h2>{title}</h2>
      <p className="muted small-text">Bars beyond the dashed lines (±{bound.toFixed(3)}) are statistically significant.</p>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="lag" {...axisProps} />
          <YAxis domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} width={40} {...axisProps} />
          <Tooltip formatter={(v) => v.toFixed(3)} labelFormatter={(lag) => `Lag ${lag} months`} {...tooltipProps} />
          <ReferenceLine y={0} stroke="var(--muted)" />
          <ReferenceLine y={bound} stroke="var(--muted)" strokeDasharray="4 4" />
          <ReferenceLine y={-bound} stroke="var(--muted)" strokeDasharray="4 4" />
          <Bar dataKey="value" name={title} fill="var(--series-1)" isAnimationActive={false} maxBarSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}

export default function Forecast() {
  return (
    <ResultPage
      title="Default trend and forecast"
      intro="How the monthly default rate changed over time, and whether ARIMA forecasts it better than simple methods (thesis RQ3, UC-04)."
      path="/analytics/forecast/"
    >
      {(data) => {
        const s = data.series
        const trendRows = s.months_list.map((month, i) => ({
          month, rate: s.default_rate[i], mean: s.rolling_mean_3[i], trend: s.trend[i],
          band: s.rolling_mean_3[i] == null ? null : [s.rolling_mean_3[i] - s.rolling_std_3[i], s.rolling_mean_3[i] + s.rolling_std_3[i]],
        }))
        const h = data.holdout
        const contextStart = s.months_list.length - h.months.length - 12
        const forecastRows = [
          ...s.months_list.slice(contextStart, -h.months.length).map((month, i) => ({ month, actual: s.default_rate[contextStart + i] })),
          ...h.months.map((month, i) => ({ month, actual: h.actual[i], arima: h.arima[i], naive: h.naive[i], moving: h.moving_average_3[i] })),
        ]
        const order = `ARIMA(${data.arima.order.join(', ')})`
        const allBeat = Object.values(data.arima_beats).every(Boolean)
        return (
          <>
            <section className={`panel answer ${allBeat ? 'answer-yes' : 'answer-no'}`}>
              <span className="muted small-text">RQ3 answer</span>
              <p>{data.answer}</p>
            </section>

            <div className="kpis">
              <div className="panel kpi"><span className="muted">Series</span><strong>{s.start} to {s.end}</strong><span className="small-text muted">{s.months} months, 36-month loans</span></div>
              <div className="panel kpi"><span className="muted">Model</span><strong>{order}</strong><span className="small-text muted">AIC {data.arima.aic.toFixed(2)}</span></div>
              <div className="panel kpi"><span className="muted">Stationary after</span><strong>{data.differences} difference{data.differences === 1 ? '' : 's'}</strong><span className="small-text muted">ADF test</span></div>
              <div className="panel kpi"><span className="muted">Residuals</span><strong>{data.arima.ljung_box.every((r) => r.residuals_look_random) ? 'Look random' : 'Show pattern'}</strong><span className="small-text muted">Ljung–Box test</span></div>
            </div>

            <section className="panel chart-panel">
              <h2>Monthly default rate</h2>
              <p className="muted small-text">Share of each month&apos;s 36-month loans that defaulted, with the 3-month rolling mean and its ±1 standard deviation band.</p>
              <ResponsiveContainer width="100%" height={320}>
                <ComposedChart data={trendRows} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="month" interval="preserveStartEnd" minTickGap={40} {...axisProps} />
                  <YAxis tickFormatter={(v) => pct(v, 0)} width={44} domain={['auto', 'auto']} {...axisProps} />
                  <Tooltip formatter={(v, name) => (Array.isArray(v) ? `${pct(v[0])} to ${pct(v[1])}` : [pct(v, 2), name])} {...tooltipProps} cursor={{ stroke: 'var(--muted)' }} />
                  <Legend formatter={legendText} wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
                  <Area dataKey="band" name="±1 SD band" fill="var(--series-2)" fillOpacity={0.12} stroke="none" isAnimationActive={false} />
                  <Line dataKey="rate" name="Monthly default rate" stroke="var(--series-1)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line dataKey="mean" name="3-month rolling mean" stroke="var(--series-2)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line dataKey="trend" name="Trend (decomposition)" stroke="var(--series-3)" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </section>

            <section className="panel chart-panel">
              <h2>Forecasts for the last {h.months.length} months</h2>
              <p className="muted small-text">Each month is forecast using only the months before it.</p>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={forecastRows} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="month" interval="preserveStartEnd" minTickGap={30} {...axisProps} />
                  <YAxis tickFormatter={(v) => pct(v, 1)} width={52} domain={['auto', 'auto']} {...axisProps} />
                  <Tooltip formatter={(v, name) => [pct(v, 2), name]} {...tooltipProps} cursor={{ stroke: 'var(--muted)' }} />
                  <Legend formatter={legendText} wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
                  <ReferenceLine x={h.months[0]} stroke="var(--muted)" strokeDasharray="4 4" />
                  <Line dataKey="actual" name="Actual" stroke="var(--text)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line dataKey="arima" name={order} stroke="var(--series-1)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                  <Line dataKey="naive" name="Naive (last value)" stroke="var(--series-2)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                  <Line dataKey="moving" name="3-month moving average" stroke="var(--series-3)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Method</th><th className="num">MAE</th><th className="num">RMSE</th></tr></thead>
                  <tbody>
                    {Object.entries(data.errors).map(([name, e]) => (
                      <tr key={name}><td>{name}</td><td className="num">{points(e.mae)}</td><td className="num">{points(e.rmse)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small-text">Errors are in percentage points of default rate. Lower is better.</p>
            </section>

            <section className="panel">
              <h2>Stationarity test (ADF)</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th className="num">Differences</th><th className="num">ADF statistic</th><th className="num">p-value</th><th>Stationary?</th></tr></thead>
                  <tbody>
                    {data.adf.map((t) => (
                      <tr key={t.differences}><td className="num">{t.differences}</td><td className="num">{t.adf_statistic.toFixed(3)}</td><td className="num">{t.p_value.toFixed(4)}</td><td>{t.stationary ? 'Yes' : 'No'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {data.correlation && (
              <div className="chart-grid">
                <Correlogram title={`ACF (after ${data.correlation.differences} differences)`} lags={data.correlation.lags} values={data.correlation.acf} bound={data.correlation.confidence_bound} />
                <Correlogram title={`PACF (after ${data.correlation.differences} differences)`} lags={data.correlation.lags} values={data.correlation.pacf} bound={data.correlation.confidence_bound} />
              </div>
            )}

            {s.residual && (
              <div className="chart-grid">
                <SmallTrend title="Seasonal pattern (decomposition)" months={s.months_list} values={s.seasonal} format={(v) => pct(v, 1)} />
                <SmallTrend title="Residual (decomposition)" months={s.months_list} values={s.residual} format={(v) => pct(v, 1)} />
              </div>
            )}

            {data.quarterly_fallback && (
              <section className="panel">
                <h2>Fallback: quarterly forecast</h2>
                <p className="muted small-text">
                  {data.quarterly_fallback.definition}, {data.quarterly_fallback.quarters[0]} to {data.quarterly_fallback.quarters.at(-1)}.
                  ARIMA({data.quarterly_fallback.order.join(', ')}), forecasting the last {data.quarterly_fallback.holdout_quarters.length} quarters.
                </p>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Method</th><th className="num">MAE</th><th className="num">RMSE</th></tr></thead>
                    <tbody>
                      {Object.entries(data.quarterly_fallback.errors).map(([name, e]) => (
                        <tr key={name}><td>{name}</td><td className="num">{points(e.mae)}</td><td className="num">{points(e.rmse)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="muted small-text">
                  ARIMA beats both quarterly baselines: <strong>{data.quarterly_fallback.arima_beats_both ? 'Yes' : 'No'}</strong>. {data.quarterly_fallback.note}
                </p>
              </section>
            )}

            <div className="chart-grid">
              <SmallTrend title="Resolved loans issued per month" months={data.eda.months} values={data.eda.loans} format={(v) => num(Math.round(v))} />
              <SmallTrend title="Average loan amount" months={data.eda.months} values={data.eda.avg_loan_amount} format={(v) => `$${Math.round(v).toLocaleString()}`} />
              <SmallTrend title="Average interest rate (descriptive only)" months={data.eda.months} values={data.eda.avg_interest_rate} format={(v) => `${v.toFixed(1)}%`} />
            </div>
          </>
        )
      }}
    </ResultPage>
  )
}
