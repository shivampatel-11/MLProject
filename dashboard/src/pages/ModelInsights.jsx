// src/pages/ModelInsights.jsx
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import { LoadingState, ErrorState } from '../components/LoadingState'
import {
  BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { Download, Info, Cpu, Layers, TrendingUp, Zap } from 'lucide-react'

const TT = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const { feature, importance } = payload[0].payload
  return (
    <div style={{ background: '#1a2338', border: '1px solid #1e2d4a', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ color: '#94A3B8', fontSize: '0.78rem', marginBottom: 4 }}>{feature.replace(/_/g, ' ')}</div>
      <div style={{ color: '#60A5FA', fontWeight: 700 }}>{(importance * 100).toFixed(2)}%</div>
    </div>
  )
}

const GRADIENT = ['#3B82F6', '#5B73F5', '#7B62F4', '#8B5CF6', '#9B4EED', '#A855F7']

function ParamCard({ icon: Icon, label, value, accent = '#3B82F6' }) {
  return (
    <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10,
        background: `${accent}18`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon size={18} color={accent} />
      </div>
      <div>
        <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: 2, textTransform: 'uppercase',
                      letterSpacing: '0.05em' }}>{label}</div>
        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#F1F5F9' }}>{value}</div>
      </div>
    </div>
  )
}

