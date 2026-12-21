// src/pages/PredictionStudio.jsx
import { useState } from 'react'
import { api } from '../api'
import { ArrowUpRight } from 'lucide-react'

const PLATFORMS   = ['Instagram', 'TikTok', 'YouTube', 'Snapchat', 'LinkedIn', 'Reddit', 'X (Twitter)']
const DEVICES     = ['Smartphone', 'Laptop/PC', 'Tablet']
const GENDERS     = ['Female', 'Male', 'Non-Binary', 'Prefer not to say']
const SCF_OPTIONS = ['Never', 'Rarely', 'Sometimes', 'Frequently', 'Always']
const AL_OPTIONS  = ['High School', 'Undergraduate', 'Postgraduate']

const CLASS_META = {
  Beneficial: {
    color: 'var(--status-good)',
    badge: 'badge badge-green',
    desc: 'Social media shows a positive association with academic and personal life.',
  },
  Neutral: {
    color: 'var(--status-warn)',
    badge: 'badge badge-amber',
    desc: 'Social media shows a balanced, mixed effect on daily well-being.',
  },
  Negative: {
    color: 'var(--status-bad)',
    badge: 'badge badge-red',
    desc: 'Social media shows a negative association with well-being and academics.',
  },
}

function Field({ label, children }) {
  return (
    <div>
      <label style={{
        display: 'block',
        fontSize: '0.78rem',
        fontWeight: 500,
        color: 'var(--muted-foreground)',
        marginBottom: 6,
      }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function SliderField({ label, min, max, step = 1, value, onChange, unit = '' }) {
  return (
    <Field label={label}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <input
          className="chai-range"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <span style={{
          fontSize: '0.85rem',
          fontWeight: 600,
          fontFamily: 'var(--font-mono)',
          color: 'var(--foreground)',
          minWidth: 46,
          textAlign: 'right',
        }}>
          {value}{unit}
        </span>
      </div>
    </Field>
  )
}

function SelectField({ label, options, value, onChange }) {
  return (
    <Field label={label}>
      <select className="input-field" value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </Field>
  )
}

function ConfBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontSize: '0.82rem', color: 'var(--muted-foreground)' }}>{label}</span>
        <span style={{ fontSize: '0.8rem', fontWeight: 600, fontFamily: 'var(--font-mono)', color }}>
          {(value * 100).toFixed(1)}%
        </span>
      </div>
      <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 4, height: 6 }}>
        <div style={{
          width: `${value * 100}%`,
          height: '100%',
          borderRadius: 3,
          background: color,
          transition: 'width 300ms ease',
        }} />
      </div>
    </div>
  )
}

