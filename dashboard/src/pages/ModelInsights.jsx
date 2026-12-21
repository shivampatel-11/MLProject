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
    <div className="card" style={{ padding: '10px 14px', background: 'var(--card)' }}>
      <div style={{ color: 'var(--muted-foreground)', fontSize: '0.76rem', marginBottom: 4 }}>
        {feature.replace(/_/g, ' ')}
      </div>
      <div style={{ color: 'var(--foreground)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
        {(importance * 100).toFixed(2)}%
      </div>
    </div>
  )
}

function ParamCard({ icon: Icon, label, value }) {
  return (
    <div className="card" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: 34,
        height: 34,
        borderRadius: 8,
        border: '1px solid var(--card-edge)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--highlight)',
        flexShrink: 0,
      }}>
        <Icon size={16} />
      </div>
      <div>
        <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)', marginBottom: 2 }}>
          {label}
        </div>
        <div style={{ fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--foreground)' }}>
          {value}
        </div>
      </div>
    </div>
  )
}

function downloadReport(data) {
  const { feature_importances, model_params, selected_features, total_features_before_selection } = data
  const lines = [
    '# Social Media Impact ML: Model Insights Report',
    `Generated: ${new Date().toLocaleString()}`,
    '',
    '## Model Parameters',
    ...Object.entries(model_params).map(([k, v]) => `  ${k}: ${v}`),
    '',
    '## Feature Selection',
    `  Total features after encoding: ${total_features_before_selection}`,
    `  Selected (top-15 ANOVA F):     ${selected_features.length}`,
    '',
    '## Feature Importances (descending)',
    ...feature_importances.map((f, i) =>
      `  ${(i + 1).toString().padStart(2, '0')}. ${f.feature.padEnd(40)} ${(f.importance * 100).toFixed(3)}%`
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
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 28 }}>
        <div>
          <h1 style={{
            fontSize: 'clamp(1.65rem, 3vw, 2.2rem)',
            fontWeight: 600,
            letterSpacing: '-0.025em',
            margin: 0,
            color: 'var(--foreground)',
          }}>
            Model insights
          </h1>
          <p style={{ color: 'var(--muted-foreground)', margin: '8px 0 0', fontSize: '0.95rem' }}>
            Feature importances, hyperparameters and{' '}
            <span className="highlight">selection summary</span>{' '}
            for the deployed classifier.
          </p>
        </div>
        <button className="btn-outline" onClick={() => downloadReport(data)}>
          <Download size={15} /> Download report
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 14, marginBottom: 20 }}>
        <ParamCard icon={Cpu}        label="Algorithm"     value="GradientBoost" />
        <ParamCard icon={Layers}     label="Estimators"    value={model_params.n_estimators} />
        <ParamCard icon={TrendingUp} label="Learning rate" value={model_params.learning_rate} />
        <ParamCard icon={Zap}        label="Max depth"     value={model_params.max_depth} />
        <ParamCard icon={Info}       label="Subsample"     value={model_params.subsample} />
        <ParamCard icon={Info}       label="Min leaf"      value={model_params.min_samples_leaf} />
      </div>

      <div className="grid-insight" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ margin: '0 0 18px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Feature importances (top 15)
          </h2>
          <ResponsiveContainer width="100%" height={390}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 56, top: 0, bottom: 0 }}>
              <XAxis
                type="number"
                tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => `${(v * 100).toFixed(0)}%`}
              />
              <YAxis
                type="category"
                dataKey="feature"
                tick={{ fill: 'var(--foreground)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={136}
                tickFormatter={v => v.replace(/_/g, ' ').length > 20 ? v.replace(/_/g, ' ').slice(0, 20) + '...' : v.replace(/_/g, ' ')}
              />
              <Tooltip content={<TT />} />
              <Bar
                dataKey="importance"
                radius={[0, 4, 4, 0]}
                label={{ position: 'right', fill: 'var(--muted-foreground)', fontSize: 10, formatter: v => `${(v * 100).toFixed(1)}%` }}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={i === chartData.length - 1 ? 'var(--highlight)' : 'var(--chart-2)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 24 }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)', marginBottom: 8 }}>
              Primary driver
            </div>
            <div style={{ fontSize: '2.1rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--highlight)', marginBottom: 4 }}>
              {(topFeature.importance * 100).toFixed(1)}%
            </div>
            <div style={{ color: 'var(--muted-foreground)', fontSize: '0.84rem', marginBottom: 4 }}>
              of split importance comes from
            </div>
            <div style={{ color: 'var(--foreground)', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.95rem' }}>
              {topFeature.feature.replace(/_/g, ' ')}
            </div>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '0.9rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
              Feature selection
            </h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.82rem' }}>
              <span style={{ color: 'var(--muted-foreground)' }}>Selected</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--foreground)' }}>{selected_features.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: '0.82rem' }}>
              <span style={{ color: 'var(--muted-foreground)' }}>Total after encoding</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--muted-foreground)' }}>{total_features_before_selection}</span>
            </div>
            <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 4, height: 6, marginBottom: 8 }}>
              <div style={{
                width: `${(selected_features.length / total_features_before_selection) * 100}%`,
                height: '100%',
                borderRadius: 3,
                background: 'var(--highlight)',
              }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
              Method: SelectKBest (ANOVA F-score)
            </div>
          </div>

          <div className="card" style={{ padding: 20, flex: 1 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '0.9rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
              Selected features
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {selected_features.map((f, i) => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--muted-foreground)', minWidth: 20 }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--foreground)' }}>
                    {f.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
          Model explanation
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14 }}>
          {[
            {
              title: 'Algorithm choice',
              body: 'Gradient Boosting was selected after comparing 6 algorithms (Logistic Regression, KNN, SVM, Random Forest, Extra Trees, and Gradient Boosting) using 5-fold stratified cross-validation.',
            },
            {
              title: 'Overfitting control',
              body: 'Regularisation uses a reduced learning rate (0.08), row subsampling (85%), minimum leaf size (10), and 150 estimators to keep the train-test gap under 3%.',
            },
            {
              title: 'Key predictors',
              body: `The model is driven primarily by ${topFourSummary}. Platform, device, and demographic features have minimal standalone impact.`,
            },
            {
              title: 'Preprocessing pipeline',
              body: 'Missing values are imputed with median/mode, ordinal columns are mapped in order, nominal columns are one-hot encoded, and the top 15 features are selected on the training set only.',
            },
          ].map(({ title, body }) => (
            <div key={title} style={{ padding: '16px 18px', border: '1px solid var(--border)', borderRadius: 10 }}>
              <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--highlight)', marginBottom: 6 }}>
                {title}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--muted-foreground)', lineHeight: 1.6 }}>
                {body}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
