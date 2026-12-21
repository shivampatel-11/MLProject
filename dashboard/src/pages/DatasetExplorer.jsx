// src/pages/DatasetExplorer.jsx
import { useState } from 'react'
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import { LoadingState, ErrorState } from '../components/LoadingState'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer,
} from 'recharts'

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="card" style={{ padding: '8px 12px', background: 'var(--card)' }}>
      <div style={{ color: 'var(--muted-foreground)', fontSize: '0.74rem' }}>{label}</div>
      <div style={{ color: 'var(--foreground)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
        {payload[0].value.toLocaleString()}
      </div>
    </div>
  )
}

const DIST_COLS = [
  'Age', 'Daily_Usage_Hours', 'Sleep_Duration_Hours',
  'Perceived_Stress_Score', 'Mental_Health_Index', 'Academic_Performance_GPA',
]

function DistChart({ col, data }) {
  const chartData = data.bins.map((b, i) => ({ bin: b.toFixed(1), count: data.counts[i] }))
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)', marginBottom: 4 }}>
        {col.replace(/_/g, ' ')}
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--muted-foreground)', marginBottom: 12 }}>
        <span>mean {data.mean}</span>
        <span>std {data.std}</span>
        <span>min {data.min}</span>
        <span>max {data.max}</span>
      </div>
      <ResponsiveContainer width="100%" height={110}>
        <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
          <XAxis dataKey="bin" tick={{ fill: 'var(--muted-foreground)', fontSize: 9 }} axisLine={false} tickLine={false} interval={4} />
          <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 9 }} axisLine={false} tickLine={false} />
          <Tooltip content={<TT />} />
          <Bar dataKey="count" fill="var(--chart-2)" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function HeatmapCell({ value }) {
  const abs = Math.abs(value)
  const bg = value > 0
    ? `color-mix(in srgb, var(--highlight) ${Math.round(abs * 32)}%, transparent)`
    : `color-mix(in srgb, var(--status-bad) ${Math.round(abs * 28)}%, transparent)`
  const fg = abs > 0.45 ? 'var(--foreground)' : 'var(--muted-foreground)'
  return (
    <td style={{
      background: bg,
      color: fg,
      padding: '7px 5px',
      textAlign: 'center',
      fontSize: '0.72rem',
      fontFamily: 'var(--font-mono)',
      fontWeight: 500,
      minWidth: 56,
      border: '1px solid var(--border)',
    }}>
      {value === 1 ? '1.00' : value.toFixed(2)}
    </td>
  )
}

