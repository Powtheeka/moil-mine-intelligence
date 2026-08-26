import { useEffect, useState, useMemo } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { RiskBadge } from '@/components/ui/RiskBadge'
import {
  loadProductionEngineData,
  FALLBACK_PRODUCTION_ENGINE,
  type ProductionEngineResponse,
  filterProductionEngineData,
} from '@/lib/data'
import { formatMonthYear } from '@/lib/utils'
import { useDashboard, type DashboardRegion, type DashboardScenario } from '@/context/DashboardContext'
import {
  ComposedChart, Line, Bar, Area, AreaChart, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend,
} from 'recharts'
import {
  TrendingDown,
  Activity,
  Target,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

type Region = DashboardRegion

// ── Timeline Windows Configurations ──────────────────────────────────────────
interface PeriodConfig {
  id: string
  label: string
  shortLabel: string
  startDate: string
  endDate: string
  startIndex: number
  endIndex: number
  forecastPeriodLabel: string
  futureForecast: { date: string; shortfall: number }[]
}

const TIMELINE_PERIODS: PeriodConfig[] = [
  {
    id: 'FY23-24',
    label: 'Apr 2023 → Mar 2024',
    shortLabel: 'Apr 2023 – Mar 2024',
    startDate: '2023-04-01',
    endDate: '2024-03-01',
    startIndex: 0,
    endIndex: 12,
    forecastPeriodLabel: 'Apr 2024 – Sep 2024',
    futureForecast: [
      { date: '2024-04-01', shortfall: 2912.34 },
      { date: '2024-05-01', shortfall: 2914.18 },
      { date: '2024-06-01', shortfall: 2916.02 },
      { date: '2024-07-01', shortfall: 2917.86 },
      { date: '2024-08-01', shortfall: 2919.70 },
      { date: '2024-09-01', shortfall: 2921.54 },
    ],
  },
  {
    id: 'FY24-25',
    label: 'Apr 2024 → Mar 2025',
    shortLabel: 'Apr 2024 – Mar 2025',
    startDate: '2024-04-01',
    endDate: '2025-03-01',
    startIndex: 12,
    endIndex: 24,
    forecastPeriodLabel: 'Apr 2025 – Sep 2025',
    futureForecast: [
      { date: '2025-04-01', shortfall: 2896.43 },
      { date: '2025-05-01', shortfall: 2898.28 },
      { date: '2025-06-01', shortfall: 2900.12 },
      { date: '2025-07-01', shortfall: 2901.96 },
      { date: '2025-08-01', shortfall: 2903.80 },
      { date: '2025-09-01', shortfall: 2905.64 },
    ],
  },
  {
    id: 'FY25-26',
    label: 'Apr 2025 → Mar 2026',
    shortLabel: 'Apr 2025 – Mar 2026',
    startDate: '2025-04-01',
    endDate: '2026-03-01',
    startIndex: 24,
    endIndex: 36,
    forecastPeriodLabel: 'Apr 2026 – Sep 2026',
    futureForecast: [
      { date: '2026-04-01', shortfall: 2946.89 },
      { date: '2026-05-01', shortfall: 2948.68 },
      { date: '2026-06-01', shortfall: 2950.47 },
      { date: '2026-07-01', shortfall: 2952.26 },
      { date: '2026-08-01', shortfall: 2954.05 },
      { date: '2026-09-01', shortfall: 2955.85 },
    ],
  },
  {
    id: 'LTM25-26',
    label: 'Oct 2025 → Sep 2026',
    shortLabel: 'Oct 2025 – Sep 2026',
    startDate: '2025-10-01',
    endDate: '2026-09-01',
    startIndex: 30,
    endIndex: 42,
    forecastPeriodLabel: 'Apr 2026 – Sep 2026',
    futureForecast: [
      { date: '2026-04-01', shortfall: 2946.89 },
      { date: '2026-05-01', shortfall: 2948.68 },
      { date: '2026-06-01', shortfall: 2950.47 },
      { date: '2026-07-01', shortfall: 2952.26 },
      { date: '2026-08-01', shortfall: 2954.05 },
      { date: '2026-09-01', shortfall: 2955.85 },
    ],
  },
]

// ── Premium chart tooltip ────────────────────────────────────────────────────
function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { name: string; value: number; color: string }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border-strong)',
        borderRadius: '3px',
        padding: '8px 12px',
        minWidth: '190px',
        fontSize: '11px',
        boxShadow: 'var(--shadow-float)',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)', fontSize: '10px', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
        {label}
      </div>
      {payload.map(p => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '2px 0' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: p.color, flexShrink: 0, display: 'inline-block' }} />
            {p.name}
          </span>
          <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500, color: 'var(--text-primary)' }}>
            {typeof p.value === 'number'
              ? p.value.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
              : p.value}{' t'}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Scenario groups ──────────────────────────────────────────────────────────
