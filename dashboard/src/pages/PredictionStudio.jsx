// src/pages/PredictionStudio.jsx
import { useState } from 'react'
import { api } from '../api'
import { Zap, ChevronDown } from 'lucide-react'

const PLATFORMS   = ['Instagram','TikTok','YouTube','Snapchat','LinkedIn','Reddit','X (Twitter)']
const DEVICES     = ['Smartphone','Laptop/PC','Tablet']
const GENDERS     = ['Female','Male','Non-Binary','Prefer not to say']
const SCF_OPTIONS = ['Never','Rarely','Sometimes','Frequently','Always']
const AL_OPTIONS  = ['High School','Undergraduate','Graduate','Postgraduate']

const CLASS_META = {
  Beneficial: { color: '#10B981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', emoji: '✅', desc: 'Social media is having a positive effect on academic and personal life.' },
  Neutral:    { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', emoji: '⚖️', desc: 'Social media has a balanced, mixed effect.' },
  Negative:   { color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  border: 'rgba(239,68,68,0.3)',  emoji: '⚠️', desc: 'Social media is having a negative impact on well-being and academics.' },
}

function Field({ label, children }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600,
                      color: '#94A3B8', marginBottom: 6, textTransform: 'uppercase',
                      letterSpacing: '0.05em' }}>{label}</label>
      {children}
    </div>
  )
}

