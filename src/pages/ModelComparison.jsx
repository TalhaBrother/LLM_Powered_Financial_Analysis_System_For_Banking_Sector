import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ResultPage from '../components/ResultPage'
import { axisProps, legendText, num, pct, tooltipProps } from '../components/resultUtils'

const COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)']

function Confusion({ name, cm }) {
  const repaid = cm.tn + cm.fp
  const defaulted = cm.fn + cm.tp
  const cell = (value, total, good) => (
    <td className={good ? 'cm-good' : 'cm-bad'}>
      <strong>{num(value)}</strong>
      <span className="small-text">{pct(value / total)}</span>
    </td>
  )
  return (
    <div className="confusion">
      <h3>{name}</h3>
      <table className="cm-table">
        <thead><tr><th /><th>Predicted repay</th><th>Predicted default</th></tr></thead>
        <tbody>
          <tr><th>Actually repaid</th>{cell(cm.tn, repaid, true)}{cell(cm.fp, repaid, false)}</tr>
          <tr><th>Actually defaulted</th>{cell(cm.fn, defaulted, false)}{cell(cm.tp, defaulted, true)}</tr>
        </tbody>
      </table>
    </div>
  )
}

export default function ModelComparison() {
  return (
    <ResultPage
      title="Model comparison"
      intro="Logistic Regression, Decision Tree, Random Forest, and XGBoost compared with class weighting and 5-fold cross-validated tuning (thesis RQ2, UC-03)."
      path="/analytics/model-comparison/"
    >
      {(data) => {
        const models = Object.entries(data.models)
        return (
          <>
            <section className="panel answer answer-yes">
              <span className="muted small-text">RQ2 answer</span>
              <p>Best balance of recall, F1, and ROC-AUC: <strong>{data.best_model}</strong>. Ensembles beat Logistic Regression on ROC-AUC: {data.ensembles_beat_lr}.</p>
              <p className="muted small-text">{data.note}</p>
            </section>

            {data.leakage_check && (
              <section className={`panel answer ${data.leakage_check.warning ? 'answer-no' : 'answer-yes'}`}>
                <span className="muted small-text">Leakage check</span>
                <p>
                  {data.leakage_check.warning
                    ? `Warning: the highest test ROC-AUC (${data.leakage_check.highest_auc.toFixed(4)}) is above ${data.leakage_check.threshold.toFixed(2)}. Investigate for data leakage before using these results.`
                    : `Passed: the highest test ROC-AUC is ${data.leakage_check.highest_auc.toFixed(4)}, well below the ${data.leakage_check.threshold.toFixed(2)} warning level.`}
                </p>
                <p className="muted small-text">{data.leakage_check.rule}</p>
              </section>
            )}

            <section className="panel">
              <h2>Test-set results (threshold 0.5)</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Model</th><th className="num">ROC-AUC</th><th className="num">Recall</th><th className="num">Precision</th><th className="num">F1</th><th className="num">Accuracy</th><th className="num">CV ROC-AUC</th></tr>
                  </thead>
                  <tbody>
                    {models.map(([name, r], index) => (
                      <tr key={name} className={name === data.best_model ? 'row-highlight' : ''}>
                        <td><span className="swatch" style={{ background: COLORS[index] }} />{name}</td>
                        <td className="num">{r.test.roc_auc.toFixed(4)}</td>
                        <td className="num">{pct(r.test.recall)}</td>
                        <td className="num">{pct(r.test.precision)}</td>
                        <td className="num">{r.test.f1.toFixed(4)}</td>
                        <td className="num">{pct(r.test.accuracy)}</td>
                        <td className="num">{r.cv_auc.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small-text">Features used: {data.features.join(', ')}. Tuned on {num(data.tuning_sample)} training loans with {data.cv_folds}-fold cross-validation, then refit on all training loans.</p>
            </section>

            <section className="panel chart-panel">
              <h2>ROC curves on the test set</h2>
              <p className="muted small-text">Higher and further left is better. The dashed diagonal is random guessing.</p>
              <ResponsiveContainer width="100%" height={380}>
                <LineChart margin={{ top: 8, right: 16, bottom: 20, left: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" />
                  <XAxis type="number" dataKey="fpr" domain={[0, 1]} tickFormatter={(v) => pct(v, 0)} label={{ value: 'Good loans wrongly flagged', position: 'insideBottom', offset: -12, fill: 'var(--muted)', fontSize: 12 }} {...axisProps} />
                  <YAxis type="number" domain={[0, 1]} tickFormatter={(v) => pct(v, 0)} width={48} label={{ value: 'Defaults caught', angle: -90, position: 'insideLeft', fill: 'var(--muted)', fontSize: 12 }} {...axisProps} />
                  <Tooltip formatter={(v) => pct(v)} labelFormatter={(v) => `Wrongly flagged ${pct(v)}`} {...tooltipProps} cursor={{ stroke: 'var(--muted)' }} />
                  <Legend formatter={legendText} verticalAlign="top" wrapperStyle={{ fontSize: 12, color: 'var(--text)' }} />
                  <Line data={[{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }]} dataKey="tpr" stroke="var(--muted)" strokeDasharray="4 4" dot={false} legendType="none" name="Random guess" isAnimationActive={false} />
                  {models.map(([name, r], index) => (
                    <Line key={name} data={r.roc_points.fpr.map((fpr, i) => ({ fpr, tpr: r.roc_points.tpr[i] }))} dataKey="tpr" name={`${name} (AUC ${r.test.roc_auc.toFixed(3)})`} stroke={COLORS[index]} strokeWidth={2} dot={false} isAnimationActive={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </section>

            <section className="panel">
              <h2>Confusion matrices on the test set</h2>
              <div className="confusion-grid">
                {models.map(([name, r]) => <Confusion key={name} name={name} cm={r.test.confusion_matrix} />)}
              </div>
            </section>

            {data.recent_year && (
              <section className="panel">
                <h2>Secondary test: most recent year ({data.recent_year.year})</h2>
                <p className="muted small-text">{data.recent_year.definition} {num(data.recent_year.rows)} loans.</p>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Model</th><th className="num">ROC-AUC</th><th className="num">Recall</th><th className="num">Precision</th><th className="num">F1</th></tr></thead>
                    <tbody>
                      {models.map(([name, r], index) => (
                        <tr key={name}>
                          <td><span className="swatch" style={{ background: COLORS[index] }} />{name}</td>
                          <td className="num">{r.recent_year.roc_auc.toFixed(4)}</td>
                          <td className="num">{pct(r.recent_year.recall)}</td>
                          <td className="num">{pct(r.recent_year.precision)}</td>
                          <td className="num">{r.recent_year.f1.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {data.selected_model_shap && (
              <section className="panel stack">
                <div>
                  <h2>What {data.best_model} relies on (SHAP)</h2>
                  <p className="muted small-text">{data.selected_model_shap_scope}. This shows how the model uses each input, not what causes default.</p>
                </div>
                <ul className="importance">
                  {data.selected_model_shap.map((item) => (
                    <li key={item.feature}>
                      <span>{item.label}</span>
                      <div className="factor-track" aria-hidden="true"><span className="neutral" style={{ width: `${(item.share / data.selected_model_shap[0].share) * 100}%` }} /></div>
                      <strong>{pct(item.share)}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="panel">
              <h2>Best settings from tuning</h2>
              <ul className="notes">
                {models.map(([name, r]) => (
                  <li key={name}><strong>{name}:</strong> {Object.entries(r.best_params).map(([k, v]) => `${k.split('__')[1]} = ${v}`).join(', ')}</li>
                ))}
              </ul>
            </section>
          </>
        )
      }}
    </ResultPage>
  )
}
