// src/components/Sidebar.jsx
import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Database, BarChart3,
  Zap, Lightbulb, Menu, X,
} from 'lucide-react'

const NAV = [
  { to: '/',            icon: Zap,             label: 'Prediction studio' },
  { to: '/dataset',     icon: Database,        label: 'Dataset explorer'  },
  { to: '/performance', icon: BarChart3,       label: 'Model performance' },
  { to: '/insights',    icon: Lightbulb,       label: 'Model insights'    },
  { to: '/overview',    icon: LayoutDashboard, label: 'Overview'          },
]

function ThemeDot() {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 14,
        height: 14,
        borderRadius: '999px',
        border: '1.5px solid currentColor',
        background: 'linear-gradient(90deg, currentColor 50%, transparent 50%)',
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
  )
}

function BrandMark() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <span
        aria-hidden="true"
        style={{
          width: 9,
          height: 9,
          borderRadius: '999px',
          background: 'var(--brand)',
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
      <span style={{
        fontFamily: 'var(--font-brand)',
        fontSize: '1.05rem',
        fontWeight: 600,
        letterSpacing: '-0.02em',
        color: 'var(--foreground)',
      }}>
        SocialML
      </span>
    </div>
  )
}

export default function Sidebar() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('socialml-theme')
    if (saved === 'light') {
      document.documentElement.classList.remove('dark')
    } else {
      document.documentElement.classList.add('dark')
    }
  }, [])

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark')
    localStorage.setItem('socialml-theme', isDark ? 'dark' : 'light')
  }

  return (
    <>
      {/* Mobile topbar */}
      <div className="mobile-topbar">
        <button
          className="hamburger"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <BrandMark />
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          style={{
            marginLeft: 'auto',
            background: 'transparent',
            border: '1px solid var(--card-edge)',
            color: 'var(--foreground)',
            borderRadius: 8,
            width: 34,
            height: 34,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <ThemeDot />
        </button>
      </div>

      {/* Dark overlay on mobile */}
      <div
        className={`mobile-overlay${open ? ' open' : ''}`}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar-desktop${open ? ' open' : ''}`}>
        {/* Brand */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <BrandMark />
              <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)', marginTop: 4 }}>
                Social media impact ML
              </div>
            </div>
            <button
              className="sidebar-close-btn"
              onClick={() => setOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ padding: '16px 12px', flex: 1 }}>
          <div style={{
            fontSize: '0.72rem',
            fontWeight: 500,
            color: 'var(--muted-foreground)',
            padding: '0 10px 8px',
          }}>
            Workspace
          </div>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              style={{ marginBottom: 4 }}
              onClick={() => setOpen(false)}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}>
          <button
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              background: 'transparent',
              border: '1px solid var(--card-edge)',
              color: 'var(--foreground)',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: '0.8rem',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'border-color 180ms ease',
            }}
          >
            <ThemeDot />
            <span>Toggle theme</span>
          </button>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
              Gradient boosting classifier
            </div>
            <div style={{
              fontSize: '0.72rem',
              fontFamily: 'var(--font-mono)',
              color: 'var(--highlight)',
              marginTop: 2,
            }}>
              Test accuracy: 97.8%
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
