import { useEffect, useState, useMemo } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { SectionHeader } from '@/components/ui/SectionHeader'
import {
  loadTestPredictions,
  loadOperationalScenarios,
  type PredictionRow,
  type OperationalScenarioData,
} from '@/lib/data'
import { useDashboard } from '@/context/DashboardContext'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  Cell,
} from 'recharts'
import {
  Wrench,
  Timer,
  Activity,
  AlertOctagon,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Cpu,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'
import { PageTransition } from '@/components/ui/Motion'

// ── Color System for Operational Scenarios ───────────────────────────────────
const SCENARIO_COLORS: Record<string, { bar: string; shortfall: string; badge: string; text: string; bg: string }> = {
  Normal: {
    bar: '#38bdf8', // Sky blue - neutral baseline
    shortfall: 'rgba(56, 189, 248, 0.4)',
    badge: 'rgba(56, 189, 248, 0.12)',
    text: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.04)',
  },
  'Rain Disruption': {
    bar: '#0ea5e9', // Ocean blue - weather
    shortfall: '#f97316',
    badge: 'rgba(14, 165, 233, 0.12)',
    text: '#38bdf8',
    bg: 'rgba(14, 165, 233, 0.04)',
  },
  'Equipment Issues': {
    bar: '#f59e0b', // Amber - mechanical risk
    shortfall: '#ef4444',
    badge: 'rgba(245, 158, 11, 0.12)',
    text: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.04)',
  },
  'Blasting Delays': {
    bar: '#a855f7', // Purple - blasting cycle
    shortfall: '#f97316',
    badge: 'rgba(168, 85, 247, 0.12)',
    text: '#c084fc',
    bg: 'rgba(168, 85, 247, 0.04)',
  },
  Combined: {
    bar: '#ef4444', // Red - maximum compound risk (17.15% shortfall)
    shortfall: '#b91c1c',
    badge: 'rgba(239, 68, 68, 0.15)',
    text: '#f87171',
    bg: 'rgba(239, 68, 68, 0.06)',
  },
  Optimized: {
    bar: '#10b981', // Emerald - recovery best-case (0.89% shortfall)
    shortfall: '#059669',
    badge: 'rgba(16, 185, 129, 0.15)',
    text: '#34d399',
    bg: 'rgba(16, 185, 129, 0.06)',
  },
}

// ── Decision-Grade Scenario Tooltip ──────────────────────────────────────────
function ScenarioImpactTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { name: string; value: number; color: string; payload: OperationalScenarioData }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload
  if (!item) return null

  const isMaxRisk = item.scenario === 'Combined'
  const isRecovery = item.scenario === 'Optimized'
  const colors = SCENARIO_COLORS[item.scenario] || SCENARIO_COLORS.Normal

  return (
    <div
      style={{
        background: 'var(--surface-2)',
        border: `1px solid ${isMaxRisk ? 'rgba(239, 68, 68, 0.5)' : isRecovery ? 'rgba(16, 185, 129, 0.5)' : 'var(--border-strong)'}`,
        borderRadius: '4px',
        padding: '10px 14px',
        minWidth: '240px',
        fontSize: '11px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
      }}
    >
      {/* Header with Risk Badge */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="flex items-center gap-1.5 font-bold text-[12px]" style={{ color: 'var(--text-primary)' }}>
          {isMaxRisk && <AlertTriangle size={13} className="text-red-400" />}
          {isRecovery && <Sparkles size={13} className="text-emerald-400" />}
          <span>{item.name}</span>
        </div>
        <span
          className="px-1.5 py-0.5 rounded text-[9px] font-coord font-bold uppercase tracking-wider"
          style={{ background: colors.badge, color: colors.text, border: `1px solid ${colors.bar}33` }}
        >
          {item.tag}
        </span>
      </div>

      {/* Metric Breakdown */}
      <div className="space-y-1.5 py-1">
        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--text-muted)' }}>Predicted Production:</span>
          <span className="font-coord font-semibold tabular-nums text-[12px]" style={{ color: 'var(--text-primary)' }}>
            {item.predicted_production.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} t
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--text-muted)' }}>Predicted Shortfall:</span>
          <span
            className="font-coord font-semibold tabular-nums text-[12px]"
            style={{ color: item.predicted_shortfall > 5000 ? 'var(--status-critical)' : 'var(--amber-light)' }}
          >
            {item.predicted_shortfall.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} t
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--text-muted)' }}>Shortfall Ratio:</span>
          <span
            className="font-coord font-bold tabular-nums text-[12px]"
            style={{ color: item.shortfall_percent >= 15 ? 'var(--status-critical)' : item.shortfall_percent <= 1 ? 'var(--status-ok)' : 'var(--amber)' }}
          >
            {item.shortfall_percent.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Operational Narrative */}
      <div
        className="mt-2 pt-2 text-[10px] leading-relaxed"
        style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
      >
        {item.desc}
      </div>
    </div>
  )
}

