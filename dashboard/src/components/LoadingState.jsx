// src/components/LoadingState.jsx
export function LoadingState({ rows = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="shimmer" style={{ height: 80, width: '100%' }} />
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card" style={{
      padding: '40px 24px', textAlign: 'center',
      borderColor: 'rgba(239,68,68,0.3)',
    }}>
      <div style={{ fontSize: '2rem', marginBottom: 12 }}>⚠️</div>
      <div style={{ color: '#F87171', fontWeight: 600, marginBottom: 8 }}>Failed to load data</div>
      <div style={{ color: '#64748B', fontSize: '0.85rem', marginBottom: 16 }}>{message}</div>
      {onRetry && (
        <button className="btn-primary" onClick={onRetry} style={{ margin: '0 auto' }}>
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyState({ message = 'No data available' }) {
  return (
    <div className="card" style={{ padding: '40px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: '2rem', marginBottom: 12 }}>📭</div>
      <div style={{ color: '#94A3B8' }}>{message}</div>
    </div>
  )
}
