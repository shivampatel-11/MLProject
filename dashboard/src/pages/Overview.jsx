// src/pages/Overview.jsx
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import StatCard from '../components/StatCard'
import { LoadingState, ErrorState } from '../components/LoadingState'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { Target, Database, Layers, TrendingUp, Cpu, Shield } from 'lucide-react'

const COLORS = { Beneficial: '#10B981', Neutral: '#F59E0B', Negative: '#EF4444' }
const PIE_COLORS = ['#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6', '#06B6D4', '#F97316']

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1a2338', border: '1px solid #1e2d4a', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ color: '#94A3B8', fontSize: '0.8rem', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontWeight: 600, fontSize: '0.9rem' }}>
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
    name: k, value: v, fill: COLORS[k] || '#3B82F6',
  }))
  const platformData = Object.entries(dataset.platform_distribution)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }))
  const ageData = Object.entries(dataset.age_distribution).map(([name, value]) => ({ name, value }))

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#F1F5F9' }}>
          Overview Dashboard
        </h1>
        <p style={{ color: '#64748B', margin: '6px 0 0', fontSize: '0.9rem' }}>
          Social Media Impact — dataset & model at a glance
        </p>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard label="Test Accuracy"      value={`${(model.test_accuracy * 100).toFixed(1)}%`}  accent="#10B981" icon={Target}    sub="Gradient Boosting" />
        <StatCard label="Macro ROC-AUC"      value={model.macro_roc_auc}                            accent="#3B82F6" icon={TrendingUp} sub="One-vs-Rest" />
        <StatCard label="Total Samples"      value={dataset.total_rows.toLocaleString()}             accent="#8B5CF6" icon={Database}  sub={`${model.train_samples} train / ${model.test_samples} test`} />
        <StatCard label="Features Selected"  value={model.n_features_selected}                       accent="#06B6D4" icon={Layers}    sub={`from ${dataset.total_features}`} />
        <StatCard label="Weighted F1"        value={model.weighted_f1}                               accent="#F59E0B" icon={Cpu}       sub="Test set" />
        <StatCard label="Overfit Gap"        value={`${(model.overfitting_gap * 100).toFixed(2)}%`}  accent="#10B981" icon={Shield}    sub="< 3% — healthy" />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Target distribution */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Target Class Distribution
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <ResponsiveContainer width="50%" height={180}>
              <PieChart>
                <Pie data={targetData} dataKey="value" cx="50%" cy="50%" outerRadius={70} paddingAngle={3}>
                  {targetData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip formatter={(v) => v.toLocaleString()} contentStyle={{ background: '#1a2338', border: '1px solid #1e2d4a', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1 }}>
              {targetData.map(({ name, value, fill }) => (
                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: fill }} />
                    <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>{name}</span>
                  </div>
                  <div>
                    <span style={{ fontWeight: 700, color: '#F1F5F9', fontSize: '0.9rem' }}>{value.toLocaleString()}</span>
                    <span style={{ color: '#64748B', fontSize: '0.78rem', marginLeft: 4 }}>
                      ({((value / dataset.total_rows) * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Platform distribution */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Platform Usage
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={platformData} layout="vertical" margin={{ left: 10, right: 20 }}>
              <XAxis type="number" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip content={<TT />} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {platformData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Age distribution */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Age Distribution
          </h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={ageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" />
              <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} />
              <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Model metrics */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Model Performance Summary
          </h3>
          {[
            { label: 'Accuracy',  train: model.train_accuracy,  test: model.test_accuracy  },
            { label: 'Precision', train: model.weighted_precision, test: model.weighted_precision },
            { label: 'Recall',    train: model.weighted_recall,    test: model.weighted_recall    },
            { label: 'F1 Score',  train: model.weighted_f1,        test: model.weighted_f1        },
          ].map(({ label, test }) => (
            <div key={label} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: '0.82rem', color: '#94A3B8' }}>{label}</span>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#10B981' }}>
                  {(test * 100).toFixed(2)}%
                </span>
              </div>
              <div style={{ background: '#1e2d4a', borderRadius: 4, height: 6 }}>
                <div style={{ width: `${test * 100}%`, height: '100%', borderRadius: 4,
                              background: 'linear-gradient(90deg,#3B82F6,#10B981)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
