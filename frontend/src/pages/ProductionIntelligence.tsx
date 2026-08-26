import { useEffect, useState, useMemo } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { loadTestPredictions, type PredictionRow } from '@/lib/data'
import { formatTonnes, formatPct, parseMonthKey } from '@/lib/utils'
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine, ScatterChart, Scatter, ZAxis, Legend,
} from 'recharts'

type Region = 'All' | 'Balaghat' | 'Bhandara'

// --- Custom tooltip ---
function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#21262f] border border-[#2a3142] rounded p-2.5 text-xs shadow-xl max-w-[220px]">
      <div className="font-semibold text-foreground mb-1.5">{label}</div>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 py-0.5">
          <span style={{ color: p.color }}>●</span>
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium tabular-nums text-foreground">
            {typeof p.value === 'number' ? p.value.toLocaleString('en-IN') : p.value} t
          </span>
        </div>
      ))}
    </div>
  )
}

const SCENARIO_GROUPS: Record<string, string[]> = {
  'Normal': ['NORMAL'],
  'Rain Disruption': ['LIGHT_RAIN', 'MODERATE_RAIN', 'HIGH_RAIN', 'EXTREME_RAIN'],
  'Equipment Issues': ['LOW_DOWNTIME', 'MODERATE_DOWNTIME', 'HIGH_DOWNTIME', 'EQUIPMENT_FAILURE'],
  'Blasting Delays': ['LIGHT_BLASTING_DELAY', 'MODERATE_BLASTING_DELAY', 'HIGH_BLASTING_DELAY'],
  'Combined': ['RAIN_AND_DOWNTIME', 'RAIN_AND_BLASTING', 'DOWNTIME_AND_BLASTING', 'TRIPLE_DISRUPTION'],
  'Optimized': ['EQUIPMENT_REDEPLOYMENT', 'BLASTING_OPTIMIZED', 'FULL_OPTIMIZATION', 'MAINTENANCE_OPTIMIZED'],
}