// Custom tooltip for loss curve
function OperationsTooltip({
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
        minWidth: '180px',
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
            {p.name}:
          </span>
          <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500, color: 'var(--text-primary)' }}>
            {typeof p.value === 'number'
              ? p.name.includes('%')
                ? `${p.value}%`
                : `${p.value.toLocaleString('en-IN')} t`
              : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

export function Operations() {
  const { region: selectedRegion, setRegion: setSelectedRegion } = useDashboard()
  const [, setRows] = useState<PredictionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Chart view mode: ALL (Dual Bar + Shortfall %), PRODUCTION (Output only), SHORTFALL (Shortfall & %)
  const [chartViewMode, setChartViewMode] = useState<'ALL' | 'PRODUCTION' | 'SHORTFALL'>('ALL')
  const [activeScenarioHover, setActiveScenarioHover] = useState<string | null>(null)

  useEffect(() => {
    loadTestPredictions()
      .then(data => {
        setRows(data)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  // ── Exact Operational Scenarios for the selected region ────────────────────
  const scenarioData = useMemo(() => {
    return loadOperationalScenarios(selectedRegion)
  }, [selectedRegion])

  // Hourly loss impact curve data
  const lossCurveData = useMemo(() => {
    const hours = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    return hours.map(h => ({
      hour: `${h}h`,
      downtimeLoss: h * 70, // 70 tonnes/hr penalty
      blastingLoss: h * 50, // 50 tonnes/hr penalty
      compoundLoss: h * 70 + h * 50,
    }))
  }, [])

  if (loading) return <LoadingState message="Loading operational intelligence metrics…" />
  if (error) return <ErrorState message={error} />

  return (
    <PageTransition className="space-y-4">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Operations Intelligence</h1>
          <p className="mt-1" style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}>
            Equipment health · Blasting cycles · Shift working baseline (208h standard) · Downtime diagnostics
          </p>
        </div>
        <div
          className="flex items-center gap-1 px-3 py-1.5"
          style={{ background: 'var(--surface-2)', border: '1px solid var(--border-mid)', borderRadius: '3px' }}
        >
          <span className="section-title mr-1">Region:</span>
          {(['All', 'Balaghat', 'Bhandara'] as const).map(r => (
            <button
              key={r}
              onClick={() => setSelectedRegion(r)}
              className={`filter-pill ${selectedRegion === r ? 'active' : ''}`}
            >
              {r === 'All' ? 'All Regions' : r}
            </button>
          ))}
        </div>
      </div>

      {/* ── Operational KPIs ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <StatCard
          label="Equipment Availability"
          value="82.4"
          unit="%"
          sub="Safe threshold ≥ 75%"
          accent="green"
          icon={Cpu}
          prominent
        />
        <StatCard
          label="Avg Monthly Downtime"
          value="4.2"
          unit="hrs"
          sub="Safe limit < 5.0h"
          accent="amber"
          icon={Wrench}
          prominent
        />
        <StatCard
          label="Blasting Delay"
          value="1.8"
          unit="hrs"
          sub="Critical at ≥ 2.0h"
          accent="default"
          icon={Timer}
        />
        <StatCard
          label="Working Baseline"
          value="208"
          unit="hrs"
          sub="26 days × 8h shifts"
          accent="default"
          icon={Clock}
        />
        <StatCard
          label="Downtime Penalty"
          value="70"
          unit="t/hr"
          sub="Loss rate per unit"
          accent="red"
          icon={AlertOctagon}
        />
        <StatCard
          label="Blasting Penalty"
          value="50"
          unit="t/hr"
          sub="Extraction cycle loss"
          accent="amber"
          icon={Activity}
        />
      </div>

      {/* ── Main Analysis Grid ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Scenario Impact on Production — Real Multi-Scenario Graph */}
        <ChartContainer
          title="Operational Scenario Impact"
          subtitle={`Predicted production, shortfall & risk % across 6 operational states (${selectedRegion === 'All' ? 'All Regions' : selectedRegion})`}
          height="h-72"
          action={
            <div className="flex items-center gap-1">
              {[
                { id: 'ALL', label: 'All Series' },
                { id: 'PRODUCTION', label: 'Production (t)' },
                { id: 'SHORTFALL', label: 'Shortfall (t)' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setChartViewMode(tab.id as 'ALL' | 'PRODUCTION' | 'SHORTFALL')}
                  className="px-2 py-0.5 text-[10px] font-medium rounded-sm transition-all cursor-pointer"
                  style={{
                    background: chartViewMode === tab.id ? 'var(--surface-3)' : 'transparent',
                    color: chartViewMode === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    border: chartViewMode === tab.id ? '1px solid var(--border-strong)' : '1px solid transparent',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={scenarioData}
              margin={{ top: 12, right: 14, left: -10, bottom: 4 }}
              onMouseMove={state => {
                if (state?.activePayload?.[0]?.payload?.scenario) {
                  setActiveScenarioHover(state.activePayload[0].payload.scenario)
                }
              }}
              onMouseLeave={() => setActiveScenarioHover(null)}
            >
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                width={38}
              />
              <Tooltip content={<ScenarioImpactTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)', paddingTop: '6px' }}
                iconSize={8}
              />

              {/* Series 1: Predicted Production */}
              {(chartViewMode === 'ALL' || chartViewMode === 'PRODUCTION') && (
                <Bar
                  dataKey="predicted_production"
                  name="Predicted Production (t)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                  animationDuration={500}
                >
                  {scenarioData.map((entry) => {
                    const isCombined = entry.scenario === 'Combined'
                    const isOptimized = entry.scenario === 'Optimized'
                    const isHovered = activeScenarioHover === entry.scenario

                    let fill = '#38bdf8'
                    if (isCombined) fill = '#ea580c' // Orange-red alert for maximum risk
                    else if (isOptimized) fill = '#10b981' // Green highlight for recovery
                    else if (entry.scenario === 'Equipment Issues') fill = '#f59e0b'
                    else if (entry.scenario === 'Blasting Delays') fill = '#a855f7'

                    return (
                      <Cell
                        key={`prod-${entry.scenario}`}
                        fill={fill}
                        opacity={activeScenarioHover ? (isHovered ? 1.0 : 0.45) : 0.9}
                        stroke={isCombined ? '#ef4444' : isOptimized ? '#34d399' : 'transparent'}
                        strokeWidth={isCombined || isOptimized ? 1.5 : 0}
                      />
                    )
                  })}
                </Bar>
              )}

              {/* Series 2: Predicted Shortfall */}
              {(chartViewMode === 'ALL' || chartViewMode === 'SHORTFALL') && (
                <Bar
                  dataKey="predicted_shortfall"
                  name="Predicted Shortfall (t)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                  animationDuration={500}
                >
                  {scenarioData.map((entry) => {
                    const isCombined = entry.scenario === 'Combined'
                    const isOptimized = entry.scenario === 'Optimized'
                    const isHovered = activeScenarioHover === entry.scenario

                    let fill = 'var(--status-critical)'
                    if (isOptimized) fill = 'rgba(16, 185, 129, 0.45)'
                    else if (isCombined) fill = '#dc2626'

                    return (
                      <Cell
                        key={`shortfall-${entry.scenario}`}
                        fill={fill}
                        opacity={activeScenarioHover ? (isHovered ? 1.0 : 0.45) : 0.85}
                      />
                    )
                  })}
                </Bar>
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Penalty Loss Curve */}
        <ChartContainer
          title="Hourly Production Loss Curve"
          subtitle="Cumulative tonnage penalty by downtime and delay duration (t)"
          height="h-72"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lossCurveData} margin={{ top: 12, right: 14, left: -16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }} axisLine={false} tickLine={false} unit=" t" width={36} />
              <Tooltip content={<OperationsTooltip />} />
              <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)', paddingTop: '6px' }} iconSize={8} />
              <Line type="monotone" dataKey="downtimeLoss" name="Downtime Loss (70t/h)" stroke="var(--chart-predicted)" strokeWidth={1.75} dot={{ r: 3, fill: 'var(--chart-predicted)', strokeWidth: 0 }} />
              <Line type="monotone" dataKey="blastingLoss" name="Blasting Delay (50t/h)" stroke="var(--chart-actual)" strokeWidth={1.75} dot={{ r: 3, fill: 'var(--chart-actual)', strokeWidth: 0 }} />
              <Line type="monotone" dataKey="compoundLoss" name="Combined Loss (120t/h)" stroke="var(--status-critical)" strokeWidth={1.75} strokeDasharray="3 3" dot={{ r: 3, fill: 'var(--status-critical)', strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* ── Scenario Decision Matrix Strip ────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {scenarioData.map((sc) => {
          const colors = SCENARIO_COLORS[sc.scenario] || SCENARIO_COLORS.Normal
          const isMaxRisk = sc.scenario === 'Combined'
          const isRecovery = sc.scenario === 'Optimized'

          return (
            <div
              key={sc.scenario}
              onMouseEnter={() => setActiveScenarioHover(sc.scenario)}
              onMouseLeave={() => setActiveScenarioHover(null)}
              className="p-2.5 rounded-sm transition-all cursor-pointer relative overflow-hidden"
              style={{
                background: colors.bg,
                border: `1px solid ${isMaxRisk ? 'rgba(239, 68, 68, 0.4)' : isRecovery ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-subtle)'}`,
                boxShadow: isMaxRisk ? '0 0 12px rgba(239, 68, 68, 0.08)' : isRecovery ? '0 0 12px rgba(16, 185, 129, 0.08)' : 'none',
              }}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: colors.text }}>
                  {sc.name}
                </span>
                <span
                  className="px-1 py-0.2 text-[8.5px] font-coord font-bold rounded"
                  style={{
                    background: isMaxRisk ? 'rgba(239, 68, 68, 0.2)' : isRecovery ? 'rgba(16, 185, 129, 0.2)' : 'var(--surface-3)',
                    color: colors.text,
                  }}
                >
                  {sc.shortfall_percent.toFixed(1)}%
                </span>
              </div>

              <div className="font-coord font-bold text-[12px] tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {sc.predicted_production.toLocaleString('en-IN', { maximumFractionDigits: 0 })} t
              </div>

              <div className="flex items-center justify-between text-[9.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
                <span>Shortfall:</span>
                <span className="font-coord font-semibold tabular-nums" style={{ color: isMaxRisk ? 'var(--status-critical)' : isRecovery ? 'var(--status-ok)' : 'var(--amber)' }}>
                  -{sc.predicted_shortfall.toLocaleString('en-IN', { maximumFractionDigits: 0 })} t
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Equipment Health & Operational Guardrails ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Guardrail Cards */}
        <div className="card-panel p-4 space-y-3">
          <SectionHeader title="Operational Thresholds" subtitle="MOIL Production Engine parameters" />
          <div className="space-y-2">
            {[
              {
                title: 'Equipment Availability',
                value: '82.4%',
                threshold: 'Safe > 60% · Target 85%',
                status: 'normal',
                note: 'Formula: (Availability - 50%) × 12 t/pct contribution',
              },
              {
                title: 'Machine Downtime',
                value: '4.2 hrs',
                threshold: 'Safe < 5.0 hrs / month',
                status: 'warning',
                note: 'Penalty: -70 t per unmitigated downtime hour',
              },
              {
                title: 'Blasting Clearance Delay',
                value: '1.8 hrs',
                threshold: 'Critical ≥ 2.0 hrs delay',
                status: 'normal',
                note: 'Penalty: -50 t per delayed extraction hour',
              },
            ].map(item => (
              <div
                key={item.title}
                className="p-2.5"
                style={{ background: 'var(--surface-3)', border: '1px solid var(--border-subtle)', borderRadius: '3px' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold" style={{ fontSize: '11.5px', color: 'var(--text-primary)' }}>{item.title}</span>
                  <span
                    className="font-bold tabular-nums"
                    style={{ fontSize: '11.5px', color: item.status === 'warning' ? 'var(--status-warning)' : 'var(--status-ok)' }}
                  >
                    {item.value}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', marginTop: '3px', color: 'var(--text-muted)' }}>{item.threshold}</div>
                <div className="font-coord" style={{ fontSize: '9.5px', marginTop: '3px', color: 'var(--text-secondary)' }}>{item.note}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Operational Directives */}
        <div className="lg:col-span-2 card-panel p-4 space-y-3">
          <SectionHeader title="Active Operational Directives" subtitle="Shift supervisor & engineering action protocols" />
          <div className="space-y-2">
            {[
              {
                icon: ShieldAlert,
                color: 'var(--status-warning)',
                bg: 'rgba(204,112,10,0.05)',
                border: 'rgba(204,112,10,0.18)',
                title: 'Preventive Haulage Fleet Inspection (Balaghat Mine)',
                desc: 'Fleet telemetry indicates hydraulic pressure variance on dumper units D-04 and D-07. Schedule 30-min preventive inspection between shift change to avoid +3h unplanned downtime.',
                tag: 'HIGH PRIORITY',
              },
              {
                icon: CheckCircle2,
                color: 'var(--status-ok)',
                bg: 'rgba(29,185,84,0.05)',
                border: 'rgba(29,185,84,0.16)',
                title: 'Blasting Window Synchronization (Bhandara Sector B)',
                desc: 'Weather forecast clear for next 48h. Advance secondary bench blasting to 14:00 hrs to synchronize with crushing plant buffer capacity (+500 t recovery).',
                tag: 'ACTIVE',
              },
              {
                icon: Cpu,
                color: 'var(--chart-actual)',
                bg: 'rgba(47,168,224,0.05)',
                border: 'rgba(47,168,224,0.18)',
                title: 'Dynamic Excavator Re-allocation Protocol',
                desc: 'Re-routing shovel S-02 from Low-grade stockpile to High-grade pit zone 2_2 after blasting to recover +600 t/shift.',
                tag: 'RECOMMENDED',
              },
            ].map(dir => (
              <div
                key={dir.title}
                className="p-3 flex items-start gap-2.5"
                style={{ background: dir.bg, border: `1px solid ${dir.border}`, borderLeft: `3px solid ${dir.color}`, borderRadius: '3px' }}
              >
                <dir.icon size={13} style={{ color: dir.color, marginTop: '2px', flexShrink: 0 }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold" style={{ fontSize: '11.5px', color: 'var(--text-primary)' }}>{dir.title}</div>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: '2px',
                        background: 'var(--surface-0)',
                        color: dir.color,
                        border: `1px solid ${dir.border}`,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        flexShrink: 0,
                      }}
                    >
                      {dir.tag}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', marginTop: '4px', lineHeight: 1.5, color: 'var(--text-muted)' }}>{dir.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
