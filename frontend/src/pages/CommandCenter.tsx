import { useEffect, useState } from 'react'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { LoadingState, ErrorState } from '@/components/ui/States'
import {
  loadTestPredictions, loadIBMMonthly, loadProductionEngineData,
  type PredictionRow, type IBMMonthly, type ProductionEngineResponse,
} from '@/lib/data'
import { formatTonnes, formatPct } from '@/lib/utils'
import { useDashboard } from '@/context/DashboardContext'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, CartesianGrid,
} from 'recharts'
import {
  AlertTriangle, TrendingDown, Target, Cpu, CloudRain, Wrench, Clock, ChevronRight,
  Activity, MapPin, BarChart2, Zap, FlaskConical,
} from 'lucide-react'
import { Link } from 'react-router-dom'

// ── Shared chart tooltip ────────────────────────────────────────────────────────
function ChartTip({
  active,
  payload,
  label,
  unit = 'kt',
}: {
  active?: boolean
  payload?: { name: string; value: number; color: string }[]
  label?: string
  unit?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border-strong)',
        borderRadius: '3px',
        padding: '8px 12px',
        minWidth: '160px',
        fontSize: '11px',
        boxShadow: 'var(--shadow-float)',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)', fontSize: '10px', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
        {label}
      </div>
      {payload.map(p => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '2px 0' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
            {p.name}
          </span>
          <span style={{ tabularNums: 'numeric', fontWeight: 500, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {typeof p.value === 'number' ? p.value.toLocaleString('en-IN') : p.value} {unit}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Data logic ─────────────────────────────────────────────────────────────────
export interface TrendItem extends PredictionRow {
  label: string
}

interface DashboardSummary {
  monthlyTarget: number
  avgActual: number
  avgPredicted: number
  avgShortfall: number
  avgShortfallPct: number
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW'
  trend: TrendItem[]
  alerts: { level: 'high' | 'medium' | 'low'; message: string; region: string }[]
}

function summarisePredictions(rows: PredictionRow[]): DashboardSummary {
  const normal = rows.filter(r => r.scenario_type === 'NORMAL')
  const monthlyTarget = normal.length
    ? normal.reduce((s, r) => s + r.production_target_tonnes, 0) / normal.length
    : 66450
  const avgActual = normal.reduce((s, r) => s + r.actual_production_tonnes, 0) / Math.max(normal.length, 1)
  const avgPredicted = normal.reduce((s, r) => s + r.predicted_production_tonnes, 0) / Math.max(normal.length, 1)
  const avgShortfall = monthlyTarget - avgPredicted
  const avgShortfallPct = (avgShortfall / monthlyTarget) * 100
  const riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' = avgShortfallPct > 10 ? 'HIGH' : avgShortfallPct > 5 ? 'MEDIUM' : 'LOW'

  const byDate: Record<string, { actual: number[]; predicted: number[]; targets: number[] }> = {}
  normal.forEach(r => {
    if (!byDate[r.date]) byDate[r.date] = { actual: [], predicted: [], targets: [] }
    byDate[r.date].actual.push(r.actual_production_tonnes)
    byDate[r.date].predicted.push(r.predicted_production_tonnes)
    byDate[r.date].targets.push(r.production_target_tonnes)
  })

  const trend = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => {
      const d = new Date(date)
      const label = `${d.toLocaleString('en', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`
      const actual = v.actual.reduce((s, x) => s + x, 0) / v.actual.length
      const predicted = v.predicted.reduce((s, x) => s + x, 0) / v.predicted.length
      const target = v.targets.reduce((s, x) => s + x, 0) / v.targets.length
      return {
        date, label,
        actual_production_tonnes: Math.round(actual),
        predicted_production_tonnes: Math.round(predicted),
        production_target_tonnes: Math.round(target),
        prediction_error_tonnes: 0,
        predicted_shortfall_tonnes: Math.round(target - predicted),
        predicted_shortfall_pct: ((target - predicted) / target) * 100,
        region: 'All',
        scenario_type: 'NORMAL',
      }
    })

  const alerts: DashboardSummary['alerts'] = []
  trend.forEach(t => {
    if (t.predicted_shortfall_pct > 10) {
      alerts.push({ level: 'high', message: `Predicted shortfall ${formatPct(t.predicted_shortfall_pct)} in ${t.label}`, region: 'Balaghat · Bhandara' })
    } else if (t.predicted_shortfall_pct > 5) {
      alerts.push({ level: 'medium', message: `Elevated shortfall risk ${formatPct(t.predicted_shortfall_pct)} in ${t.label}`, region: 'Balaghat · Bhandara' })
    }
  })
  const failureRows = rows.filter(r => r.scenario_type === 'EQUIPMENT_FAILURE')
  if (failureRows.some(r => r.predicted_shortfall_pct > 15)) {
    alerts.push({ level: 'high', message: 'Critical equipment failure simulation indicates >15% production loss risk', region: 'Balaghat Mine' })
  }

  return { monthlyTarget, avgActual, avgPredicted, avgShortfall, avgShortfallPct, riskLevel, trend, alerts }
}

// ── Operational factor strip ───────────────────────────────────────────────────
function OpFactor({
  icon: Icon,
  label,
  value,
  risk,
}: {
  icon: typeof Wrench
  label: string
  value: string
  risk: 'high' | 'medium' | 'low'
}) {
  const colors = {
    high:   'var(--status-critical)',
    medium: 'var(--status-warning)',
    low:    'var(--status-ok)',
  }
  const c = colors[risk]
  return (
    <div
      className="flex items-center gap-2 py-2.5 px-3 flex-1 min-w-[120px]"
      style={{ borderRight: '1px solid var(--border-subtle)' }}
    >
      <div
        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ background: c }}
      />
      <div className="min-w-0 flex-1">
        <div className="section-title truncate">{label}</div>
        <div
          className="font-medium tabular-nums mt-px truncate"
          style={{ fontSize: '11px', color: 'var(--text-secondary)' }}
        >
          {value}
        </div>
      </div>
    </div>
  )
}

// ── Alert severity config ──────────────────────────────────────────────────────
const alertConfig = {
  high:   { color: 'var(--status-critical)', bg: 'rgba(217,79,79,0.06)',  border: 'var(--border-critical)', label: 'HIGH' },
  medium: { color: 'var(--status-warning)',  bg: 'rgba(204,112,10,0.06)', border: 'var(--border-warn)',     label: 'MEDIUM' },
  low:    { color: 'var(--status-info)',      bg: 'rgba(47,168,224,0.05)', border: 'rgba(47,168,224,0.2)',  label: 'LOW' },
}

// ── Main component ─────────────────────────────────────────────────────────────
export function CommandCenter() {
  const { region, scenario } = useDashboard()
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [ibm, setIBM] = useState<IBMMonthly[]>([])
  const [engine, setEngine] = useState<ProductionEngineResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([loadTestPredictions(), loadIBMMonthly(), loadProductionEngineData(region, scenario)])
      .then(([rows, ibmRows, eng]) => {
        setSummary(summarisePredictions(rows))
        setIBM(ibmRows)
        setEngine(eng)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [region, scenario])

  if (loading) return <LoadingState message="Loading command center data…" />
  if (error) return <ErrorState message={error} />
  if (!summary) return null

  // IBM chart data
  const ibmChartData = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ].map(month => {
    const mp = ibm.find(r => r.month === month && r.state === 'Madhya Pradesh')
    const mh = ibm.find(r => r.month === month && r.state === 'Maharashtra')
    return {
      month: month.slice(0, 3),
      Balaghat: mp ? Math.round(mp.production_tonnes / 1000) : 0,
      Bhandara: mh ? Math.round(mh.production_tonnes / 1000) : 0,
    }
  })

  const trendData = (engine?.historical_data && engine.historical_data.length > 0)
    ? engine.historical_data.map(pt => {
        const d = new Date(pt.date)
        const label = `${d.toLocaleString('en', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`
        return {
          date: pt.date,
          label,
          actual: Math.round(pt.actual / 1000),
          predicted: Math.round(pt.predicted / 1000),
          target: Math.round(pt.target / 1000),
          actual_production_tonnes: pt.actual,
          predicted_production_tonnes: pt.predicted,
          production_target_tonnes: pt.target,
          predicted_shortfall_tonnes: pt.shortfall,
          predicted_shortfall_pct: pt.target > 0 ? (pt.shortfall / pt.target) * 100 : 0,
          region,
          scenario_type: scenario,
        }
      })
    : summary.trend.map(t => ({
        ...t,
        actual: Math.round(t.actual_production_tonnes / 1000),
        predicted: Math.round(t.predicted_production_tonnes / 1000),
        target: Math.round(t.production_target_tonnes / 1000),
      }))

  // KPI values — use production engine data when available
  const kpiTarget = engine?.average_monthly_target_tonnes ?? summary.monthlyTarget
  const kpiActual = engine?.average_actual_production_tonnes ?? summary.avgActual
  const kpiPredicted = engine?.average_predicted_production_tonnes ?? summary.avgPredicted
  const kpiShortfall = engine?.average_shortfall_tonnes ?? summary.avgShortfall
  const kpiShortfallPct = engine?.shortfall_percent ?? Math.abs(summary.avgShortfallPct)
  const kpiRisk = (engine?.risk_level ?? summary.riskLevel) as 'HIGH' | 'MEDIUM' | 'LOW'
  const onTargetPct = 100 - kpiShortfallPct

  // Determine if actual/predicted values are genuinely zero vs unavailable
  const actualAvailable = kpiActual > 0
  const predictedAvailable = kpiPredicted > 0

  return (
    <div className="space-y-4 animate-slide-up">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Executive Command Center</h1>
          <p className="mt-1" style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}>
            Manganese ore intelligence · Balaghat (MP) · Bhandara (MH) · Apr 2023 – Sep 2026
            {region !== 'All' && <span style={{ color: 'var(--amber-light)', marginLeft: 6 }}>· {region}</span>}
            {scenario !== 'Normal' && <span style={{ color: 'var(--chart-actual)', marginLeft: 6 }}>· {scenario}</span>}
          </p>
        </div>
        <RiskBadge level={kpiRisk} />
      </div>

      {/* ── Alert strip — highest priority ──────────────────────────────────── */}
      {summary.alerts.length > 0 && (
        <div
          className="overflow-hidden"
          style={{ border: '1px solid var(--border-mid)', borderRadius: '3px' }}
        >
          {summary.alerts.slice(0, 3).map((a, i) => {
            const cfg = alertConfig[a.level]
            return (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2"
                style={{
                  background: cfg.bg,
                  borderBottom: i < Math.min(summary.alerts.length, 3) - 1
                    ? '1px solid var(--border-subtle)'
                    : undefined,
                  borderLeft: `2px solid ${cfg.color}`,
                }}
              >
                <AlertTriangle
                  size={11}
                  strokeWidth={2}
                  style={{ flexShrink: 0, color: cfg.color }}
                />
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: 700,
                    color: cfg.color,
                    letterSpacing: '0.09em',
                    textTransform: 'uppercase',
                    flexShrink: 0,
                    minWidth: '48px',
                  }}
                >
                  {cfg.label}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', flex: 1, letterSpacing: '-0.005em' }}>
                  {a.message}
                </span>
                <span
                  className="section-title flex-shrink-0 hidden sm:block"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {a.region}
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* ── KPI grid ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <StatCard
          label="Monthly Target"
          value={formatTonnes(kpiTarget)}
          sub="per mine · avg"
          accent="default"
          icon={Target}
        />
        <StatCard
          label="Avg Actual"
          value={actualAvailable ? formatTonnes(kpiActual) : '—'}
          trend={actualAvailable ? (kpiActual >= kpiTarget ? 'up' : 'down') : undefined}
          trendValue={actualAvailable ? formatPct(((kpiActual - kpiTarget) / kpiTarget) * 100) : undefined}
          accent={actualAvailable ? (kpiActual >= kpiTarget ? 'green' : 'red') : 'default'}
          unavailable={!actualAvailable}
          prominent
        />
        <StatCard
          label="AI Predicted"
          value={predictedAvailable ? formatTonnes(kpiPredicted) : '—'}
          sub={predictedAvailable ? 'CatBoost forecast' : undefined}
          accent={predictedAvailable ? 'amber' : 'default'}
          icon={Cpu}
          prominent={predictedAvailable}
          unavailable={!predictedAvailable}
        />
        <StatCard
          label="Predicted Shortfall"
          value={formatTonnes(Math.abs(kpiShortfall))}
          sub={formatPct(kpiShortfallPct)}
          accent={kpiShortfallPct > 10 ? 'red' : 'amber'}
          icon={TrendingDown}
          prominent
        />
        <StatCard
          label="On-Target Rate"
          value={onTargetPct.toFixed(1)}
          unit="%"
          sub="baseline scenario"
          accent={onTargetPct > 90 ? 'green' : 'amber'}
          icon={Activity}
        />
        <StatCard
          label="Operational Risk"
          value={kpiRisk}
          accent={kpiRisk === 'HIGH' ? 'red' : kpiRisk === 'MEDIUM' ? 'amber' : 'green'}
          prominent
        />
      </div>

      {/* ── Operational factor strip ─────────────────────────────────────────── */}
      <div
        className="card-panel flex flex-wrap overflow-hidden"
        style={{ padding: 0 }}
      >
        <OpFactor icon={CloudRain} label="Monsoon Exposure" value="Jul–Sep  HIGH RISK" risk="high" />
        <OpFactor icon={Wrench} label="Equip. Downtime" value="Threshold: 5 hrs/day" risk="medium" />
        <OpFactor icon={Clock} label="Blasting Window" value="Risk at ≥2 hrs delay" risk="medium" />
        <OpFactor icon={Zap} label="Model R²" value="0.9831 · CatBoost" risk="low" />
        <div className="flex items-center gap-2 py-2.5 px-3 flex-1 min-w-[120px]">
          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: 'var(--amber)' }} />
          <div className="min-w-0 flex-1">
            <div className="section-title">Prospectivity Grid</div>
            <div className="font-medium mt-px" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              2,773 points mapped
            </div>
          </div>
        </div>
      </div>

      {/* ── Main charts ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        {/* Production trend */}
        <ChartContainer
          title="Production Trend — Actual vs AI Predicted vs Target"
          subtitle={`Monthly avg · ${scenario} scenario · ${region} region · kt · Apr 2023 – Sep 2026`}
          height="h-64"
          className="lg:col-span-3"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-actual)" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="var(--chart-actual)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPredicted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-predicted)" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="var(--chart-predicted)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                domain={['auto', 'auto']}
                unit="k"
                width={36}
              />
              <Tooltip content={<ChartTip unit="kt" />} />
              <Area
                type="monotone"
                dataKey="actual"
                name="Actual"
                stroke="var(--chart-actual)"
                strokeWidth={1.75}
                fill="url(#gradActual)"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--chart-actual)' }}
              />
              <Area
                type="monotone"
                dataKey="predicted"
                name="Predicted"
                stroke="var(--chart-predicted)"
                strokeWidth={1.5}
                fill="url(#gradPredicted)"
                dot={false}
                strokeDasharray="4 2"
                activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--chart-predicted)' }}
              />
              <Area
                type="monotone"
                dataKey="target"
                name="Target"
                stroke="var(--chart-target)"
                strokeWidth={1}
                fill="none"
                dot={false}
                strokeDasharray="2 4"
                activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--chart-target)' }}
              />
              <Legend
                wrapperStyle={{ fontSize: 10, paddingTop: 8, fontFamily: 'Inter' }}
                iconType="line"
                iconSize={12}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* IBM calibrated production */}
        <ChartContainer
          title="IBM Production — FY 2025"
          subtitle="Balaghat (MP) · Bhandara (MH) · thousand tonnes / month"
          height="h-64"
          className="lg:col-span-2"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ibmChartData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                unit="k"
                width={32}
              />
              <Tooltip content={<ChartTip unit="kt" />} />
              <Legend
                wrapperStyle={{ fontSize: 10, paddingTop: 8, fontFamily: 'Inter' }}
                iconType="square"
                iconSize={8}
              />
              <Bar dataKey="Balaghat" fill="var(--chart-actual)" radius={[2, 2, 0, 0]} maxBarSize={18} />
              <Bar dataKey="Bhandara" fill="var(--chart-predicted)" radius={[2, 2, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* ── Bottom row: AI Insight + Quick actions ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

        {/* AI Insight — spans 2 cols */}
        <div
          className="lg:col-span-2 card-panel p-4"
          style={{ borderLeft: '2px solid var(--amber)' }}
        >
          <div className="flex items-center gap-2 mb-3">
            <Cpu size={12} strokeWidth={1.75} style={{ color: 'var(--amber)', flexShrink: 0 }} />
            <span className="section-header">AI Situational Intelligence</span>
            <span
              className="ml-auto"
              style={{
                fontSize: '9px',
                fontWeight: 700,
                padding: '2px 7px',
                background: 'var(--amber-dim)',
                color: 'var(--amber)',
                border: '1px solid var(--amber-border)',
                borderRadius: '3px',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
              }}
            >
              CatBoost R² 0.983
            </span>
          </div>

          {/* Main insight */}
          <p
            style={{
              fontSize: '12px',
              lineHeight: 1.65,
              marginBottom: '12px',
              paddingLeft: '10px',
              borderLeft: '1.5px solid var(--border-mid)',
              color: 'var(--text-secondary)',
              letterSpacing: '-0.005em',
            }}
          >
            The CatBoost model predicts a{' '}
            <span style={{ color: 'var(--amber-light)', fontWeight: 600 }}>
              {formatPct(kpiShortfallPct)} production shortfall
            </span>{' '}
            against monthly targets under normal operating conditions. The highest-risk
            periods correlate with{' '}
            <span style={{ color: 'var(--status-critical)', fontWeight: 500 }}>equipment failure</span>{' '}
            and{' '}
            <span style={{ color: 'var(--status-warning)', fontWeight: 500 }}>extended blasting delays</span>.
            Satellite-assisted reserve identification reveals concentrated prospectivity in the{' '}
            <span style={{ color: 'var(--chart-actual)', fontWeight: 500 }}>central Balaghat–Bhandara corridor</span>.
          </p>

          {/* Metric grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { icon: TrendingDown, label: 'Avg Shortfall', val: formatTonnes(Math.abs(kpiShortfall)), color: 'var(--status-critical)' },
              { icon: BarChart2,    label: 'Model R²',      val: '0.983',       color: 'var(--status-ok)' },
              { icon: Zap,         label: 'RMSE',           val: '1,283 t',     color: 'var(--amber-light)' },
              { icon: Wrench,      label: 'MAE',            val: '969 t',       color: 'var(--chart-actual)' },
            ].map(({ icon: Icon, label, val, color }) => (
              <div
                key={label}
                className="flex items-center gap-2 rounded-sm p-2.5"
                style={{ background: 'var(--surface-3)', border: '1px solid var(--border-subtle)' }}
              >
                <Icon size={11} strokeWidth={1.75} style={{ color, flexShrink: 0 }} />
                <div className="min-w-0">
                  <div className="section-title">{label}</div>
                  <div
                    className="font-bold tabular-nums mt-px"
                    style={{ fontSize: '12px', color, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {val}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Risk drivers */}
          <div
            className="mt-3 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            {[
              { icon: CloudRain, text: 'HIGH rainfall → ~700 t/month production loss', color: 'var(--chart-actual)' },
              { icon: Wrench,    text: 'Each downtime hour costs ~70 t output',         color: 'var(--amber-light)' },
              { icon: Clock,     text: 'Blasting delay ≥2 hrs → 8–12% shortfall risk',  color: 'var(--status-critical)' },
            ].map(({ icon: Icon, text, color }) => (
              <div
                key={text}
                className="flex items-start gap-1.5 rounded-sm px-2.5 py-2"
                style={{ background: 'var(--surface-1)', border: '1px solid var(--border-subtle)' }}
              >
                <Icon size={10} strokeWidth={1.75} style={{ color, flexShrink: 0, marginTop: 2 }} />
                <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', lineHeight: 1.45, letterSpacing: '-0.005em' }}>
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick navigation */}
        <div className="space-y-1.5">
          <div
            className="section-title px-0.5 pb-2 mb-1"
            style={{ borderBottom: '1px solid var(--border-subtle)', letterSpacing: '0.09em' }}
          >
            Navigate to Module
          </div>
          {[
            { to: '/reserve',    label: 'Reserve Intelligence', desc: '2,773 grid points · Balaghat–Bhandara', icon: MapPin,      color: 'var(--amber)' },
            { to: '/simulator',  label: 'What-if Simulator',    desc: 'Scenario analysis & optimization',       icon: FlaskConical, color: 'var(--chart-actual)' },
            { to: '/ai-action',  label: 'AI Action Center',     desc: 'Recommended corrective actions',         icon: Cpu,          color: 'var(--status-ok)' },
            { to: '/models',     label: 'Model Intelligence',   desc: 'R² 0.983 · CatBoost metrics',            icon: BarChart2,    color: 'var(--status-warning)' },
          ].map(({ to, label, desc, icon: Icon, color }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 px-3 py-2.5 rounded-sm group transition-all duration-150"
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border-mid)',
                display: 'flex',
                textDecoration: 'none',
              }}
              onMouseEnter={e => {
                ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'
                ;(e.currentTarget as HTMLElement).style.background = 'var(--surface-3)'
              }}
              onMouseLeave={e => {
                ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--border-mid)'
                ;(e.currentTarget as HTMLElement).style.background = 'var(--surface-2)'
              }}
            >
              <Icon size={12} strokeWidth={1.75} style={{ color, flexShrink: 0 }} />
              <div className="flex-1 min-w-0">
                <div
                  className="font-semibold truncate"
                  style={{ fontSize: '12px', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
                >
                  {label}
                </div>
                <div
                  className="truncate mt-0.5"
                  style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}
                >
                  {desc}
                </div>
              </div>
              <ChevronRight
                size={11}
                strokeWidth={2}
                style={{ color: 'var(--text-muted)', flexShrink: 0 }}
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
