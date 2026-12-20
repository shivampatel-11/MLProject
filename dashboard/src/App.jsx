// src/App.jsx
import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Overview from './pages/Overview'
import ModelPerformance from './pages/ModelPerformance'
import PredictionStudio from './pages/PredictionStudio'
import ModelInsights from './pages/ModelInsights'

export default function App() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1, padding: '32px 36px', minWidth: 0, overflowY: 'auto' }}>
        <Routes>
          <Route path="/"            element={<Overview />}         />
          <Route path="/performance" element={<ModelPerformance />} />
          <Route path="/predict"     element={<PredictionStudio />} />
          <Route path="/insights"    element={<ModelInsights />}    />
        </Routes>
      </main>
    </div>
  )
}
