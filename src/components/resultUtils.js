import { createElement, useEffect, useState } from 'react'

export const legendText = (value) => createElement('span', { style: { color: 'var(--text)' } }, value)
import { api, parseApiError } from '../api/client'

export function useResult(path) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  useEffect(() => {
    let active = true
    api.get(path)
      .then(({ data }) => { if (active) setState({ data, error: '', loading: false }) })
      .catch((err) => { if (active) setState({ data: null, error: parseApiError(err, 'Could not load results.').message, loading: false }) })
    return () => { active = false }
  }, [path])
  return state
}

export const pct = (value, digits = 1) => (typeof value === 'number' ? `${(value * 100).toFixed(digits)}%` : '–')
export const num = (value) => (typeof value === 'number' ? value.toLocaleString() : '–')

export const axisProps = {
  stroke: 'var(--chart-grid)',
  tick: { fill: 'var(--muted)', fontSize: 12 },
  tickLine: false,
}

export const tooltipProps = {
  contentStyle: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 13 },
  labelStyle: { color: 'var(--text)', fontWeight: 600 },
  itemStyle: { color: 'var(--text)' },
  cursor: { fill: 'var(--surface-2)' },
}
