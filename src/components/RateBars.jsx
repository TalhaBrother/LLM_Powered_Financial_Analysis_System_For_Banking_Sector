import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, num, pct, tooltipProps } from './resultUtils'

function RateTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <span>Default rate {pct(item.default_rate)}</span>
      <span className="muted">{num(item.loans)} loans</span>
    </div>
  )
}

export default function RateBars({ title, data, overall, horizontal = false, height = 240 }) {
  const rows = data.map((item) => ({ ...item, group: item.group.replaceAll('_', ' ') }))
  const largest = Math.max(...rows.map((item) => item.default_rate), overall ?? 0)
  const step = largest > 0.2 ? 0.1 : 0.05
  const niceMax = Math.ceil(largest / step) * step
  const ticks = Array.from({ length: Math.round(niceMax / step) + 1 }, (_, i) => Number((i * step).toFixed(2)))
  return (
    <section className="panel chart-panel">
      <h2>{title}</h2>
      {typeof overall === 'number' && <p className="muted small-text">Dashed line: overall default rate, {pct(overall)}</p>}
      <ResponsiveContainer width="100%" height={horizontal ? Math.max(height, rows.length * 28 + 40) : height}>
        <BarChart data={rows} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 4, left: horizontal ? 40 : 0 }} barCategoryGap={horizontal ? 6 : '20%'}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tickFormatter={(v) => pct(v, 0)} domain={[0, niceMax]} ticks={ticks} {...axisProps} />
              <YAxis type="category" dataKey="group" width={120} {...axisProps} />
            </>
          ) : (
            <>
              <XAxis dataKey="group" {...axisProps} />
              <YAxis tickFormatter={(v) => pct(v, 0)} width={44} domain={[0, niceMax]} ticks={ticks} {...axisProps} />
            </>
          )}
          <Tooltip content={<RateTooltip />} cursor={tooltipProps.cursor} />
          {typeof overall === 'number' && (
            <ReferenceLine {...(horizontal ? { x: overall } : { y: overall })} stroke="var(--muted)" strokeDasharray="4 4" />
          )}
          <Bar dataKey="default_rate" fill="var(--series-1)" isAnimationActive={false} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={horizontal ? 18 : 42} />
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}
