export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="auth-page">
      <section className="auth-intro" aria-label="About this system">
        <p className="brand">Loan Risk Assessment</p>
        <h1>Clearer loan risk, with the decision still in your hands.</h1>
        <p>Enter an application and get an estimated default probability and risk tier to support your review.</p>
      </section>
      <section className="auth-card">
        <h2>{title}</h2>
        <p className="muted">{subtitle}</p>
        {children}
        <p className="auth-footer">{footer}</p>
      </section>
    </main>
  )
}
