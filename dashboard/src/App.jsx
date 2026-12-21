// src/App.jsx
import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { api } from './api'
import Sidebar from './components/Sidebar'
import Overview from './pages/Overview'
import ModelPerformance from './pages/ModelPerformance'
import PredictionStudio from './pages/PredictionStudio'
import ModelInsights from './pages/ModelInsights'

export default function App() {
  // Wake Render free-tier backend while user fills out the form
  useEffect(() => {
    api.health().catch(() => {})
  }, [])

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main className="main-content">
        <div className="page-wrap">
          <Routes>
            <Route path="/"            element={<PredictionStudio />} />
            <Route path="/predict"     element={<PredictionStudio />} />
            <Route path="/performance" element={<ModelPerformance />} />
            <Route path="/insights"    element={<ModelInsights />}    />
            <Route path="/overview"    element={<Overview />}         />
          </Routes>
        </div>
      </main>
    </div>
  )
}
