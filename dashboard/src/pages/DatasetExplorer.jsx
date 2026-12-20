// src/pages/DatasetExplorer.jsx
import { useState } from 'react'
import { useFetch } from '../hooks/useFetch'
import { api } from '../api'
import { LoadingState, ErrorState } from '../components/LoadingState'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts'

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1a2338', border: '1px solid #1e2d4a', borderRadius: 8, padding: '10px 14px' }}>
      <div style={{ color: '#94A3B8', fontSize: '0.78rem' }}>{label}</div>
      <div style={{ color: '#60A5FA', fontWeight: 700 }}>{payload[0].value.toLocaleString()}</div>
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
      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#94A3B8', marginBottom: 4 }}>
        {col.replace(/_/g, ' ')}
      </div>
      <div style={{ display: 'flex', gap: 16, fontSize: '0.75rem', color: '#64748B', marginBottom: 12 }}>
        <span>μ={data.mean}</span><span>σ={data.std}</span>
        <span>min={data.min}</span><span>max={data.max}</span>
      </div>
      <ResponsiveContainer width="100%" height={110}>
        <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
          <XAxis dataKey="bin" tick={{ fill: '#64748B', fontSize: 9 }} axisLine={false} tickLine={false} interval={4} />
          <YAxis tick={{ fill: '#64748B', fontSize: 9 }} axisLine={false} tickLine={false} />
          <Tooltip content={<TT />} />
          <Bar dataKey="count" fill="#3B82F6" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function HeatmapCell({ value }) {
  const abs = Math.abs(value)
  const bg = value > 0
    ? `rgba(59,130,246,${abs * 0.85})`
    : `rgba(239,68,68,${abs * 0.85})`
  const fg = abs > 0.4 ? '#F1F5F9' : '#94A3B8'
  return (
    <td style={{ background: bg, color: fg, padding: '6px 4px', textAlign: 'center',
                 fontSize: '0.72rem', fontWeight: 600, minWidth: 54 }}>
      {value === 1 ? '1.00' : value.toFixed(2)}
    </td>
  )
}

export default function DatasetExplorer() {
  const [page, setPage]     = useState(1)
  const [search, setSearch] = useState('')
  const [inputVal, setInputVal] = useState('')
  const PAGE_SIZE = 50

  const { data: tableData, loading: tl, error: te, refetch: tr } =
    useFetch(() => api.dataset(page, PAGE_SIZE, search), [page, search])
  const { data: stats, loading: sl, error: se, refetch: sr } =
    useFetch(api.datasetStats)

  const totalPages = tableData ? Math.ceil(tableData.total / PAGE_SIZE) : 1

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#F1F5F9' }}>Dataset Explorer</h1>
        <p style={{ color: '#64748B', margin: '6px 0 0', fontSize: '0.9rem' }}>
          Browse, search and analyse the raw training data
        </p>
      </div>

      {/* Search + pagination */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
            <input
              className="input-field"
              style={{ paddingLeft: 32 }}
              placeholder="Search rows…"
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { setSearch(inputVal); setPage(1) } }}
            />
          </div>
          <button className="btn-primary" onClick={() => { setSearch(inputVal); setPage(1) }}>
            Search
          </button>
          {search && (
            <button className="btn-primary" style={{ background: '#1e2d4a' }}
              onClick={() => { setSearch(''); setInputVal(''); setPage(1) }}>
              Clear
            </button>
          )}
          {tableData && (
            <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
              {tableData.total.toLocaleString()} rows
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      {tl ? <LoadingState rows={3} /> : te ? <ErrorState message={te} onRetry={tr} /> : tableData && (
        <div className="card" style={{ marginBottom: 20, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2d4a' }}>
                  {tableData.columns.map(col => (
                    <th key={col} style={{
                      padding: '12px 14px', textAlign: 'left',
                      color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap',
                      fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em',
                      background: '#0d1424',
                    }}>{col.replace(/_/g, ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableData.rows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #1a2338' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#1a2338'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    {tableData.columns.map(col => (
                      <td key={col} style={{ padding: '10px 14px', color: '#94A3B8', whiteSpace: 'nowrap' }}>
                        {row[col] === null || row[col] === undefined ? (
                          <span style={{ color: '#EF4444', fontSize: '0.75rem' }}>null</span>
                        ) : col === 'Overall_Impact' ? (
                          <span className={`badge ${
                            row[col] === 'Beneficial' ? 'badge-green' :
                            row[col] === 'Negative'   ? 'badge-red' : 'badge-amber'}`}>
                            {row[col]}
                          </span>
                        ) : String(row[col]).length > 12 ? String(row[col]).slice(0, 12) + '…' : row[col]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '12px 16px', borderTop: '1px solid #1e2d4a' }}>
            <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Page {page} of {totalPages}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-primary" style={{ padding: '6px 12px' }}
                disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft size={14} />
              </button>
              <button className="btn-primary" style={{ padding: '6px 12px' }}
                disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats section */}
      {sl ? <LoadingState rows={2} /> : se ? <ErrorState message={se} onRetry={sr} /> : stats && (<>

        {/* Missing values */}
        <div className="card" style={{ padding: 24, marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Missing Value Analysis
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {Object.entries(stats.missing_per_column).map(([col, cnt]) => (
              <div key={col} style={{
                background: cnt > 0 ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)',
                border: `1px solid ${cnt > 0 ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)'}`,
                borderRadius: 8, padding: '8px 14px',
              }}>
                <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>{col.replace(/_/g, ' ')}</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700,
                              color: cnt > 0 ? '#F87171' : '#34D399' }}>{cnt}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Distributions */}
        <h3 style={{ margin: '0 0 14px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
          Feature Distributions
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16, marginBottom: 24 }}>
          {DIST_COLS.filter(c => stats.distributions[c]).map(col => (
            <DistChart key={col} col={col} data={stats.distributions[col]} />
          ))}
        </div>

        {/* Correlation heatmap */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
            Correlation Heatmap (numeric features)
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'separate', borderSpacing: 2, margin: '0 auto' }}>
              <thead>
                <tr>
                  <th style={{ width: 120 }} />
                  {stats.correlation.columns.map(c => (
                    <th key={c} style={{ color: '#64748B', fontSize: '0.7rem', fontWeight: 600,
                                        textAlign: 'center', padding: '0 2px 8px',
                                        writingMode: 'vertical-rl', transform: 'rotate(180deg)',
                                        height: 90, whiteSpace: 'nowrap' }}>
                      {c.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.correlation.matrix.map((row, i) => (
                  <tr key={i}>
                    <td style={{ color: '#64748B', fontSize: '0.72rem', fontWeight: 500,
                                 paddingRight: 10, whiteSpace: 'nowrap', textAlign: 'right' }}>
                      {stats.correlation.columns[i].replace(/_/g, ' ')}
                    </td>
                    {row.map((val, j) => <HeatmapCell key={j} value={val} />)}
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 12,
                          fontSize: '0.75rem', color: '#64748B' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, background: 'rgba(59,130,246,0.85)', borderRadius: 2 }} />
                Positive correlation
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, background: 'rgba(239,68,68,0.85)', borderRadius: 2 }} />
                Negative correlation
              </span>
            </div>
          </div>
        </div>
      </>)}
    </div>
  )
}
