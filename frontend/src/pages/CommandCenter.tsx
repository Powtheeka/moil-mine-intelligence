import { useEffect, useState } from 'react'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { loadTestPredictions, loadIBMMonthly, type PredictionRow, type IBMMonthly } from '@/lib/data'
import { formatTonnes, formatPct } from '@/lib/utils'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend,
} from 'recharts'
import {
  AlertTriangle, TrendingDown, Package, Zap,
  CloudRain, Wrench, Timer, ChevronRight
} from 'lucide-react'
import { Link } from 'react-router-dom'

// Custom tooltip for charts
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#21262f] border border-[#2a3142] rounded p-2.5 text-xs shadow-xl">
      <div className="font-medium text-foreground mb-1.5">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span style={{ color: p.color }}>●</span>
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="text-foreground font-medium tabular-nums">
            {typeof p.value === 'number' ? p.value.toLocaleString('en-IN') : p.value} t
          </span>
        </div>
      ))}
    </div>
  )
}

interface DashboardSummary {
  monthlyTarget: number
  avgActual: number
  avgPredicted: number
  avgShortfall: number
  avgShortfallPct: number
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW'
  trend: PredictionRow[]
  alerts: { level: 'high' | 'medium' | 'low'; message: string; region: string }[]
}

function summarisePredictions(rows: PredictionRow[]): DashboardSummary {
  // Use NORMAL scenario for baseline trend
  const normal = rows.filter(r => r.scenario_type === 'NORMAL')
  const monthlyTarget = normal.length ? normal[0].production_target_tonnes : 61000
  const avgActual = normal.reduce((s, r) => s + r.actual_production_tonnes, 0) / Math.max(normal.length, 1)
  const avgPredicted = normal.reduce((s, r) => s + r.predicted_production_tonnes, 0) / Math.max(normal.length, 1)
  const avgShortfall = monthlyTarget - avgPredicted
  const avgShortfallPct = (avgShortfall / monthlyTarget) * 100
  const riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' = avgShortfallPct > 10 ? 'HIGH' : avgShortfallPct > 5 ? 'MEDIUM' : 'LOW'

  // Group by date for trend chart — use NORMAL scenario
  const byDate: Record<string, { actual: number[]; predicted: number[]; target: number }> = {}
  rows.filter(r => r.scenario_type === 'NORMAL').forEach(r => {
    if (!byDate[r.date]) byDate[r.date] = { actual: [], predicted: [], target: r.production_target_tonnes }
    byDate[r.date].actual.push(r.actual_production_tonnes)
    byDate[r.date].predicted.push(r.predicted_production_tonnes)
  })

  const trend = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => {
      const d = new Date(date)
      const label = `${d.toLocaleString('en', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`
      const actual = v.actual.reduce((s, x) => s + x, 0) / v.actual.length
      const predicted = v.predicted.reduce((s, x) => s + x, 0) / v.predicted.length
      return {
        date,
        label,
        actual_production_tonnes: Math.round(actual),
        predicted_production_tonnes: Math.round(predicted),
        production_target_tonnes: v.target,
        prediction_error_tonnes: 0,
        predicted_shortfall_tonnes: v.target - predicted,
        predicted_shortfall_pct: ((v.target - predicted) / v.target) * 100,
        region: 'All',
        scenario_type: 'NORMAL',
      }
    })

  const alerts: DashboardSummary['alerts'] = []

  // High-shortfall months
  trend.forEach(t => {
    if (t.predicted_shortfall_pct > 15) {
      alerts.push({ level: 'high', message: `Shortfall ${formatPct(t.predicted_shortfall_pct)} in ${t.label}`, region: 'Both' })
    } else if (t.predicted_shortfall_pct > 8) {
      alerts.push({ level: 'medium', message: `Elevated shortfall ${formatPct(t.predicted_shortfall_pct)} in ${t.label}`, region: 'Both' })
    }
  })

  // Equipment failure scenario
  const failureRows = rows.filter(r => r.scenario_type === 'EQUIPMENT_FAILURE')
  if (failureRows.some(r => r.predicted_shortfall_pct > 15)) {
    alerts.push({ level: 'high', message: 'Equipment failure scenario projects >15% shortfall', region: 'Balaghat' })
  }

  return { monthlyTarget, avgActual, avgPredicted, avgShortfall, avgShortfallPct, riskLevel, trend, alerts }
}