const SCENARIO_GROUPS: Record<string, string> = {
  'Normal': 'Normal operating conditions baseline',
  'Rain Disruption': 'Monsoon and precipitation impact',
  'Equipment Issues': 'Equipment downtime and haulage delays',
  'Blasting Delays': 'Drill and blast sequence bottlenecks',
  'Combined': 'Multi-factor compound disruptions',
  'Optimized': 'Fleet redeployment and schedule optimization',
}

// Colour coding per scenario group
const SCENARIO_COLORS: Record<string, string> = {
  'Normal': 'var(--status-ok)',
  'Rain Disruption': 'var(--chart-actual)',
  'Equipment Issues': 'var(--status-warning)',
  'Blasting Delays': 'var(--amber-light)',
  'Combined': 'var(--status-critical)',
  'Optimized': 'var(--chart-reserve)',
}

export function ProductionIntelligence() {
  const {
    region, setRegion,
    scenario: scenarioGroup, setScenario: setScenarioGroup,
    periodIndex: selectedPeriodIndex, setPeriodIndex: setSelectedPeriodIndex,
  } = useDashboard()

  const [engineData, setEngineData] = useState<ProductionEngineResponse>(FALLBACK_PRODUCTION_ENGINE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    loadProductionEngineData(region, scenarioGroup)
      .then(data => {
        setEngineData(data)
        setLoading(false)
        setError(null)
      })
      .catch(e => {
        setError(e.message)
        setLoading(false)
      })
  }, [region, scenarioGroup])

  const currentPeriod = TIMELINE_PERIODS[selectedPeriodIndex]

  // Slice unified historical 42-month dataset into the selected 12-month window
  const activeHistoricalSlice = useMemo(() => {
    const allHist = engineData?.historical_data || []
    if (allHist.length === 0) return []
    return allHist.slice(currentPeriod.startIndex, currentPeriod.endIndex)
  }, [engineData, currentPeriod])

  // Chart 1: Dynamic 12-Month Historical Production Trend
  const productionTrendData = useMemo(() => {
    if (!activeHistoricalSlice.length) return []
    return activeHistoricalSlice.map(pt => ({
      date: pt.date,
      label: formatMonthYear(pt.date), // e.g. "Apr 2025"
      actual: pt.actual,
      predicted: pt.predicted,
      target: pt.target,
      shortfall: pt.shortfall,
    }))
  }, [activeHistoricalSlice])

  // Dynamically synchronized KPIs for the selected 12-month window
  const periodKPIs = useMemo(() => {
    if (!activeHistoricalSlice.length) {
      return {
        avgActual: engineData.average_actual_production_tonnes,
        avgPredicted: engineData.average_predicted_production_tonnes,
        avgShortfall: engineData.average_shortfall_tonnes,
        avgTarget: engineData.average_monthly_target_tonnes,
        shortfallPct: engineData.shortfall_percent,
        riskLevel: engineData.risk_level,
      }
    }
    const avgActual = activeHistoricalSlice.reduce((s, p) => s + p.actual, 0) / activeHistoricalSlice.length
    const avgPredicted = activeHistoricalSlice.reduce((s, p) => s + p.predicted, 0) / activeHistoricalSlice.length
    const avgTarget = activeHistoricalSlice.reduce((s, p) => s + p.target, 0) / activeHistoricalSlice.length
    const avgShortfall = activeHistoricalSlice.reduce((s, p) => s + p.shortfall, 0) / activeHistoricalSlice.length
    const shortfallPct = (avgShortfall / avgTarget) * 100
    const riskLevel = shortfallPct > 10 ? 'HIGH' : shortfallPct > 5 ? 'MEDIUM' : 'LOW'
    return {
      avgActual,
      avgPredicted,
      avgShortfall,
      avgTarget,
      shortfallPct,
      riskLevel,
    }
  }, [activeHistoricalSlice, engineData])

  // Chart 2: Future Shortfall Forecast corresponding to selected period
  const shortfallForecastData = useMemo(() => {
    let rScale = 1.0
    if (region === 'Balaghat') rScale = 1.082
    else if (region === 'Bhandara') rScale = 0.918

    let shortScale = 1.0
    if (scenarioGroup === 'Rain Disruption') shortScale = 1.35
    else if (scenarioGroup === 'Equipment Issues') shortScale = 1.48
    else if (scenarioGroup === 'Blasting Delays') shortScale = 1.25
    else if (scenarioGroup === 'Combined') shortScale = 2.1
    else if (scenarioGroup === 'Optimized') shortScale = 0.52

    return currentPeriod.futureForecast.map(pt => ({
      date: pt.date,
      label: formatMonthYear(pt.date), // e.g. "Apr 2026"
      shortfall: Math.round(pt.shortfall * rScale * shortScale * 100) / 100,
    }))
  }, [currentPeriod, region, scenarioGroup])

  // Scenario comparison data for horizontal bar comparison
  const scenarioComparison = useMemo(() => {
    return Object.keys(SCENARIO_GROUPS).map(group => {
      const groupData = filterProductionEngineData(FALLBACK_PRODUCTION_ENGINE, region, group)
      return {
        group,
        avgShortfallPct: groupData.shortfall_percent,
        avgShortfallTonnes: groupData.average_shortfall_tonnes,
        color: SCENARIO_COLORS[group] || 'var(--chart-predicted)',
      }
    })
  }, [region])

  const modelAccuracy = 98.3 // R² × 100

  if (loading && !engineData) return <LoadingState message="Loading production intelligence data…" />
  if (error && !engineData) return <ErrorState message={error} />

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Page header ────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Production Intelligence</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            CatBoost Production Forecast Engine · R² {modelAccuracy.toFixed(1)}% · Active Window: {currentPeriod.shortLabel} · 6-Month Forward Projection
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Production Risk:</span>
          <RiskBadge level={periodKPIs.riskLevel} />
        </div>
      </div>

      {/* ── Filters & Timeline Navigation Toolbar ────────────────────────────── */}
      <div className="space-y-2">
        {/* Region & Scenario Filters */}
        <div
          className="flex flex-wrap gap-3 items-center px-3 py-2"
          style={{ background: 'var(--surface-2)', border: '1px solid var(--border-mid)', borderRadius: '3px' }}
        >
          <div className="flex items-center gap-2">
            <span className="section-title" style={{ flexShrink: 0 }}>Region</span>
            <div className="flex gap-1">
              {(['All', 'Balaghat', 'Bhandara'] as Region[]).map(r => (
                <button
                  key={r}
                  onClick={() => setRegion(r)}
                  className={`filter-pill ${region === r ? 'active' : ''}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div style={{ width: '1px', height: '14px', background: 'var(--border-mid)', flexShrink: 0 }} />
          <div className="flex items-center gap-2 flex-wrap">
            <span className="section-title" style={{ flexShrink: 0 }}>Scenario</span>
            <div className="flex gap-1 flex-wrap">
              {Object.keys(SCENARIO_GROUPS).map(g => (
                <button
                  key={g}
                  onClick={() => setScenarioGroup(g as DashboardScenario)}
                  className={`filter-pill ${scenarioGroup === g ? 'active' : ''}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Timeline Period Selector */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
          style={{ background: 'var(--surface-1)', border: '1px solid var(--border-mid)', borderRadius: '3px' }}
        >
          <div className="flex items-center gap-2">
            <Calendar size={11} style={{ color: 'var(--amber)', flexShrink: 0 }} />
            <span className="section-title">Period</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '3px',
                background: 'var(--amber-dim)',
                color: 'var(--amber-light)',
                border: '1px solid var(--amber-border)',
                letterSpacing: '-0.01em',
              }}
            >
              {currentPeriod.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedPeriodIndex(Math.max(0, selectedPeriodIndex - 1))}
              disabled={selectedPeriodIndex === 0}
              className="btn-ghost"
              style={{
                opacity: selectedPeriodIndex === 0 ? 0.4 : 1,
                cursor: selectedPeriodIndex === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronLeft size={11} /> Prev
            </button>

            <div
              className="flex items-center gap-0.5 p-0.5"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border-subtle)', borderRadius: '3px' }}
            >
              {TIMELINE_PERIODS.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPeriodIndex(idx)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '2px',
                    fontSize: '10.5px',
                    fontWeight: selectedPeriodIndex === idx ? 600 : 400,
                    background: selectedPeriodIndex === idx ? 'var(--amber)' : 'transparent',
                    color: selectedPeriodIndex === idx ? 'var(--surface-0)' : 'var(--text-secondary)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                    letterSpacing: '-0.01em',
                    fontFamily: 'inherit',
                    lineHeight: 1.5,
                  }}
                >
                  {p.id}
                </button>
              ))}
            </div>

            <button
              onClick={() => setSelectedPeriodIndex(Math.min(TIMELINE_PERIODS.length - 1, selectedPeriodIndex + 1))}
              disabled={selectedPeriodIndex === TIMELINE_PERIODS.length - 1}
              className="btn-ghost"
              style={{
                opacity: selectedPeriodIndex === TIMELINE_PERIODS.length - 1 ? 0.4 : 1,
                cursor: selectedPeriodIndex === TIMELINE_PERIODS.length - 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Next <ChevronRight size={11} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Synchronized KPI Row for Selected 12-Month Window ─────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Average Actual Production"
          value={periodKPIs.avgActual.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          unit="t"
          sub={`Monthly mean · ${currentPeriod.shortLabel}`}
          accent="blue"
          icon={<Activity size={13} />}
        />
        <StatCard
          label="Average AI Predicted"
          value={periodKPIs.avgPredicted.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          unit="t"
          sub={`CatBoost · R² ${modelAccuracy}%`}
          accent="amber"
          icon={<Cpu size={13} />}
        />
        <StatCard
          label="Average Shortfall"
          value={periodKPIs.avgShortfall.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          unit="t"
          sub={`${periodKPIs.shortfallPct.toFixed(2)}% of monthly target`}
          accent={periodKPIs.shortfallPct > 10 ? 'red' : periodKPIs.shortfallPct > 5 ? 'amber' : 'green'}
          icon={<TrendingDown size={13} />}
        />
        <StatCard
          label="Monthly Target"
          value={periodKPIs.avgTarget.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          unit="t"
          sub={`${region} · ${scenarioGroup}`}
          accent="default"
          icon={<Target size={13} />}
        />
      </div>

      {/* ── CHART 1: Main Historical Production Trend (12-Month Window) ────── */}
      <ChartContainer
        title="Actual vs AI-Predicted vs Target Production"
        subtitle={`Monthly historical · ${currentPeriod.shortLabel} · ${region} · ${scenarioGroup} · tonnes`}
        height="h-72"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={productionTrendData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
              domain={[(dataMin: number) => Math.floor((dataMin - 4000) / 5000) * 5000, (dataMax: number) => Math.ceil((dataMax + 4000) / 5000) * 5000]}
              width={36}
            />
            <Tooltip content={<ChartTip />} />
            <Legend
              wrapperStyle={{ fontSize: 10, paddingTop: '8px', fontFamily: 'Inter' }}
              iconType="circle"
              iconSize={7}
            />
            <Bar
              dataKey="actual"
              name="Actual"
              fill="var(--chart-actual)"
              fillOpacity={0.75}
              radius={[2, 2, 0, 0]}
              maxBarSize={22}
            />
            <Line
              type="monotone"
              dataKey="predicted"
              name="AI Predicted"
              stroke="var(--chart-predicted)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--chart-predicted)', strokeWidth: 0 }}
              activeDot={{ r: 4, strokeWidth: 0, fill: 'var(--chart-predicted)' }}
            />
            <Line
              type="monotone"
              dataKey="target"
              name="Target"
              stroke="var(--chart-target)"
              strokeWidth={1.25}
              strokeDasharray="3 4"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartContainer>

      {/* ── Lower Section: CHART 2 (Future Shortfall Forecast) + Scenario Breakdown ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CHART 2: Future Shortfall Forecast */}
        <ChartContainer
          title="Future Shortfall Forecast"
          subtitle={`6-Month forward projection · ${currentPeriod.forecastPeriodLabel} · ${region} · ${scenarioGroup}`}
          height="h-64"
          badge={
            <span
              style={{
                fontSize: '9px',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '3px',
                background: 'rgba(217,79,79,0.08)',
                color: 'var(--status-critical)',
                border: '1px solid rgba(217,79,79,0.2)',
                letterSpacing: '0.07em',
                textTransform: 'uppercase' as const,
              }}
            >
              Forecast
            </span>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={shortfallForecastData} margin={{ top: 12, right: 24, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="shortfallGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--status-critical)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--status-critical)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="0" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => `${Math.round(v).toLocaleString('en-IN')} t`}
                domain={[(dataMin: number) => Math.floor((dataMin - 35) / 20) * 20, (dataMax: number) => Math.ceil((dataMax + 35) / 20) * 20]}
                width={65}
              />
              <Tooltip content={<ChartTip />} />
              <Legend
                wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: '6px' }}
                iconType="circle"
                iconSize={8}
              />
              <Area
                type="monotone"
                dataKey="shortfall"
                name="Projected Shortfall"
                stroke="var(--status-critical)"
                strokeWidth={2.5}
                fill="url(#shortfallGradient)"
                dot={{ r: 4, fill: 'var(--status-critical)', stroke: 'var(--surface-2)', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: 'var(--amber-light)', stroke: 'var(--status-critical)', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Scenario Shortfall Comparison */}
        <ChartContainer
          title="Shortfall by Scenario Group"
          subtitle="Average predicted shortfall % across operational scenarios"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              layout="vertical"
              data={scenarioComparison}
              margin={{ top: 4, right: 45, left: 10, bottom: 0 }}
            >
              <XAxis
                type="number"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                unit="%"
                domain={[0, (dataMax: number) => Math.ceil(dataMax + 2)]}
              />
              <YAxis
                type="category"
                dataKey="group"
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={110}
              />
              <Tooltip
                contentStyle={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '6px',
                  fontSize: 11,
                  color: 'var(--text-primary)',
                }}
                formatter={(v: number) => [`${v.toFixed(2)}%`, 'Avg Shortfall %']}
              />
              <Bar
                dataKey="avgShortfallPct"
                fill="var(--chart-predicted)"
                radius={[0, 4, 4, 0]}
                maxBarSize={16}
                label={{
                  position: 'right',
                  fill: 'var(--text-muted)',
                  fontSize: 10,
                  formatter: (v: number) => `${v.toFixed(1)}%`,
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* ── Model metrics card ───────────────────────────────────────────────── */}
      <div className="card-panel p-4">
        <div className="flex items-center gap-2 mb-3">
          <Cpu size={11} strokeWidth={1.75} style={{ color: 'var(--amber)', flexShrink: 0 }} />
          <span className="section-header">CatBoostRegressor — Production Forecast Model</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[
            { label: 'Algorithm',        val: 'CatBoost',               color: undefined },
            { label: 'R² Score',         val: '0.9831',                 color: 'var(--status-ok)' },
            { label: 'MAE',              val: '968.69 t',               color: 'var(--amber-light)' },
            { label: 'RMSE',             val: '1,282.64 t',             color: 'var(--amber-light)' },
            { label: 'Training Span',    val: 'Apr 2018 – Mar 2023',    color: undefined },
            { label: 'Forecast Period',  val: currentPeriod.shortLabel, color: 'var(--amber-light)' },
          ].map(({ label, val, color }) => (
            <div
              key={label}
              className="p-2.5"
              style={{ background: 'var(--surface-3)', border: '1px solid var(--border-subtle)', borderRadius: '3px' }}
            >
              <div className="stat-label mb-1">{label}</div>
              <div
                className="font-semibold tabular-nums"
                style={{ fontSize: '12px', color: color ?? 'var(--text-primary)', letterSpacing: '-0.01em' }}
              >
                {val}
              </div>
            </div>
          ))}
        </div>

        {/* Insight strip */}
        <div className="mt-3 divider-strata" />
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              icon: <CheckCircle2 size={12} />,
              color: 'var(--status-ok)',
              label: 'High Model Accuracy',
              text: 'R² of 0.983 indicates CatBoost captures 98.3% of production variance across all scenarios.',
            },
            {
              icon: <AlertTriangle size={12} />,
              color: 'var(--status-warning)',
              label: 'Monsoon Sensitivity',
              text: 'Rain disruption scenarios show heightened shortfall during monsoon months — proactive stockpiling recommended.',
            },
            {
              icon: <Activity size={12} />,
              color: 'var(--chart-actual)',
              label: 'Optimization Potential',
              text: 'Fleet redeployment and schedule optimization recover significant tonnage against baseline targets.',
            },
          ].map(item => (
            <div
              key={item.label}
              className="flex gap-3 p-3 rounded-md"
              style={{ background: 'var(--surface-0)', border: '1px solid var(--border-subtle)' }}
            >
              <div
                className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: `${item.color}18`, color: item.color }}
              >
                {item.icon}
              </div>
              <div>
                <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>
                  {item.label}
                </div>
                <div className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {item.text}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
