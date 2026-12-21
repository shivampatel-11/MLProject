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
    <div className="card" style={{ padding: '40px 24px', textAlign: 'center' }}>
      <div style={{ color: 'var(--status-bad)', fontFamily: 'var(--font-display)', fontWeight: 600, marginBottom: 8 }}>
        Failed to load data
      </div>
      <div style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem', marginBottom: 18 }}>
        {message}
      </div>
      {onRetry && (
        <button className="btn-outline" onClick={onRetry} style={{ margin: '0 auto' }}>
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ message = 'No data available' }) {
  return (
    <div className="card" style={{ padding: '40px 24px', textAlign: 'center' }}>
      <div style={{ color: 'var(--muted-foreground)', fontSize: '0.9rem' }}>{message}</div>
    </div>
  )
}