export function CommandCenter() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [ibm, setIBM] = useState<IBMMonthly[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([loadTestPredictions(), loadIBMMonthly()])
      .then(([rows, ibmRows]) => {
        setSummary(summarisePredictions(rows))
        setIBM(ibmRows)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  if (loading) return <LoadingState message="Loading command center data…" />
  if (error) return <ErrorState message={error} />
  if (!summary) return null

  // IBM chart data — aggregate both states by month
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

  const alertIcon = (level: string) => {
    if (level === 'high') return <AlertTriangle size={13} className="text-red-400 flex-shrink-0" />
    if (level === 'medium') return <AlertTriangle size={13} className="text-amber-400 flex-shrink-0" />
    return <AlertTriangle size={13} className="text-blue-400 flex-shrink-0" />
  }

  const trendData = summary.trend.map(t => ({
    ...t,
    actual: Math.round(t.actual_production_tonnes / 1000),
    predicted: Math.round(t.predicted_production_tonnes / 1000),
    target: Math.round(t.production_target_tonnes / 1000),
  }))

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-bold text-foreground">Executive Command Center</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manganese ore production intelligence — Balaghat (MP) · Bhandara (MH) · FY 2022–23
          </p>
        </div>
        <RiskBadge level={summary.riskLevel} />
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Monthly Target"
          value={formatTonnes(summary.monthlyTarget)}
          sub="per mine per month"
          accent="default"
        />
        <StatCard
          label="Avg Actual"
          value={formatTonnes(summary.avgActual)}
          trend={summary.avgActual >= summary.monthlyTarget ? 'up' : 'down'}
          trendValue={formatPct(((summary.avgActual - summary.monthlyTarget) / summary.monthlyTarget) * 100)}
          accent={summary.avgActual >= summary.monthlyTarget ? 'green' : 'red'}
        />
        <StatCard
          label="AI Predicted"
          value={formatTonnes(summary.avgPredicted)}
          sub="model forecast"
          accent="amber"
        />
        <StatCard
          label="Predicted Shortfall"
          value={formatTonnes(Math.abs(summary.avgShortfall))}
          sub={formatPct(Math.abs(summary.avgShortfallPct))}
          accent={summary.avgShortfallPct > 10 ? 'red' : 'amber'}
        />
        <StatCard
          label="Equipment Avail."
          value="78"
          unit="%"
          sub="est. from scenario data"
          accent="default"
        />
        <StatCard
          label="Risk Level"
          value={summary.riskLevel}
          accent={summary.riskLevel === 'HIGH' ? 'red' : summary.riskLevel === 'MEDIUM' ? 'amber' : 'green'}
        />
      </div>

      {/* Main row — trend + IBM monthly */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer
          title="Production Trend — Actual vs Predicted vs Target"
          subtitle="Monthly average (NORMAL scenario) · thousands of tonnes"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPredicted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} unit="k" />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="actual" name="Actual" stroke="#60a5fa" strokeWidth={1.5} fill="url(#gradActual)" dot={false} />
              <Area type="monotone" dataKey="predicted" name="Predicted" stroke="#f59e0b" strokeWidth={1.5} fill="url(#gradPredicted)" dot={false} strokeDasharray="4 2" />
              <Area type="monotone" dataKey="target" name="Target" stroke="#4b5563" strokeWidth={1} fill="none" dot={false} strokeDasharray="2 3" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="IBM Calibrated Production — FY 2025"
          subtitle="Monthly actual production by region · thousands of tonnes"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ibmChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="month" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} unit="k" />
              <Tooltip content={<ChartTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 11, color: '#8b95a8', paddingTop: 8 }}
                iconType="square"
                iconSize={8}
              />
              <Bar dataKey="Balaghat" fill="#60a5fa" radius={[2, 2, 0, 0]} maxBarSize={18} />
              <Bar dataKey="Bhandara" fill="#f59e0b" radius={[2, 2, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Alerts + AI Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Alerts */}
        <div className="card-panel p-4">
          <SectionHeader title="Operational Alerts" subtitle={`${summary.alerts.length} active alerts`} />
          {summary.alerts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No alerts at this time.</p>
          ) : (
            <div className="space-y-2">
              {summary.alerts.slice(0, 6).map((a, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2.5 p-2.5 rounded-md text-xs border ${
                    a.level === 'high'
                      ? 'bg-red-500/8 border-red-500/20'
                      : a.level === 'medium'
                      ? 'bg-amber-500/8 border-amber-500/20'
                      : 'bg-blue-500/8 border-blue-500/20'
                  }`}
                >
                  {alertIcon(a.level)}
                  <div className="flex-1 min-w-0">
                    <div className="text-foreground/80">{a.message}</div>
                    <div className="text-muted-foreground mt-0.5">Region: {a.region}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Insight */}
        <div className="card-panel p-4">
          <SectionHeader title="AI Insight" subtitle="CatBoost production model · R² = 0.983" />
          <div className="space-y-3">
            <div className="text-sm text-foreground/90 leading-relaxed border-l-2 border-amber-500 pl-3">
              The CatBoost model predicts a{' '}
              <span className="text-amber-400 font-semibold">
                {formatPct(Math.abs(summary.avgShortfallPct))} shortfall
              </span>{' '}
              versus monthly targets in the NORMAL operating scenario. The highest risk periods correlate with{' '}
              <span className="text-red-400 font-medium">equipment failure</span> and{' '}
              <span className="text-amber-400 font-medium">blasting delay</span> scenarios.
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { icon: TrendingDown, label: 'Avg Shortfall', val: formatTonnes(Math.abs(summary.avgShortfall)), color: 'text-red-400' },
                { icon: Package, label: 'Model R²', val: '0.983', color: 'text-green-400' },
                { icon: Zap, label: 'RMSE', val: '1,282 t', color: 'text-amber-400' },
                { icon: Wrench, label: 'MAE', val: '968 t', color: 'text-blue-400' },
              ].map(({ icon: Icon, label, val, color }) => (
                <div key={label} className="flex items-center gap-2.5 bg-[#252b38] rounded p-2">
                  <Icon size={13} className={color} />
                  <div>
                    <div className="text-[10px] text-muted-foreground">{label}</div>
                    <div className={`text-sm font-semibold tabular-nums ${color}`}>{val}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 space-y-1.5">
              {[
                { icon: CloudRain, text: 'HIGH rainfall months reduce production by ~700 t/month', color: 'text-blue-400' },
                { icon: Wrench, text: 'Each downtime hour costs ~70 t; safe threshold < 5 hrs', color: 'text-amber-400' },
                { icon: Timer, text: 'Blasting delays ≥ 2 hrs add 8–12% shortfall risk', color: 'text-red-400' },
              ].map(({ icon: Icon, text, color }) => (
                <div key={text} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Icon size={12} className={`${color} mt-0.5 flex-shrink-0`} />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/reserve', label: 'Reserve Map', desc: '2,773 grid points', color: 'text-amber-400' },
          { to: '/simulator', label: 'Run Simulation', desc: 'What-if scenarios', color: 'text-blue-400' },
          { to: '/ai-action', label: 'AI Recommendations', desc: 'Optimal actions', color: 'text-green-400' },
          { to: '/models', label: 'Model Metrics', desc: 'R² 0.983', color: 'text-purple-400' },
        ].map(({ to, label, desc, color }) => (
          <Link
            key={to}
            to={to}
            className="card-panel p-3 hover:border-amber-500/30 hover:bg-[#252b38] transition-colors group"
          >
            <div className={`text-sm font-medium ${color} group-hover:underline`}>{label}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">{desc}</div>
            <ChevronRight size={13} className="text-muted-foreground mt-2 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        ))}
      </div>
    </div>
  )
}
