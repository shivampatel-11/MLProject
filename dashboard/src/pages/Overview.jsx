// src/pages/Overview.jsx
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import StatCard from '../components/StatCard'
import { LoadingState, ErrorState } from '../components/LoadingState'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { Target, Database, Layers, TrendingUp, Cpu, Shield } from 'lucide-react'

const CLASS_COLORS = {
  Beneficial: 'var(--status-good)',
  Neutral: 'var(--status-warn)',
  Negative: 'var(--status-bad)',
}
const BAR_TONES = ['#e5e5e5', '#d4d4d4', '#a3a3a3', '#8a8a8a', '#737373', '#525252', '#404040']

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="card" style={{ padding: '10px 14px', background: 'var(--card)' }}>
      {label && (
        <div style={{ color: 'var(--muted-foreground)', fontSize: '0.76rem', marginBottom: 4 }}>
          {label}
        </div>
      )}
      {payload.map(p => (
        <div key={p.name} style={{ color: 'var(--foreground)', fontFamily: 'var(--font-mono)', fontSize: '0.84rem', fontWeight: 600 }}>
          {p.name}: {p.value.toLocaleString()}
        </div>
      ))}
    </div>
  )
}

export default function Overview() {
  const { data, loading, error, refetch } = useFetch(api.overview)

  if (loading) return <LoadingState rows={4} />
  if (error)   return <ErrorState message={error} onRetry={refetch} />

  const { dataset, model } = data

  const targetData = Object.entries(dataset.target_distribution).map(([k, v]) => ({
    name: k, value: v, fill: CLASS_COLORS[k] || 'var(--chart-1)',
  }))
  const platformData = Object.entries(dataset.platform_distribution)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }))
  const ageData = Object.entries(dataset.age_distribution).map(([name, value]) => ({ name, value }))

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
          Overview
        </h1>
        <p style={{ color: 'var(--muted-foreground)', margin: '8px 0 0', fontSize: '0.95rem' }}>
          Dataset health and{' '}
          <span className="highlight">model performance</span>{' '}
          summary at a glance.
        </p>
      </header>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(195px,1fr))', gap: 14, marginBottom: 20 }}>
        <StatCard label="Test accuracy"     value={`${(model.test_accuracy * 100).toFixed(1)}%`} icon={Target}     sub="Gradient boosting" />
        <StatCard label="Macro ROC-AUC"     value={model.macro_roc_auc}                          icon={TrendingUp} sub="One-vs-rest" />
        <StatCard label="Total samples"     value={dataset.total_rows.toLocaleString()}          icon={Database}   sub={`${model.train_samples} train / ${model.test_samples} test`} />
        <StatCard label="Features selected" value={model.n_features_selected}                    icon={Layers}     sub={`from ${dataset.total_features}`} />
        <StatCard label="Weighted F1"       value={model.weighted_f1}                            icon={Cpu}        sub="Held-out test set" />
        <StatCard label="Overfit gap"       value={`${(model.overfitting_gap * 100).toFixed(2)}%`} icon={Shield}   sub="Below 3% threshold" />
      </div>

      {/* Charts row 1 */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Target class distribution
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ width: '100%', maxWidth: 190, height: 180, margin: '0 auto' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={targetData} dataKey="value" cx="50%" cy="50%" innerRadius={44} outerRadius={72} paddingAngle={2} stroke="none">
                    {targetData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Tooltip content={<TT />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ flex: 1, minWidth: 180 }}>
              {targetData.map(({ name, value, fill }) => (
                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: fill, display: 'inline-block' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)' }}>{name}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{value.toLocaleString()}</span>
                    <span style={{ color: 'var(--muted-foreground)', fontSize: '0.76rem', marginLeft: 6 }}>
                      ({((value / dataset.total_rows) * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Platform usage
          </h2>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={platformData} layout="vertical" margin={{ left: 10, right: 16 }}>
              <XAxis type="number" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--foreground)', fontSize: 11 }} axisLine={false} tickLine={false} width={84} />
              <Tooltip content={<TT />} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {platformData.map((_, i) => <Cell key={i} fill={BAR_TONES[i % BAR_TONES.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid-2">
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Age distribution
          </h2>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={ageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Bar dataKey="value" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Test metric summary
          </h2>
          {[
            { label: 'Accuracy',  test: model.test_accuracy      },
            { label: 'Precision', test: model.weighted_precision },
            { label: 'Recall',    test: model.weighted_recall    },
            { label: 'F1 score',  test: model.weighted_f1        },
          ].map(({ label, test }) => (
            <div key={label} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--muted-foreground)' }}>{label}</span>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--foreground)' }}>
                  {(test * 100).toFixed(2)}%
                </span>
              </div>
              <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 4, height: 6 }}>
                <div style={{ width: `${test * 100}%`, height: '100%', borderRadius: 3, background: 'var(--highlight)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
