// src/components/Sidebar.jsx
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, BarChart3,
  Zap, Lightbulb, Activity,
} from 'lucide-react'

const NAV = [
  { to: '/',            icon: LayoutDashboard, label: 'Overview'          },
  { to: '/performance', icon: BarChart3,       label: 'Model Performance' },
  { to: '/predict',     icon: Zap,             label: 'Prediction Studio' },
  { to: '/insights',    icon: Lightbulb,       label: 'Model Insights'    },
]

export default function Sidebar() {
  return (
    <aside style={{
      width: 240, minHeight: '100vh', flexShrink: 0,
      background: '#0d1424',
      borderRight: '1px solid #1e2d4a',
      display: 'flex', flexDirection: 'column',
      position: 'sticky', top: 0, alignSelf: 'flex-start',
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid #1e2d4a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Activity size={18} color="white" />
          </div>
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>SocialML</div>
            <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: 1 }}>AI Dashboard</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '12px 10px', flex: 1 }}>
        <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748B',
                      letterSpacing: '0.08em', textTransform: 'uppercase',
                      padding: '8px 8px 6px' }}>Navigation</div>
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to} to={to} end={to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            style={{ marginBottom: 2 }}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid #1e2d4a' }}>
        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Gradient Boosting Classifier</div>
        <div style={{ fontSize: '0.68rem', color: '#3B82F6', marginTop: 2 }}>Test Accuracy: 98.0%</div>
      </div>
    </aside>
  )
}
