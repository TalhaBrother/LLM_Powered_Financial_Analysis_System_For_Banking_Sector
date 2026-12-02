import { useResult } from './resultUtils'

export default function ResultPage({ title, intro, path, children }) {
  const { data, error, loading } = useResult(path)
  return (
    <main className="workspace">
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p className="muted">{intro}</p>
        </div>
      </div>
      {loading && <p className="muted" role="status">Loading…</p>}
      {error && <div className="alert" role="alert">{error}</div>}
      {data && <div className="stack">{children(data)}</div>}
    </main>
  )
}