export default function PredictionStudio() {
  const [form, setForm] = useState({
    age: 19, gender: 'Female', academic_level: 'Undergraduate',
    platform: 'Instagram', daily_usage: 4.0, weekend_extra: 1.5,
    device: 'Smartphone', late_night: true, scf: 'Sometimes',
    sleep_duration: 7.0, sleep_quality: 3,
    stress_score: 17.0, mental_health: 75, gpa: 3.0,
  })
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const set = (key) => (val) => setForm(f => ({ ...f, [key]: val }))

  const handlePredict = async () => {
    setLoading(true); setError(null); setResult(null)
    try {
      const r = await api.predict(form)
      setResult(r)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const meta = result ? CLASS_META[result.prediction] : null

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
          Prediction studio
        </h1>
        <p style={{ color: 'var(--muted-foreground)', margin: '8px 0 0', fontSize: '0.95rem', lineHeight: 1.5 }}>
          Enter a student profile to estimate the{' '}
          <span className="highlight">overall social media impact</span>{' '}
          on academics and well-being.
        </p>
      </header>

      <div className="predict-grid">
        {/* Input form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{
              margin: '0 0 18px',
              fontSize: '0.95rem',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              color: 'var(--foreground)',
            }}>
              Demographics
            </h2>
            <div className="form-grid-2">
              <SliderField label="Age" min={13} max={35} value={form.age} onChange={set('age')} />
              <SelectField label="Gender" options={GENDERS} value={form.gender} onChange={set('gender')} />
              <div style={{ gridColumn: '1/-1' }}>
                <SelectField label="Academic level" options={AL_OPTIONS} value={form.academic_level} onChange={set('academic_level')} />
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{
              margin: '0 0 18px',
              fontSize: '0.95rem',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              color: 'var(--foreground)',
            }}>
              Social media usage
            </h2>
            <div className="form-grid-2">
              <SelectField label="Primary platform" options={PLATFORMS} value={form.platform} onChange={set('platform')} />
              <SelectField label="Device type" options={DEVICES} value={form.device} onChange={set('device')} />
              <SliderField label="Daily usage (hrs)" min={0} max={15} step={0.5} value={form.daily_usage} onChange={set('daily_usage')} />
              <SliderField label="Weekend extra (hrs)" min={0} max={8} step={0.5} value={form.weekend_extra} onChange={set('weekend_extra')} />
              <SelectField label="Social comparison frequency" options={SCF_OPTIONS} value={form.scf} onChange={set('scf')} />
              <Field label="Late night usage">
                <div style={{ display: 'flex', gap: 8 }}>
                  {['Yes', 'No'].map(opt => {
                    const active = form.late_night === (opt === 'Yes')
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => set('late_night')(opt === 'Yes')}
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: `1px solid ${active ? 'var(--seg-active-border)' : 'var(--card-edge)'}`,
                          background: active ? 'var(--seg-active-bg)' : 'transparent',
                          color: active ? 'var(--seg-active-fg)' : 'var(--muted-foreground)',
                          fontWeight: 500,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'all 180ms ease',
                        }}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </Field>
            </div>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{
              margin: '0 0 18px',
              fontSize: '0.95rem',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              color: 'var(--foreground)',
            }}>
              Health and academics
            </h2>
            <div className="form-grid-2">
              <SliderField label="Sleep duration (hrs)" min={3} max={10} step={0.5} value={form.sleep_duration} onChange={set('sleep_duration')} />
              <SliderField label="Sleep quality (1 to 5)" min={1} max={5} value={form.sleep_quality} onChange={set('sleep_quality')} />
              <SliderField label="Perceived stress (0 to 40)" min={0} max={40} step={0.5} value={form.stress_score} onChange={set('stress_score')} />
              <SliderField label="Mental health index (0 to 100)" min={0} max={100} value={form.mental_health} onChange={set('mental_health')} />
              <div style={{ gridColumn: '1/-1' }}>
                <SliderField label="GPA (0.0 to 4.0)" min={0} max={4} step={0.01} value={form.gpa} onChange={set('gpa')} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              className="btn-primary"
              onClick={handlePredict}
              disabled={loading}
              style={{ padding: '12px 26px', justifyContent: 'center' }}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Predicting...
                </>
              ) : (
                <>
                  Predict impact <ArrowUpRight size={16} />
                </>
              )}
            </button>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)' }}>
              Powered by gradient boosting classifier
            </span>
          </div>

          {error && (
            <div className="card" style={{
              color: 'var(--status-bad)',
              fontSize: '0.85rem',
              padding: '12px 16px',
              borderColor: 'color-mix(in srgb, var(--status-bad) 45%, transparent)',
            }}>
              Prediction failed: {error}
            </div>
          )}
        </div>

        {/* Result panel */}
        <div style={{ position: 'sticky', top: 28 }}>
          {!result && !loading && (
            <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
              <div style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                fontSize: '1rem',
                color: 'var(--foreground)',
                marginBottom: 8,
              }}>
                Ready when you are
              </div>
              <div style={{ color: 'var(--muted-foreground)', fontSize: '0.88rem', lineHeight: 1.55 }}>
                Adjust the student profile on the left and click Predict impact to view class probabilities and top drivers.
              </div>
            </div>
          )}

          {loading && (
            <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
              <div className="spinner" style={{ width: 28, height: 28, margin: '0 auto 14px', color: 'var(--highlight)' }} />
              <div style={{ color: 'var(--muted-foreground)', fontSize: '0.88rem' }}>
                Running prediction...
              </div>
            </div>
          )}

          {result && meta && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card" style={{ padding: '28px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)' }}>
                    Predicted outcome
                  </span>
                  <span className={meta.badge}>
                    {(result.confidence * 100).toFixed(1)}% confidence
                  </span>
                </div>
                <div style={{
                  fontSize: '1.8rem',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: meta.color,
                  marginBottom: 8,
                }}>
                  {result.prediction} impact
                </div>
                <p style={{ color: 'var(--muted-foreground)', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
                  {meta.desc}
                </p>
              </div>

              <div className="card" style={{ padding: 24 }}>
                <h3 style={{
                  margin: '0 0 16px',
                  fontSize: '0.9rem',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 600,
                  color: 'var(--foreground)',
                }}>
                  Class probabilities
                </h3>
                {Object.entries(result.probabilities)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cls, prob]) => (
                    <ConfBar
                      key={cls}
                      label={cls}
                      value={prob}
                      color={CLASS_META[cls]?.color || 'var(--foreground)'}
                    />
                  ))}
              </div>

              <div className="card" style={{ padding: 24 }}>
                <h3 style={{
                  margin: '0 0 16px',
                  fontSize: '0.9rem',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 600,
                  color: 'var(--foreground)',
                }}>
                  Top model features
                </h3>
                {result.top_features.map((f, i) => (
                  <div key={f.feature} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--muted-foreground)',
                      minWidth: 22,
                    }}>
                      0{i + 1}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.82rem', color: 'var(--foreground)', marginBottom: 4 }}>
                        {f.feature.replace(/_/g, ' ')}
                      </div>
                      <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)', borderRadius: 4, height: 4 }}>
                        <div style={{
                          width: `${(f.importance / result.top_features[0].importance) * 100}%`,
                          height: '100%',
                          borderRadius: 3,
                          background: 'var(--highlight)',
                        }} />
                      </div>
                    </div>
                    <span style={{
                      fontSize: '0.78rem',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--muted-foreground)',
                      minWidth: 44,
                      textAlign: 'right',
                    }}>
                      {(f.importance * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