function downloadReport(data) {
  const { feature_importances, model_params, selected_features, total_features_before_selection } = data
  const lines = [
    '# Social Media Impact ML — Model Insights Report',
    `Generated: ${new Date().toLocaleString()}`,
    '',
    '## Model Parameters',
    ...Object.entries(model_params).map(([k, v]) => `  ${k}: ${v}`),
    '',
    `## Feature Selection`,
    `  Total features after encoding: ${total_features_before_selection}`,
    `  Selected (top-15 ANOVA F):     ${selected_features.length}`,
    '',
    '## Feature Importances (descending)',
    ...feature_importances.map((f, i) =>
      `  ${(i+1).toString().padStart(2,'0')}. ${f.feature.padEnd(40)} ${(f.importance*100).toFixed(3)}%`
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'model_insights_report.txt'
  a.click()
}

export default function ModelInsights() {
  const { data, loading, error, refetch } = useFetch(api.modelImportance)

  if (loading) return <LoadingState rows={4} />
  if (error)   return <ErrorState message={error} onRetry={refetch} />

  const { feature_importances, model_params, selected_features, total_features_before_selection } = data

  const top15 = feature_importances.slice(0, 15)
  const chartData = [...top15].reverse()

  const topFeature = feature_importances[0]
  const topFourSummary = feature_importances
    .slice(0, 4)
    .map(f => `${f.feature.replace(/_/g, ' ')} (${(f.importance * 100).toFixed(1)}%)`)
    .join(', ')

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#F1F5F9' }}>Model Insights</h1>
          <p style={{ color: '#64748B', margin: '6px 0 0', fontSize: '0.9rem' }}>
            Feature importances, model configuration and downloadable report
          </p>
        </div>
        <button className="btn-primary" onClick={() => downloadReport(data)}>
          <Download size={15} /> Download Report
        </button>
      </div>

      {/* Model params */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 14, marginBottom: 24 }}>
        <ParamCard icon={Cpu}      label="Algorithm"       value="Gradient Boosting" accent="#3B82F6" />
        <ParamCard icon={Layers}   label="Estimators"      value={model_params.n_estimators} accent="#8B5CF6" />
        <ParamCard icon={TrendingUp} label="Learning Rate" value={model_params.learning_rate} accent="#06B6D4" />
        <ParamCard icon={Zap}      label="Max Depth"       value={model_params.max_depth} accent="#F59E0B" />
        <ParamCard icon={Info}     label="Subsample"       value={model_params.subsample} accent="#10B981" />
        <ParamCard icon={Info}     label="Min Leaf"        value={model_params.min_samples_leaf} accent="#EF4444" />
      </div>

      <div className="grid-insight" style={{ marginBottom: 20 }}>
        {/* Feature importance chart */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Feature Importances (Top 15)
          </h3>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 60, top: 0, bottom: 0 }}>
              <XAxis type="number" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={v => `${(v*100).toFixed(0)}%`} />
              <YAxis type="category" dataKey="feature" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false}
                tickLine={false} width={130}
                tickFormatter={v => v.replace(/_/g, ' ').length > 18 ? v.replace(/_/g, ' ').slice(0,18)+'…' : v.replace(/_/g,' ')} />
              <Tooltip content={<TT />} />
              <Bar dataKey="importance" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#64748B', fontSize: 10, formatter: v => `${(v*100).toFixed(1)}%` }}>
                {chartData.map((_, i) => <Cell key={i} fill={GRADIENT[Math.min(i, GRADIENT.length-1)]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Key insight + feature list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Top insight */}
          <div className="card glow-blue" style={{ padding: 24 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#3B82F6', textTransform: 'uppercase',
                          letterSpacing: '0.08em', marginBottom: 10 }}>Top Insight</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#F1F5F9', marginBottom: 4 }}>
              {(topFeature.importance * 100).toFixed(1)}%
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: 4 }}>
              of predictions driven by
            </div>
            <div style={{ color: '#60A5FA', fontWeight: 700, fontSize: '0.95rem' }}>
              {topFeature.feature.replace(/_/g, ' ')}
            </div>
          </div>

          {/* Feature selection summary */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '0.9rem', fontWeight: 700, color: '#F1F5F9' }}>
              Feature Selection
            </h3>
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Selected</span>
                <span style={{ fontWeight: 700, color: '#10B981' }}>{selected_features.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Total (after OHE)</span>
                <span style={{ fontWeight: 700, color: '#94A3B8' }}>{total_features_before_selection}</span>
              </div>
            </div>
            <div style={{ background: '#1e2d4a', borderRadius: 4, height: 6, marginBottom: 6 }}>
              <div style={{
                width: `${(selected_features.length / total_features_before_selection) * 100}%`,
                height: '100%', borderRadius: 4,
                background: 'linear-gradient(90deg,#3B82F6,#10B981)',
              }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Method: SelectKBest (ANOVA F-score)</div>
          </div>

          {/* All selected features */}
          <div className="card" style={{ padding: 20, flex: 1 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '0.9rem', fontWeight: 700, color: '#F1F5F9' }}>
              Selected Features
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {selected_features.map((f, i) => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.68rem', color: '#64748B', minWidth: 20 }}>#{i+1}</span>
                  <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>{f.replace(/_/g, ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Model explanation */}
      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
          Model Explanation
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 20 }}>
          {[
            { title: 'Algorithm Choice', color: '#3B82F6',
              body: 'Gradient Boosting was selected after comparing 6 algorithms (Logistic Regression, KNN, SVM, Random Forest, Extra Trees, Gradient Boosting) via 5-fold stratified cross-validation. It achieved the highest CV accuracy of 98.14%.' },
            { title: 'Overfitting Control', color: '#10B981',
              body: 'Regularisation applied via reduced learning rate (0.08), row subsampling (85%), minimum leaf size (10 samples) and reduced estimators (150). Train-test gap is only 2.0% — well below the 3% overfitting threshold.' },
            { title: 'Key Predictors', color: '#8B5CF6',
              body: `The model is driven primarily by ${topFourSummary}. Platform, device and demographic features have minimal standalone impact.` },
            { title: 'Preprocessing Pipeline', color: '#F59E0B',
              body: 'Missing values filled with median/mode. Ordinal features (Academic Level, Social Comparison Frequency) encoded with meaningful order. Nominal features one-hot encoded. Top 15 features selected using ANOVA F-score on training set only (no data leakage).' },
          ].map(({ title, color, body }) => (
            <div key={title} style={{ padding: '18px 20px', background: `${color}0a`,
                                      border: `1px solid ${color}22`, borderRadius: 10 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color, marginBottom: 8 }}>{title}</div>
              <div style={{ fontSize: '0.82rem', color: '#94A3B8', lineHeight: 1.6 }}>{body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
