import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { DashboardProvider } from '@/context/DashboardContext'
import { CommandCenter } from '@/pages/CommandCenter'
import { ReserveIntelligence } from '@/pages/ReserveIntelligence'
import { ProductionIntelligence } from '@/pages/ProductionIntelligence'
import { RiskWeather } from '@/pages/RiskWeather'
import { Operations } from '@/pages/Operations'
import { AIActionCenter } from '@/pages/AIActionCenter'
import { WhatIfSimulator } from '@/pages/WhatIfSimulator'
import { ModelIntelligence } from '@/pages/ModelIntelligence'

export default function App() {
  return (
    <BrowserRouter>
      <DashboardProvider>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/command-center" replace />} />
            <Route path="command-center" element={<CommandCenter />} />
            <Route path="reserve" element={<ReserveIntelligence />} />
            <Route path="reserve-intelligence" element={<ReserveIntelligence />} />
            <Route path="production" element={<ProductionIntelligence />} />
            <Route path="risk-weather" element={<RiskWeather />} />
            <Route path="operations" element={<Operations />} />
            <Route path="ai-action" element={<AIActionCenter />} />
            <Route path="simulator" element={<WhatIfSimulator />} />
            <Route path="models" element={<ModelIntelligence />} />
          </Route>
        </Routes>
      </DashboardProvider>
    </BrowserRouter>
  )
}
