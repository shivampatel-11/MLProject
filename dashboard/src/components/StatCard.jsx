// src/components/StatCard.jsx
export default function StatCard({ label, value, sub, icon: Icon }) {
  return (
    <div className="card" style={{ padding: '20px 22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <div style={{
            fontSize: '0.78rem',
            color: 'var(--muted-foreground)',
            marginBottom: 8,
            fontWeight: 500,
          }}>
            {label}
          </div>
          <div style={{
            fontSize: '1.75rem',
            fontWeight: 600,
            fontFamily: 'var(--font-mono)',
            color: 'var(--foreground)',
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
          }}>
            {value}
          </div>
          {sub && (
            <div style={{
              fontSize: '0.76rem',
              color: 'var(--muted-foreground)',
              marginTop: 6,
            }}>
              {sub}
            </div>
          )}
        </div>
        {Icon && (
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
        )}
      </div>
    </div>
  )
}