export function ProductionIntelligence() {
  const [rows, setRows] = useState<PredictionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [region, setRegion] = useState<Region>('All')
  const [scenarioGroup, setScenarioGroup] = useState<string>('Normal')

  useEffect(() => {
    loadTestPredictions()
      .then(data => { setRows(data); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  const selectedScenarios = SCENARIO_GROUPS[scenarioGroup] || ['NORMAL']

  const filtered = useMemo(() => {
    return rows.filter(r =>
      (region === 'All' || r.region === region) &&
      selectedScenarios.includes(r.scenario_type)
    )
  }, [rows, region, scenarioGroup])

  // Group by date for trend
  const trendData = useMemo(() => {
    const byDate: Record<string, { actual: number[]; predicted: number[]; target: number; shortfall: number[] }> = {}
    filtered.forEach(r => {
      if (!byDate[r.date]) byDate[r.date] = { actual: [], predicted: [], target: r.production_target_tonnes, shortfall: [] }
      byDate[r.date].actual.push(r.actual_production_tonnes)
      byDate[r.date].predicted.push(r.predicted_production_tonnes)
      byDate[r.date].shortfall.push(r.predicted_shortfall_tonnes)
    })
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => {
        const avg = (arr: number[]) => arr.reduce((s, x) => s + x, 0) / arr.length
        return {
          label: parseMonthKey(date),
          actual: Math.round(avg(v.actual)),
          predicted: Math.round(avg(v.predicted)),
          target: Math.round(v.target),
          shortfall: Math.round(avg(v.shortfall)),
        }
      })
  }, [filtered])

  // KPIs
  const avgActual = trendData.length ? trendData.reduce((s, r) => s + r.actual, 0) / trendData.length : 0
  const avgPredicted = trendData.length ? trendData.reduce((s, r) => s + r.predicted, 0) / trendData.length : 0
  const avgTarget = trendData.length ? trendData[0].target : 61000
  const avgShortfall = avgTarget - avgPredicted
  const avgShortfallPct = (avgShortfall / avgTarget) * 100
  const riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' = avgShortfallPct > 10 ? 'HIGH' : avgShortfallPct > 5 ? 'MEDIUM' : 'LOW'

  // Scenario comparison
  const scenarioComparison = useMemo(() => {
    return Object.entries(SCENARIO_GROUPS).map(([group, scenarios]) => {
      const groupRows = rows.filter(r =>
        (region === 'All' || r.region === region) &&
        scenarios.includes(r.scenario_type)
      )
      if (!groupRows.length) return null
      const avgShort = groupRows.reduce((s, r) => s + r.predicted_shortfall_pct, 0) / groupRows.length
      return { group, avgShortfallPct: Math.round(avgShort * 10) / 10 }
    }).filter(Boolean) as { group: string; avgShortfallPct: number }[]
  }, [rows, region])

  // Error scatter data (model accuracy)
  const errorData = useMemo(() => {
    return filtered.slice(0, 100).map(r => ({
      actual: Math.round(r.actual_production_tonnes),
      predicted: Math.round(r.predicted_production_tonnes),
      error: Math.abs(r.prediction_error_tonnes),
    }))
  }, [filtered])

  if (loading) return <LoadingState message="Loading production intelligence data…" />
  if (error) return <ErrorState message={error} />

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-foreground">Production Intelligence</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            CatBoost forecast model · R² 0.983 · Testing period Apr 2022 – Mar 2023 · {rows.length} predictions
          </p>
        </div>
        <RiskBadge level={riskLevel} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs text-muted-foreground">Region:</span>
        {(['All', 'Balaghat', 'Bhandara'] as Region[]).map(r => (
          <button
            key={r}
            onClick={() => setRegion(r)}
            className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
              region === r
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
            }`}
          >
            {r}
          </button>
        ))}
        <span className="text-xs text-muted-foreground ml-3">Scenario:</span>
        {Object.keys(SCENARIO_GROUPS).map(g => (
          <button
            key={g}
            onClick={() => setScenarioGroup(g)}
            className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
              scenarioGroup === g
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Avg Actual" value={formatTonnes(avgActual)} accent="blue" />
        <StatCard label="AI Predicted" value={formatTonnes(avgPredicted)} accent="amber" />
        <StatCard
          label="Predicted Shortfall"
          value={formatTonnes(Math.abs(avgShortfall))}
          sub={formatPct(Math.abs(avgShortfallPct))}
          accent={avgShortfallPct > 10 ? 'red' : 'amber'}
        />
        <StatCard
          label="Records Shown"
          value={filtered.length}
          sub={`${region} · ${scenarioGroup}`}
          accent="default"
        />
      </div>

      {/* Main trend chart */}
      <ChartContainer
        title="Actual vs Predicted vs Target Production"
        subtitle={`Monthly average · ${region} · ${scenarioGroup} scenarios · tonnes`}
        height="h-72"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={trendData} margin={{ top: 5, right: 15, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false}
              tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<ChartTip />} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8' }} iconType="circle" iconSize={8} />
            <ReferenceLine y={avgTarget} stroke="#4b5563" strokeDasharray="4 2" label={{ value: 'Target', fill: '#5a6478', fontSize: 10, position: 'insideTopRight' }} />
            <Bar dataKey="actual" name="Actual" fill="#60a5fa" fillOpacity={0.8} radius={[2, 2, 0, 0]} maxBarSize={20} />
            <Line type="monotone" dataKey="predicted" name="Predicted" stroke="#f59e0b" strokeWidth={2} dot={false} strokeDasharray="5 2" />
            <Line type="monotone" dataKey="shortfall" name="Shortfall" stroke="#ef4444" strokeWidth={1.5} dot={false} strokeDasharray="2 3" />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartContainer>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Scenario comparison */}
        <ChartContainer
          title="Shortfall by Scenario Group"
          subtitle="Average predicted shortfall % across all months"
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              layout="vertical"
              data={scenarioComparison}
              margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
            >
              <XAxis type="number" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} unit="%" domain={[0, 'auto']} />
              <YAxis type="category" dataKey="group" tick={{ fill: '#8b95a8', fontSize: 10 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip
                contentStyle={{ background: '#21262f', border: '1px solid #2a3142', borderRadius: 4, fontSize: 11 }}
                formatter={(v: number) => [`${v.toFixed(1)}%`, 'Avg Shortfall']}
              />
              <Bar
                dataKey="avgShortfallPct"
                fill="#f59e0b"
                radius={[0, 3, 3, 0]}
                maxBarSize={14}
                label={{ position: 'right', fill: '#8b95a8', fontSize: 10, formatter: (v: number) => `${v.toFixed(1)}%` }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Model accuracy scatter */}
        <ChartContainer
          title="Model Accuracy — Actual vs Predicted"
          subtitle="Sample of 100 predictions · closer to diagonal = better"
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
              <XAxis
                type="number" dataKey="actual" name="Actual"
                tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                label={{ value: 'Actual (t)', fill: '#5a6478', fontSize: 10, position: 'insideBottom', offset: -5 }}
              />
              <YAxis
                type="number" dataKey="predicted" name="Predicted"
                tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
              />
              <ZAxis type="number" dataKey="error" range={[20, 80]} />
              <Tooltip
                contentStyle={{ background: '#21262f', border: '1px solid #2a3142', borderRadius: 4, fontSize: 11 }}
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(v: number, name: string) => [`${v.toLocaleString('en-IN')} t`, name]}
              />
              <Scatter data={errorData} fill="#f59e0b" fillOpacity={0.6} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Model metrics */}
      <div className="card-panel p-4">
        <div className="text-xs font-semibold text-foreground mb-3 uppercase tracking-widest">Production Forecast Model — CatBoostRegressor</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { label: 'Model', val: 'CatBoost' },
            { label: 'R² Score', val: '0.9831', color: 'text-green-400' },
            { label: 'MAE', val: '968.69 t', color: 'text-amber-400' },
            { label: 'RMSE', val: '1,282.64 t', color: 'text-amber-400' },
            { label: 'Training Period', val: 'Apr 2018 – Mar 2022' },
            { label: 'Testing Period', val: 'Apr 2022 – Mar 2023' },
          ].map(({ label, val, color }) => (
            <div key={label} className="bg-[#252b38] rounded p-2.5">
              <div className="text-[10px] text-muted-foreground mb-0.5">{label}</div>
              <div className={`text-sm font-semibold ${color ?? 'text-foreground'}`}>{val}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
