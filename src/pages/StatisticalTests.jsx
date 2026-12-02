import ResultPage from '../components/ResultPage'
import { num } from '../components/resultUtils'

const pValue = (value) => (value === 0 ? '< 1e-300' : value < 0.001 ? value.toExponential(2) : value.toFixed(3))

export default function StatisticalTests() {
  return (
    <ResultPage
      title="Statistical feature tests"
      intro="Which application-time features really differ between defaulted and repaid loans, tested before any model was trained (thesis RQ1, UC-02)."
      path="/analytics/statistical-tests/"
    >
      {(data) => {
        const largest = Math.max(...data.results.map((r) => Math.abs(r.effect) / (r.effect_name === "Cohen's d" ? data.small_d : data.small_v)))
        return (
          <>
            <section className={`panel answer ${data.rq1_within_margin ? 'answer-yes' : 'answer-no'}`}>
              <span className="muted small-text">RQ1 answer</span>
              <p>{data.answer}</p>
            </section>

            <section className="panel">
              <h2>How features were tested</h2>
              <ul className="notes">
                <li>{num(data.training_rows)} training loans only; the test set was not used.</li>
                <li>Numbers: Welch&apos;s t-test, effect size Cohen&apos;s d. Two categories: z-test, effect size phi. More categories: chi-square, effect size Cramér&apos;s V.</li>
                <li>Bonferroni correction for {data.tests} tests. A feature is validated when the adjusted p-value is below 0.05 <strong>and</strong> the effect is at least small (|d| ≥ {data.small_d}, or phi or V ≥ {data.small_v}).</li>
                <li>With this many loans almost every difference is statistically significant, so the effect-size rule decides.</li>
              </ul>
            </section>

            <section className="panel">
              <h2>Results</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Feature</th><th>Test</th><th className="num">Adjusted p</th><th>Effect size</th><th className="num">Value</th><th>Validated</th></tr>
                  </thead>
                  <tbody>
                    {data.results.map((r) => {
                      const scaled = Math.abs(r.effect) / (r.effect_name === "Cohen's d" ? data.small_d : data.small_v)
                      return (
                        <tr key={r.feature}>
                          <td>{r.label}{!r.in_thesis_list && <span className="muted"> *</span>}</td>
                          <td>{r.test}</td>
                          <td className="num">{pValue(r.p_adjusted)}</td>
                          <td>
                            <div className="effect-cell">
                              <div className="factor-track" aria-hidden="true">
                                <span className={r.validated ? 'neutral' : 'muted-bar'} style={{ width: `${(scaled / largest) * 100}%` }} />
                              </div>
                              <span className="small-text">{r.effect_size}</span>
                            </div>
                          </td>
                          <td className="num">{r.effect_name} {r.effect.toFixed(3)}</td>
                          <td>{r.validated ? <span className="tier tier-low">Yes</span> : <span className="muted">{r.test === 'Not testable' ? 'Not testable' : 'No'}</span>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="muted small-text">* Not in the thesis candidate list; tested because the live model uses it. Application type could not be tested because the training loans are all individual applications.</p>
            </section>

            <section className="panel">
              <h2>Validated features vs all features</h2>
              <p className="muted small-text">Stratified 5-fold cross-validated ROC-AUC on training loans. RQ1 asks whether the gap stays within 0.01.</p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Model</th><th className="num">Validated ({data.validated_features.length})</th><th className="num">All ({data.candidate_features.length})</th><th className="num">Gap</th><th>Within 0.01?</th></tr></thead>
                  <tbody>
                    {Object.entries(data.comparison).map(([model, r]) => (
                      <tr key={model}>
                        <td>{model === 'LR' ? 'Logistic Regression' : 'XGBoost'}</td>
                        <td className="num">{r.validated.mean_auc.toFixed(4)} ± {r.validated.std_auc.toFixed(4)}</td>
                        <td className="num">{r.all.mean_auc.toFixed(4)} ± {r.all.std_auc.toFixed(4)}</td>
                        <td className="num">{r.auc_gap.toFixed(4)}</td>
                        <td>{r.within_margin ? <span className="tier tier-low">Yes</span> : <span className="tier tier-medium">No</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="chips">{data.validated_features.map((f) => <span className="chip" key={f}>{data.results.find((r) => r.feature === f)?.label ?? f}</span>)}</div>
            </section>
          </>
        )
      }}
    </ResultPage>
  )
}