export default function DatasetExplorer() {
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [inputVal, setInputVal] = useState('')
  const PAGE_SIZE = 50

  const { data: tableData, loading: tl, error: te, refetch: tr } =
    useFetch(() => api.dataset(page, PAGE_SIZE, search), [page, search])
  const { data: stats, loading: sl, error: se, refetch: sr } =
    useFetch(api.datasetStats)

  const totalPages = tableData ? Math.max(1, Math.ceil(tableData.total / PAGE_SIZE)) : 1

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
          Dataset explorer
        </h1>
        <p style={{ color: 'var(--muted-foreground)', margin: '8px 0 0', fontSize: '0.95rem' }}>
          Browse, search and inspect the{' '}
          <span className="highlight">student training records</span>{' '}
          used by the model.
        </p>
      </header>

      {/* Search bar */}
      <div className="card" style={{ padding: 18, marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }} />
            <input
              className="input-field"
              style={{ paddingLeft: 34 }}
              placeholder="Search rows (e.g. Instagram, X (Twitter), Negative)..."
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { setSearch(inputVal); setPage(1) } }}
            />
          </div>
          <button className="btn-outline" onClick={() => { setSearch(inputVal); setPage(1) }}>
            Search
          </button>
          {search && (
            <button className="btn-outline" onClick={() => { setSearch(''); setInputVal(''); setPage(1) }}>
              Clear
            </button>
          )}
          {tableData && (
            <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--muted-foreground)' }}>
              {tableData.total.toLocaleString()} rows
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      {tl ? <LoadingState rows={3} /> : te ? <ErrorState message={te} onRetry={tr} /> : tableData && (
        <div className="card" style={{ marginBottom: 22, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {tableData.columns.map(col => (
                    <th key={col} style={{
                      padding: '12px 14px',
                      textAlign: 'left',
                      color: 'var(--muted-foreground)',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      fontSize: '0.72rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      background: 'var(--surface-subtle)',
                    }}>
                      {col.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableData.rows.map((row, i) => (
                  <tr
                    key={i}
                    style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-subtle)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                  >
                    {tableData.columns.map(col => (
                      <td key={col} style={{ padding: '10px 14px', color: 'var(--foreground)', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                        {row[col] === null || row[col] === undefined ? (
                          <span className="badge badge-red">null</span>
                        ) : col === 'Overall_Impact' ? (
                          <span className={`badge ${
                            row[col] === 'Beneficial' ? 'badge-green' :
                            row[col] === 'Negative'   ? 'badge-red' : 'badge-amber'}`}>
                            {row[col]}
                          </span>
                        ) : String(row[col]).length > 16 ? String(row[col]).slice(0, 16) + '...' : row[col]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px',
            borderTop: '1px solid var(--border)',
          }}>
            <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--muted-foreground)' }}>
              Page {page} of {totalPages}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn-outline"
                style={{ padding: '6px 10px' }}
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                className="btn-outline"
                style={{ padding: '6px 10px' }}
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats section */}
      {sl ? <LoadingState rows={2} /> : se ? <ErrorState message={se} onRetry={sr} /> : stats && (
        <>
          <div className="card" style={{ padding: 24, marginBottom: 20 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
              Missing value analysis
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {Object.entries(stats.missing_per_column).map(([col, cnt]) => (
                <div key={col} style={{
                  border: `1px solid ${cnt > 0 ? 'color-mix(in srgb, var(--status-bad) 40%, transparent)' : 'var(--border)'}`,
                  borderRadius: 8,
                  padding: '8px 12px',
                  background: 'transparent',
                }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--muted-foreground)' }}>{col.replace(/_/g, ' ')}</div>
                  <div style={{
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    fontFamily: 'var(--font-mono)',
                    color: cnt > 0 ? 'var(--status-bad)' : 'var(--status-good)',
                  }}>
                    {cnt}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <h2 style={{ margin: '0 0 14px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
            Feature distributions
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(270px,1fr))', gap: 14, marginBottom: 22 }}>
            {DIST_COLS.filter(c => stats.distributions[c]).map(col => (
              <DistChart key={col} col={col} data={stats.distributions[col]} />
            ))}
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--foreground)' }}>
              Correlation heatmap (numeric features)
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', margin: '0 auto' }}>
                <thead>
                  <tr>
                    <th style={{ width: 120 }} />
                    {stats.correlation.columns.map(c => (
                      <th key={c} style={{
                        color: 'var(--muted-foreground)',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        textAlign: 'center',
                        padding: '0 4px 10px',
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        height: 92,
                        whiteSpace: 'nowrap',
                      }}>
                        {c.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stats.correlation.matrix.map((row, i) => (
                    <tr key={i}>
                      <td style={{
                        color: 'var(--muted-foreground)',
                        fontSize: '0.72rem',
                        fontWeight: 500,
                        paddingRight: 10,
                        whiteSpace: 'nowrap',
                        textAlign: 'right',
                      }}>
                        {stats.correlation.columns[i].replace(/_/g, ' ')}
                      </td>
                      {row.map((val, j) => <HeatmapCell key={j} value={val} />)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 14, fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, background: 'color-mix(in srgb, var(--highlight) 32%, transparent)', border: '1px solid var(--border)', borderRadius: 2 }} />
                  Positive correlation
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, background: 'color-mix(in srgb, var(--status-bad) 28%, transparent)', border: '1px solid var(--border)', borderRadius: 2 }} />
                  Negative correlation
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
