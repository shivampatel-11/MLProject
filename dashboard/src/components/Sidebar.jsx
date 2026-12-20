// src/components/Sidebar.jsx
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, BarChart3,
  Zap, Lightbulb, Activity, Menu, X,
} from 'lucide-react'

const NAV = [
  { to: '/',            icon: LayoutDashboard, label: 'Overview'          },
  { to: '/performance', icon: BarChart3,       label: 'Model Performance' },
  { to: '/predict',     icon: Zap,             label: 'Prediction Studio' },
  { to: '/insights',    icon: Lightbulb,       label: 'Model Insights'    },
]

function SidebarContent({ onClose }) {
  return (
    <aside className="sidebar-desktop" style={{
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
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>SocialML</div>
            <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: 1 }}>AI Dashboard</div>
          </div>
          {/* Close button — mobile only */}
          {onClose && (
            <button onClick={onClose} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#64748B', padding: 4, display: 'flex',
            }}>
              <X size={18} />
            </button>
          )}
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
            onClick={onClose}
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

export default function Sidebar() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Mobile topbar */}
      <div className="mobile-topbar">
        <button className="hamburger" style={{ position: 'static' }} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Activity size={14} color="white" />
          </div>
          <span style={{ fontWeight: 700, color: '#F1F5F9', fontSize: '0.95rem' }}>SocialML</span>
        </div>
      </div>

      {/* Dark overlay */}
      <div className={`mobile-overlay${open ? ' open' : ''}`} onClick={() => setOpen(false)} />

      {/* Sidebar — always rendered, slides in/out on mobile */}
      <div className={`sidebar-desktop${open ? ' open' : ''}`} style={{
        width: 240, flexShrink: 0,
        background: '#0d1424',
        borderRight: '1px solid #1e2d4a',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, alignSelf: 'flex-start',
        minHeight: '100vh',
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid #1e2d4a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Activity size={18} color="white" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>SocialML</div>
              <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: 1 }}>AI Dashboard</div>
            </div>
            <button onClick={() => setOpen(false)} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#64748B', padding: 4, display: 'flex',
            }}>
              <X size={18} />
            </button>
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
              onClick={() => setOpen(false)}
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
      </div>
    </>
  )
}
