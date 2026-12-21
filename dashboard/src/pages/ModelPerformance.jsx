// src/pages/ModelPerformance.jsx
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import { LoadingState, ErrorState } from '../components/LoadingState'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, BarChart, Bar,
} from 'recharts'

const CLASS_COLORS = { Beneficial: '#10B981', Negative: '#EF4444', Neutral: '#F59E0B' }

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1a2338', border: '1px solid #1e2d4a', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ color: '#94A3B8', fontSize: '0.78rem', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontSize: '0.85rem', fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(4) : p.value}
        </div>
      ))}
    </div>
  )
}

function MetricBar({ label, value, color = '#3B82F6' }) {
  const pct = (value * 100).toFixed(2)
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: '0.82rem', color: '#94A3B8' }}>{label}</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color }}>{pct}%</span>
      </div>
      <div style={{ background: '#1e2d4a', borderRadius: 4, height: 6 }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 4, background: color }} />
      </div>
    </div>
  )
}

function ConfusionMatrix({ matrix, classes }) {
  const max = Math.max(...matrix.flat())
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'separate', borderSpacing: 4, margin: '0 auto' }}>
        <thead>
          <tr>
            <th style={{ color: '#64748B', fontSize: '0.75rem', paddingBottom: 8, textAlign: 'right', paddingRight: 8 }}>
              True ↓ / Pred →
            </th>
            {classes.map(c => (
              <th key={c} style={{ color: CLASS_COLORS[c] || '#94A3B8', fontSize: '0.78rem',
                                   fontWeight: 700, padding: '0 6px 8px', textAlign: 'center' }}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <td style={{ color: CLASS_COLORS[classes[i]] || '#94A3B8', fontSize: '0.78rem',
                           fontWeight: 700, paddingRight: 12, textAlign: 'right' }}>{classes[i]}</td>
              {row.map((val, j) => {
                const intensity = val / max
                const isCorrect = i === j
                return (
                  <td key={j} style={{
                    background: isCorrect
                      ? `rgba(16,185,129,${0.15 + intensity * 0.6})`
                      : val > 0 ? `rgba(239,68,68,${0.1 + intensity * 0.5})` : 'rgba(30,45,74,0.5)',
                    border: isCorrect ? '1px solid rgba(16,185,129,0.4)' : '1px solid rgba(30,45,74,0.6)',
                    borderRadius: 6, minWidth: 70, height: 60,
                    textAlign: 'center', verticalAlign: 'middle',
                    fontWeight: 800, fontSize: '1.2rem',
                    color: isCorrect ? '#34D399' : val > 0 ? '#F87171' : '#475569',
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

  // Train vs test bar data
  const compData = ['accuracy', 'f1', 'precision', 'recall'].map(m => ({
    metric: m.charAt(0).toUpperCase() + m.slice(1),
    Train: train_metrics[m],
    Test:  test_metrics[m],
  }))

  // Per-class metric bars data
  const perClassData = classes.map(cls => {
    const r = per_class_report[cls] || {}
    return { cls, precision: r.precision || 0, recall: r['recall'] || 0, f1: r['f1-score'] || 0 }
  })

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#F1F5F9' }}>Model Performance</h1>
        <p style={{ color: '#64748B', margin: '6px 0 0', fontSize: '0.9rem' }}>
          Detailed evaluation metrics, confusion matrix and ROC analysis
        </p>
      </div>

      {/* Train vs Test */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Train vs Test Metrics
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={compData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" />
              <XAxis dataKey="metric" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} />
              <YAxis domain={[0.9, 1]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v*100).toFixed(0)}%`} />
              <Tooltip content={<TT />} />
              <Legend wrapperStyle={{ fontSize: '0.8rem', color: '#94A3B8' }} />
              <Bar dataKey="Train" fill="#3B82F6" radius={[4,4,0,0]} />
              <Bar dataKey="Test"  fill="#10B981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Per-class metrics */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Per-Class Metrics (Test Set)
          </h3>
          {perClassData.map(({ cls, precision, recall, f1 }) => (
            <div key={cls} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: CLASS_COLORS[cls] }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#F1F5F9' }}>{cls}</span>
                <span className={`badge badge-${cls === 'Beneficial' ? 'green' : cls === 'Negative' ? 'red' : 'amber'}`}>
                  F1={f1.toFixed(2)}
                </span>
              </div>
              <MetricBar label="Precision" value={precision} color={CLASS_COLORS[cls]} />
              <MetricBar label="Recall"    value={recall}    color={CLASS_COLORS[cls]} />
            </div>
          ))}
        </div>
      </div>

      {/* Confusion Matrix */}
      <div className="card" style={{ padding: 24, marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
          Confusion Matrix
        </h3>
        <ConfusionMatrix matrix={confusion_matrix} classes={classes} />
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 16,
                      fontSize: '0.78rem', color: '#64748B', flexWrap: 'wrap' }}>
          <span style={{ color: '#34D399' }}>■ Correct predictions (diagonal)</span>
          <span style={{ color: '#F87171' }}>■ Misclassifications</span>
        </div>
      </div>

      {/* ROC Curves */}
      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ margin: '0 0 6px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
          ROC Curves — One-vs-Rest
        </h3>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
          {classes.map(cls => (
            <span key={cls} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: '0.8rem', color: CLASS_COLORS[cls], fontWeight: 600,
            }}>
              <span style={{ width: 20, height: 2, background: CLASS_COLORS[cls], display: 'inline-block' }} />
              {cls} (AUC={roc_curves[cls].auc})
            </span>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={rocChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" />
            <XAxis dataKey="fpr" type="number" domain={[0,1]}
              label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -4, fill: '#64748B', fontSize: 11 }}
              tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} />
            <YAxis domain={[0,1]}
              label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fill: '#64748B', fontSize: 11 }}
              tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip content={<TT />} />
            {classes.map(cls => (
              <Line key={cls} type="monotone" dataKey={cls}
                stroke={CLASS_COLORS[cls]} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