function SliderField({ label, min, max, step=1, value, onChange, unit='' }) {
  return (
    <Field label={label}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          style={{ flex: 1, accentColor: '#3B82F6' }} />
        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#F1F5F9',
                       minWidth: 42, textAlign: 'right' }}>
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
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: '0.82rem', color: '#94A3B8' }}>{label}</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color }}>{(value * 100).toFixed(1)}%</span>
      </div>
      <div style={{ background: '#1e2d4a', borderRadius: 4, height: 8 }}>
        <div style={{ width: `${value * 100}%`, height: '100%', borderRadius: 4,
                      background: color, transition: 'width 0.5s ease' }} />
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
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#F1F5F9' }}>Prediction Studio</h1>
        <p style={{ color: '#64748B', margin: '6px 0 0', fontSize: '0.9rem' }}>
          Enter student profile to predict social media impact
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
        {/* Input form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Demographics */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '0.9rem', fontWeight: 700, color: '#3B82F6',
                         textTransform: 'uppercase', letterSpacing: '0.08em' }}>Demographics</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <SliderField label="Age" min={13} max={35} value={form.age} onChange={set('age')} />
              <SelectField label="Gender" options={GENDERS} value={form.gender} onChange={set('gender')} />
              <div style={{ gridColumn: '1/-1' }}>
                <SelectField label="Academic Level" options={AL_OPTIONS} value={form.academic_level} onChange={set('academic_level')} />
              </div>
            </div>
          </div>

          {/* Social Media */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '0.9rem', fontWeight: 700, color: '#8B5CF6',
                         textTransform: 'uppercase', letterSpacing: '0.08em' }}>Social Media Usage</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <SelectField label="Primary Platform" options={PLATFORMS} value={form.platform} onChange={set('platform')} />
              <SelectField label="Device Type" options={DEVICES} value={form.device} onChange={set('device')} />
              <SliderField label="Daily Usage (hrs)" min={0} max={15} step={0.5} value={form.daily_usage} onChange={set('daily_usage')} />
              <SliderField label="Weekend Extra (hrs)" min={0} max={8} step={0.5} value={form.weekend_extra} onChange={set('weekend_extra')} />
              <SelectField label="Social Comparison Freq." options={SCF_OPTIONS} value={form.scf} onChange={set('scf')} />
              <Field label="Late Night Usage">
                <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
                  {['Yes','No'].map(opt => (
                    <button key={opt} onClick={() => set('late_night')(opt === 'Yes')}
                      style={{
                        flex: 1, padding: '8px', borderRadius: 8, border: '1px solid',
                        borderColor: (form.late_night === (opt === 'Yes')) ? '#3B82F6' : '#1e2d4a',
                        background: (form.late_night === (opt === 'Yes')) ? 'rgba(59,130,246,0.15)' : 'transparent',
                        color: (form.late_night === (opt === 'Yes')) ? '#60A5FA' : '#94A3B8',
                        fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
                      }}>{opt}</button>
                  ))}
                </div>
              </Field>
            </div>
          </div>

          {/* Health & Academics */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '0.9rem', fontWeight: 700, color: '#06B6D4',
                         textTransform: 'uppercase', letterSpacing: '0.08em' }}>Health & Academics</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <SliderField label="Sleep Duration (hrs)" min={3} max={10} step={0.5} value={form.sleep_duration} onChange={set('sleep_duration')} />
              <SliderField label="Sleep Quality (1–5)" min={1} max={5} value={form.sleep_quality} onChange={set('sleep_quality')} />
              <SliderField label="Perceived Stress (0–40)" min={0} max={40} step={0.5} value={form.stress_score} onChange={set('stress_score')} />
              <SliderField label="Mental Health Index (0–100)" min={0} max={100} value={form.mental_health} onChange={set('mental_health')} />
              <div style={{ gridColumn: '1/-1' }}>
                <SliderField label="GPA (0.0–4.0)" min={0} max={4} step={0.01} value={form.gpa} onChange={set('gpa')} />
              </div>
            </div>
          </div>

          <button className="btn-primary" onClick={handlePredict} disabled={loading}
            style={{ padding: '14px', fontSize: '1rem', justifyContent: 'center' }}>
            {loading ? <><span className="spinner" /> Predicting…</> : <><Zap size={18} /> Predict Impact</>}
          </button>
          {error && (
            <div style={{ color: '#F87171', fontSize: '0.85rem', padding: '12px 16px',
                          background: 'rgba(239,68,68,0.08)', borderRadius: 8,
                          border: '1px solid rgba(239,68,68,0.2)' }}>
              ⚠️ {error}
            </div>
          )}
        </div>

        {/* Result panel */}
        <div>
          {!result && !loading && (
            <div className="card" style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: 16 }}>🎯</div>
              <div style={{ color: '#64748B', fontSize: '0.95rem' }}>
                Fill in the student profile and click<br /><b style={{ color: '#94A3B8' }}>Predict Impact</b> to see results
              </div>
            </div>
          )}

          {loading && (
            <div className="card" style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div className="spinner" style={{ width: 36, height: 36, margin: '0 auto 16px' }} />
              <div style={{ color: '#64748B' }}>Running prediction…</div>
            </div>
          )}

          {result && meta && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Result banner */}
              <div style={{
                background: meta.bg, border: `2px solid ${meta.border}`,
                borderRadius: 16, padding: '32px 24px', textAlign: 'center',
                position: 'relative', overflow: 'hidden',
              }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                              background: `linear-gradient(90deg,${meta.color},transparent)` }} />
                <div style={{ fontSize: '3rem', marginBottom: 8 }}>{meta.emoji}</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: meta.color, marginBottom: 8 }}>
                  {result.prediction} Impact
                </div>
                <div style={{ color: '#94A3B8', fontSize: '0.9rem', marginBottom: 16 }}>{meta.desc}</div>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: 'rgba(255,255,255,0.05)', borderRadius: 999,
                  padding: '6px 18px', fontSize: '0.9rem', fontWeight: 700, color: meta.color,
                }}>
                  Confidence: {(result.confidence * 100).toFixed(1)}%
                </div>
              </div>

              {/* Probability breakdown */}
              <div className="card" style={{ padding: 24 }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '0.9rem', fontWeight: 700, color: '#F1F5F9' }}>
                  Class Probabilities
                </h3>
                {Object.entries(result.probabilities)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cls, prob]) => (
                    <ConfBar key={cls} label={cls} value={prob}
                      color={CLASS_META[cls]?.color || '#3B82F6'} />
                  ))}
              </div>

              {/* Top features */}
              <div className="card" style={{ padding: 24 }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '0.9rem', fontWeight: 700, color: '#F1F5F9' }}>
                  Top Influential Features
                </h3>
                {result.top_features.map((f, i) => (
                  <div key={f.feature} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: 6,
                      background: 'rgba(59,130,246,0.15)', color: '#60A5FA',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.72rem', fontWeight: 800, flexShrink: 0,
                    }}>#{i + 1}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.82rem', color: '#94A3B8', marginBottom: 3 }}>
                        {f.feature.replace(/_/g, ' ')}
                      </div>
                      <div style={{ background: '#1e2d4a', borderRadius: 4, height: 4 }}>
                        <div style={{
                          width: `${(f.importance / result.top_features[0].importance) * 100}%`,
                          height: '100%', borderRadius: 4,
                          background: 'linear-gradient(90deg,#3B82F6,#8B5CF6)',
                        }} />
                      </div>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: '#64748B', minWidth: 48, textAlign: 'right' }}>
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
