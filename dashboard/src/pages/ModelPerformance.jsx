// src/pages/ModelPerformance.jsx
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import { LoadingState, ErrorState } from '../components/LoadingState'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, BarChart, Bar,
} from 'recharts'

const CLASS_COLORS = {
  Beneficial: 'var(--status-good)',
  Negative: 'var(--status-bad)',
  Neutral: 'var(--status-warn)',
}

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="card" style={{ padding: '10px 14px', background: 'var(--card)' }}>
      <div style={{ color: 'var(--muted-foreground)', fontSize: '0.74rem', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontSize: '0.82rem', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(4) : p.value}
        </div>
      ))}
    </div>
  )
}

function MetricBar({ label, value, color }) {
  const pct = (value * 100).toFixed(2)
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>{label}</span>
        <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color }}>{pct}%</span>
      </div>
      <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 4, height: 6 }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 3, background: color }} />
      </div>
    </div>
  )
}

function ConfusionMatrix({ matrix, classes }) {
  const max = Math.max(...matrix.flat())
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'separate', borderSpacing: 6, margin: '0 auto' }}>
        <thead>
          <tr>
            <th style={{ color: 'var(--muted-foreground)', fontSize: '0.72rem', fontWeight: 500, paddingBottom: 8, textAlign: 'right', paddingRight: 10 }}>
              True / predicted
            </th>
            {classes.map(c => (
              <th key={c} style={{
                color: CLASS_COLORS[c] || 'var(--foreground)',
                fontSize: '0.78rem',
                fontWeight: 600,
                padding: '0 8px 8px',
                textAlign: 'center',
              }}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <td style={{
                color: CLASS_COLORS[classes[i]] || 'var(--foreground)',
                fontSize: '0.78rem',
                fontWeight: 600,
                paddingRight: 12,
                textAlign: 'right',
              }}>
                {classes[i]}
              </td>
              {row.map((val, j) => {
                const intensity = max > 0 ? val / max : 0
                const isCorrect = i === j
                const tintColor = isCorrect ? 'var(--status-good)' : 'var(--status-bad)'
                return (
                  <td key={j} style={{
                    background: val > 0
                      ? `color-mix(in srgb, ${tintColor} ${Math.round(8 + intensity * 24)}%, transparent)`
                      : 'var(--surface-subtle)',
                    border: `1px solid ${val > 0
                      ? `color-mix(in srgb, ${tintColor} 38%, transparent)`
                      : 'var(--border)'}`,
                    borderRadius: 8,
                    minWidth: 78,
                    height: 62,
                    textAlign: 'center',
                    verticalAlign: 'middle',
                    fontWeight: 600,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.15rem',
                    color: val > 0 ? tintColor : 'var(--muted-foreground)',
                  }}>
                    {val}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ModelPerformance() {
  const { data, loading, error, refetch } = useFetch(api.modelPerformance)

  if (loading) return <LoadingState rows={4} />
  if (error)   return <ErrorState message={error} onRetry={refetch} />

  const { classes, per_class_report, confusion_matrix, roc_curves, train_metrics, test_metrics } = data

  // Interpolate each class's ROC curve onto a shared numeric FPR grid
  const interpolateTpr = (fprArr, tprArr, targetFpr) => {
    if (!fprArr?.length || !tprArr?.length) return 0
    if (targetFpr <= fprArr[0]) return tprArr[0]
    for (let i = 1; i < fprArr.length; i++) {
      if (fprArr[i] >= targetFpr) {
        const x0 = fprArr[i - 1], x1 = fprArr[i]
        const y0 = tprArr[i - 1], y1 = tprArr[i]
        if (x1 === x0) return y1
        return y0 + ((targetFpr - x0) / (x1 - x0)) * (y1 - y0)
      }
    }
    return tprArr[tprArr.length - 1]
  }

  const rocChartData = (() => {
    const steps = 50
    const points = []
    for (let i = 0; i <= steps; i++) {
      const fpr = Number((i / steps).toFixed(2))
      const pt = { fpr }
      classes.forEach(cls => {
        const curve = roc_curves[cls]
        pt[cls] = Number(interpolateTpr(curve?.fpr, curve?.tpr, fpr).toFixed(4))
      })
      points.push(pt)
    }
    return points
  })()

  const compData = ['accuracy', 'f1', 'precision', 'recall'].map(m => ({
    metric: m.charAt(0).toUpperCase() + m.slice(1),
    Train: train_metrics[m],
    Test:  test_metrics[m],
  }))

  const perClassData = classes.map(cls => {
    const r = per_class_report[cls] || {}
    return { cls, precision: r.precision || 0, recall: r['recall'] || 0, f1: r['f1-score'] || 0 }
  })

  return (
    <div>
      <header style={{ marginBottom: 28 }}>
        <h1 style={{
          fontSize: 'clamp(1.65rem, 3vw, 2.2rem)',
          fontWeight: 600,
          letterSpacing: '-0.025em',
          margin: 0,
          color: 'var(--foreground)',
        }}>
          Model performance
        </h1>
        <p style={{ color: 'var(--muted-foreground)', margin: '8px 0 0', fontSize: '0.95rem' }}>
          Evaluation metrics, confusion matrix and{' '}
          <span className="highlight">one-vs-rest ROC curves</span>{' '}
          on the held-out test split.
        </p>
      </header>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Train vs test metrics
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={compData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
              <XAxis dataKey="metric" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0.9, 1]} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
              <Tooltip content={<TT />} />
              <Legend wrapperStyle={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }} />
              <Bar dataKey="Train" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Test"  fill="var(--highlight)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Per-class metrics (test set)
          </h2>
          {perClassData.map(({ cls, precision, recall, f1 }) => (
            <div key={cls} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--foreground)' }}>{cls}</span>
                <span className={`badge ${cls === 'Beneficial' ? 'badge-green' : cls === 'Negative' ? 'badge-red' : 'badge-amber'}`}>
                  F1 {f1.toFixed(2)}
                </span>
              </div>
              <MetricBar label="Precision" value={precision} color={CLASS_COLORS[cls]} />
              <MetricBar label="Recall"    value={recall}    color={CLASS_COLORS[cls]} />
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 20 }}>
        <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
          Confusion matrix
        </h2>
        <ConfusionMatrix matrix={confusion_matrix} classes={classes} />
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 16, fontSize: '0.78rem', color: 'var(--muted-foreground)', flexWrap: 'wrap' }}>
          <span style={{ color: 'var(--status-good)' }}>Correct predictions (diagonal)</span>
          <span style={{ color: 'var(--status-bad)' }}>Misclassifications</span>
        </div>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
          ROC curves (one-vs-rest)
        </h2>
        <div style={{ display: 'flex', gap: 18, marginBottom: 16, flexWrap: 'wrap' }}>
          {classes.map(cls => (
            <span key={cls} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.78rem',
              fontFamily: 'var(--font-mono)',
              color: CLASS_COLORS[cls],
              fontWeight: 500,
            }}>
              <span style={{ width: 16, height: 2, background: CLASS_COLORS[cls], display: 'inline-block' }} />
              {cls} (AUC {roc_curves[cls].auc})
            </span>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={270}>
          <LineChart data={rocChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
            <XAxis
              dataKey="fpr"
              type="number"
              domain={[0, 1]}
              label={{ value: 'False positive rate', position: 'insideBottom', offset: -4, fill: 'var(--muted-foreground)', fontSize: 11 }}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 1]}
              label={{ value: 'True positive rate', angle: -90, position: 'insideLeft', fill: 'var(--muted-foreground)', fontSize: 11 }}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<TT />} />
            {classes.map(cls => (
              <Line key={cls} type="monotone" dataKey={cls} stroke={CLASS_COLORS[cls]} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
