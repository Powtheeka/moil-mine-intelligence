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

// ── Shared tooltip ─────────────────────────────────────────────────────────────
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
      className="text-xs shadow-2xl"
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border-strong)',
        borderRadius: '3px',
        padding: '8px 12px',
        minWidth: '160px',
      }}
    >
      <div className="font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
        {label}
      </div>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: p.color }}>●</span> {p.name}
          </span>
          <span className="tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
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
    high:   { dot: 'var(--status-critical)', text: 'var(--status-critical)' },
    medium: { dot: 'var(--status-warning)',  text: 'var(--status-warning)' },
    low:    { dot: 'var(--status-ok)',        text: 'var(--text-muted)' },
  }
  const c = colors[risk]
  return (
    <div
      className="flex items-center gap-2.5 py-2.5 px-3 flex-1"
      style={{ borderRight: '1px solid var(--border-subtle)' }}
    >
      <Icon size={13} strokeWidth={1.75} style={{ color: c.dot, flexShrink: 0 }} />
      <div className="min-w-0">
        <div className="section-title truncate">{label}</div>
        <div
          className="font-semibold tabular-nums mt-0.5"
          style={{ fontSize: '12px', color: c.text }}
        >
          {value}
        </div>
      </div>
    </div>
  )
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

  // Use production engine KPIs when available (Apr 2023–Sep 2026)
  const kpiTarget = engine?.average_monthly_target_tonnes ?? summary.monthlyTarget
  const kpiActual = engine?.average_actual_production_tonnes ?? summary.avgActual
  const kpiPredicted = engine?.average_predicted_production_tonnes ?? summary.avgPredicted
  const kpiShortfall = engine?.average_shortfall_tonnes ?? summary.avgShortfall
  const kpiShortfallPct = engine?.shortfall_percent ?? Math.abs(summary.avgShortfallPct)
  const kpiRisk = (engine?.risk_level ?? summary.riskLevel) as 'HIGH' | 'MEDIUM' | 'LOW'
  const onTargetPct = 100 - kpiShortfallPct

  return (
    <div className="space-y-4 animate-slide-up">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title">Executive Command Center</h1>
          <p className="mt-0.5" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Manganese ore intelligence · Balaghat (MP) · Bhandara (MH) · Apr 2023 – Sep 2026
            {region !== 'All' && <span style={{ color: 'var(--amber)', marginLeft: 6 }}>· {region}</span>}
            {scenario !== 'Normal' && <span style={{ color: 'var(--amber-light)', marginLeft: 6 }}>· {scenario}</span>}
          </p>
        </div>
        <RiskBadge level={kpiRisk} />
      </div>

      {/* ── Alert strip — highest priority ──────────────────────────────────── */}
      {summary.alerts.length > 0 && (
        <div
          className="rounded-sm overflow-hidden"
          style={{ border: '1px solid var(--border-mid)' }}
        >
          {summary.alerts.slice(0, 3).map((a, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-3 py-2"
              style={{
                background: a.level === 'high'
                  ? 'rgba(248,113,113,0.07)'
                  : a.level === 'medium'
                  ? 'rgba(251,146,60,0.07)'
                  : 'rgba(103,232,249,0.05)',
                borderBottom: i < Math.min(summary.alerts.length, 3) - 1
                  ? '1px solid var(--border-subtle)'
                  : undefined,
              }}
            >
              <AlertTriangle
                size={12}
                strokeWidth={2}
                style={{
                  flexShrink: 0,
                  color: a.level === 'high' ? 'var(--status-critical)' : a.level === 'medium' ? 'var(--status-warning)' : 'var(--chart-actual)',
                }}
              />
              <span
                className="uppercase font-semibold flex-shrink-0"
                style={{
                  fontSize: '9px',
                  color: a.level === 'high' ? 'var(--status-critical)' : a.level === 'medium' ? 'var(--status-warning)' : 'var(--chart-actual)',
                  letterSpacing: '0.1em',
                  minWidth: '52px',
                }}
              >
                {a.level.toUpperCase()}
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', flex: 1 }}>
                {a.message}
              </span>
              <span className="section-title flex-shrink-0">Region: {a.region}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── KPI grid ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Monthly Target"
          value={formatTonnes(kpiTarget)}
          sub="per mine · avg"
          accent="default"
          icon={Target}
        />
        <StatCard
          label="Avg Actual"
          value={formatTonnes(kpiActual)}
          trend={kpiActual >= kpiTarget ? 'up' : 'down'}
          trendValue={formatPct(((kpiActual - kpiTarget) / kpiTarget) * 100)}
          accent={kpiActual >= kpiTarget ? 'green' : 'red'}
          prominent
        />
        <StatCard
          label="AI Predicted"
          value={formatTonnes(kpiPredicted)}
          sub="CatBoost forecast"
          accent="amber"
          icon={Cpu}
          prominent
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
        className="card-panel flex flex-wrap"
        style={{ padding: 0 }}
      >
        <OpFactor icon={CloudRain} label="Monsoon Exposure" value="Jul–Sep HIGH" risk="high" />
        <OpFactor icon={Wrench} label="Equip. Downtime" value="Thresh: 5 hrs" risk="medium" />
        <OpFactor icon={Clock} label="Blasting Window" value="Risk at ≥2 hrs delay" risk="medium" />
        <OpFactor icon={Zap} label="Model R²" value="0.9831 · CatBoost" risk="low" />
        <div className="flex items-center gap-2.5 py-2.5 px-3 flex-1">
          <MapPin size={13} strokeWidth={1.75} style={{ color: 'var(--amber)', flexShrink: 0 }} />
          <div>
            <div className="section-title">Prospectivity Grid</div>
            <div
              className="font-semibold mt-0.5"
              style={{ fontSize: '12px', color: 'var(--text-secondary)' }}
            >
              2,773 points mapped
            </div>
          </div>
        </div>
      </div>

      {/* ── Main charts ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Production trend — larger */}
        <ChartContainer
          title="Production Trend — Actual vs AI Predicted vs Target"
          subtitle={`Monthly average · ${scenario} scenario · ${region} · thousands of tonnes · Apr 2023 – Sep 2026`}
          height="h-64"
          className="lg:col-span-3"
          accent="var(--chart-actual)"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-actual)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="var(--chart-actual)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPredicted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--amber)" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="var(--amber)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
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
                domain={['auto', 'auto']}
                unit="k"
              />
              <Tooltip content={<ChartTip unit="kt" />} />
              <Area
                type="monotone"
                dataKey="actual"
                name="Actual"
                stroke="var(--chart-actual)"
                strokeWidth={1.5}
                fill="url(#gradActual)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="predicted"
                name="Predicted"
                stroke="var(--amber)"
                strokeWidth={1.5}
                fill="url(#gradPredicted)"
                dot={false}
                strokeDasharray="5 2"
              />
              <Area
                type="monotone"
                dataKey="target"
                name="Target"
                stroke="var(--chart-target)"
                strokeWidth={1}
                fill="none"
                dot={false}
                strokeDasharray="2 3"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* IBM calibrated production */}
        <ChartContainer
          title="IBM Production — FY 2025"
          subtitle="Balaghat · Bhandara · kt/month"
          height="h-64"
          className="lg:col-span-2"
          accent="var(--amber)"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ibmChartData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                unit="k"
              />
              <Tooltip content={<ChartTip unit="kt" />} />
              <Legend
                wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)', paddingTop: 6 }}
                iconType="square"
                iconSize={7}
              />
              <Bar dataKey="Balaghat" fill="var(--chart-actual)" radius={[2, 2, 0, 0]} maxBarSize={14} />
              <Bar dataKey="Bhandara" fill="var(--amber)" radius={[2, 2, 0, 0]} maxBarSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* ── Bottom row: AI Insight + Quick actions ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* AI Insight — spans 2 cols */}
        <div
          className="lg:col-span-2 card-panel p-4"
          style={{ borderTop: '2px solid var(--amber)' }}
        >
          <div className="flex items-center gap-2 mb-3">
            <Cpu size={13} strokeWidth={1.75} style={{ color: 'var(--amber)' }} />
            <span className="section-title">AI Situational Intelligence</span>
            <span
              className="ml-auto px-2 py-0.5 rounded-sm font-semibold"
              style={{
                fontSize: '9px',
                background: 'rgba(196,130,10,0.12)',
                color: 'var(--amber)',
                border: '1px solid rgba(196,130,10,0.3)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              CatBoost R² 0.983
            </span>
          </div>

          {/* Main insight */}
          <div
            className="text-sm leading-relaxed mb-4 pl-3"
            style={{
              borderLeft: '2px solid var(--amber)',
              color: 'var(--text-secondary)',
            }}
          >
            The CatBoost model predicts a{' '}
            <span style={{ color: 'var(--amber)', fontWeight: 600 }}>
              {formatPct(kpiShortfallPct)} production shortfall
            </span>{' '}
            against monthly targets under normal operating conditions. The highest-risk
            periods correlate with{' '}
            <span style={{ color: 'var(--status-critical)', fontWeight: 500 }}>equipment failure</span>{' '}
            and{' '}
            <span style={{ color: 'var(--status-warning)', fontWeight: 500 }}>extended blasting delays</span>.
            Satellite-assisted reserve identification reveals concentrated prospectivity in the{' '}
            <span style={{ color: 'var(--chart-actual)', fontWeight: 500 }}>central Balaghat–Bhandara corridor</span>.
          </div>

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
                className="flex items-center gap-2.5 rounded-sm p-2.5"
                style={{ background: 'var(--surface-3)', border: '1px solid var(--border-subtle)' }}
              >
                <Icon size={12} strokeWidth={1.75} style={{ color, flexShrink: 0 }} />
                <div>
                  <div className="section-title">{label}</div>
                  <div
                    className="font-bold tabular-nums mt-0.5"
                    style={{ fontSize: '12px', color }}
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
                style={{ background: 'var(--surface-4)', border: '1px solid var(--border-subtle)' }}
              >
                <Icon size={11} strokeWidth={1.75} style={{ color, flexShrink: 0, marginTop: 1 }} />
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick navigation */}
        <div className="space-y-2">
          <div className="section-title px-0.5 pb-1.5" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            Navigate to Module
          </div>
          {[
            { to: '/reserve',    label: 'Reserve Intelligence', desc: '2,773 grid points · Balaghat–Bhandara', icon: MapPin,    color: 'var(--amber)' },
            { to: '/simulator',  label: 'What-if Simulator',    desc: 'Scenario analysis & optimization',       icon: FlaskConical, color: 'var(--chart-actual)' },
            { to: '/ai-action',  label: 'AI Action Center',     desc: 'Recommended corrective actions',         icon: Cpu,      color: 'var(--status-ok)' },
            { to: '/models',     label: 'Model Intelligence',   desc: 'R² 0.983 · CatBoost metrics',            icon: BarChart2, color: 'var(--status-warning)' },
          ].map(({ to, label, desc, icon: Icon, color }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 px-3 py-2.5 rounded-sm group transition-all"
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border-mid)',
                display: 'flex',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'
                ;(e.currentTarget as HTMLElement).style.background = 'var(--surface-3)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-mid)'
                ;(e.currentTarget as HTMLElement).style.background = 'var(--surface-2)'
              }}
            >
              <Icon size={13} strokeWidth={1.75} style={{ color, flexShrink: 0 }} />
              <div className="flex-1 min-w-0">
                <div
                  className="font-semibold truncate"
                  style={{ fontSize: '12px', color: 'var(--text-primary)' }}
                >
                  {label}
                </div>
                <div
                  className="truncate mt-0.5"
                  style={{ fontSize: '10px', color: 'var(--text-muted)' }}
                >
                  {desc}
                </div>
              </div>
              <ChevronRight
                size={12}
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
