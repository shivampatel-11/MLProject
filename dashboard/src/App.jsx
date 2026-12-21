// src/App.jsx
import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Overview from './pages/Overview'
import DatasetExplorer from './pages/DatasetExplorer'
import ModelPerformance from './pages/ModelPerformance'
import PredictionStudio from './pages/PredictionStudio'
import ModelInsights from './pages/ModelInsights'

export default function App() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1, padding: '32px 36px', minWidth: 0, overflowY: 'auto' }}>
        <Routes>
          <Route path="/"            element={<PredictionStudio />} />
          <Route path="/predict"     element={<PredictionStudio />} />
          <Route path="/dataset"     element={<DatasetExplorer />}  />
          <Route path="/performance" element={<ModelPerformance />} />
          <Route path="/insights"    element={<ModelInsights />}    />
          <Route path="/overview"    element={<Overview />}         />
        </Routes>
      </main>
    </div>
  )
}
