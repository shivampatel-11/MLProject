// src/components/StatCard.jsx
export default function StatCard({ label, value, sub, accent = '#3B82F6', icon: Icon }) {
  return (
    <div className="card" style={{ padding: '20px 24px', position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg, ${accent}, transparent)`,
      }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: 8, textTransform: 'uppercase',
                        letterSpacing: '0.06em', fontWeight: 500 }}>{label}</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#F1F5F9', lineHeight: 1 }}>{value}</div>
          {sub && <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: 6 }}>{sub}</div>}
        </div>
        {Icon && (
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: `${accent}18`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon size={20} color={accent} />
          </div>
        )}
      </div>
    </div>
  )
}
