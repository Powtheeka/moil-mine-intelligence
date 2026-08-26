import { useEffect, useState } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { loadWeatherEngineData, type WeatherEngineResponse } from '@/lib/data'
import { useDashboard } from '@/context/DashboardContext'
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Area, AreaChart, Legend,
} from 'recharts'
import {
  CloudRain, Thermometer, AlertTriangle, Info, Wind,
  ShieldAlert, ShieldCheck, ShieldOff, TrendingDown,
} from 'lucide-react'
import { PageTransition } from '@/components/ui/Motion'

type Region = 'Balaghat' | 'Bhandara'

function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { name: string; value: number | null | undefined; color: string }[]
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
        minWidth: '170px',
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
            {p.value === null || p.value === undefined
              ? 'N/A'
              : typeof p.value === 'number'
              ? p.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

export function RiskWeather() {
  const { region, setRegion } = useDashboard()
  // Risk & Weather supports Balaghat / Bhandara — map 'All' to 'Balaghat'
  const riskRegion: Region = region === 'All' ? 'Balaghat' : region

  const [weatherData, setWeatherData] = useState<WeatherEngineResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)
    loadWeatherEngineData(riskRegion)
      .then(data => {
        if (mounted) {
          setWeatherData(data)
          setLoading(false)
        }
      })
      .catch(e => {
        if (mounted) {
          setError(e.message || 'Failed to load weather engine data')
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [riskRegion])

  if (loading && !weatherData) return <LoadingState message="Loading weather and risk data…" />
  if (error) return <ErrorState message={error} />
  if (!weatherData) return <ErrorState message="No weather data available" />

  const { summary, monthly_rainfall, temperature_range, seasonal_weather_pattern } = weatherData

  const currentRisk = summary.avg_daily_rainfall_mm > 5.2 ? 'HIGH' : summary.avg_daily_rainfall_mm > 3.0 ? 'MEDIUM' : 'LOW'

  const riskStyle = {
    HIGH:   { color: 'var(--status-critical)', bg: 'rgba(217,79,79,0.08)',  border: 'rgba(217,79,79,0.22)',  Icon: ShieldOff },
    MEDIUM: { color: 'var(--status-warning)',  bg: 'rgba(204,112,10,0.08)', border: 'rgba(204,112,10,0.22)', Icon: ShieldAlert },
    LOW:    { color: 'var(--status-ok)',        bg: 'rgba(29,185,84,0.08)', border: 'rgba(29,185,84,0.22)',  Icon: ShieldCheck },
  }[currentRisk]

  return (
    <PageTransition className="space-y-4">
      {/* ── Page header ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Risk & Weather Intelligence</h1>
          <p className="mt-1" style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}>
            Daily weather records 2018–2025 · 1,750 observations ({riskRegion}) · operational risk assessment
          </p>
        </div>
        {/* Risk badge */}
        <div
          className="flex items-center gap-1.5"
          style={{
            padding: '4px 10px',
            borderRadius: '3px',
            background: riskStyle.bg,
            border: `1px solid ${riskStyle.border}`,
          }}
        >
          <riskStyle.Icon size={11} strokeWidth={2} style={{ color: riskStyle.color, flexShrink: 0 }} />
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              color: riskStyle.color,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
            }}
          >
            {currentRisk} RISK
          </span>
        </div>
      </div>

      {/* ── Region toggle ───────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-3 px-3 py-2"
        style={{ background: 'var(--surface-2)', border: '1px solid var(--border-mid)', borderRadius: '3px' }}
      >
        <span className="section-title">Region</span>
        <div className="flex gap-1">
          {(['Balaghat', 'Bhandara'] as Region[]).map(r => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={`filter-pill ${riskRegion === r ? 'active' : ''}`}
            >
              {r}{' '}<span style={{ opacity: 0.6 }}>({r === 'Balaghat' ? 'MP' : 'MH'})</span>
            </button>
          ))}
        </div>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: 'auto', letterSpacing: '-0.005em' }}>
          All weather KPIs and charts synchronize with the selected region
        </span>
      </div>

      {/* ── KPI Row ─────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatCard
          label="Avg Daily Rainfall"
          value={summary.avg_daily_rainfall_mm.toFixed(2)}
          unit="mm"
          sub={`${riskRegion} · 2025 mean`}
          accent={summary.avg_daily_rainfall_mm > 5 ? 'red' : summary.avg_daily_rainfall_mm > 2 ? 'amber' : 'green'}
          icon={CloudRain}
          prominent
        />
        <StatCard
          label="Heavy Rain Days"
          value={summary.heavy_rain_days}
          unit="days"
          sub={`${riskRegion} · 2025 total`}
          accent={summary.heavy_rain_days >= 10 ? 'red' : 'amber'}
          icon={TrendingDown}
          prominent
        />
        <StatCard
          label="Avg Temperature"
          value={summary.avg_temperature_c.toFixed(2)}
          unit="°C"
          sub={`${riskRegion} · 2025 mean`}
          accent="default"
          icon={Thermometer}
        />
        <StatCard
          label="Avg Wind Speed"
          value={summary.avg_wind_speed_kmh.toFixed(2)}
          unit="km/h"
          sub={`${riskRegion} · 2025 mean`}
          accent="default"
          icon={Wind}
        />
      </div>

      {/* ── Rainfall trend chart ─────────────────────────────────────────── */}
      <ChartContainer
        title="Monthly Rainfall — Daily Average & 3-Month Rolling Average"
        subtitle={`${riskRegion} · 2025 · mm/day`}
        height="h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={monthly_rainfall} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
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
              width={32}
            />
            <Tooltip content={<ChartTip />} />
            <Legend
              wrapperStyle={{ fontSize: 10, paddingTop: '8px', fontFamily: 'Inter' }}
              iconSize={7}
            />
            <Bar
              dataKey="rainfall_mm"
              name="Rainfall (mm)"
              fill="var(--chart-actual)"
              fillOpacity={0.65}
              radius={[2, 2, 0, 0]}
              maxBarSize={18}
            />
            <Line
              type="monotone"
              dataKey="rolling_avg_3m"
              name="3-Month Rolling Avg"
              stroke="var(--chart-predicted)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--chart-predicted)', strokeWidth: 0 }}
              activeDot={{ r: 4, strokeWidth: 0 }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartContainer>

      {/* ── Temperature + Seasonal ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Temperature range */}
        <ChartContainer
          title="Temperature Range Over Time"
          subtitle={`${riskRegion} · min, mean, max · °C`}
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={temperature_range} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="gradMax" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--status-warning)" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="var(--status-warning)" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="gradMin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-actual)" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="var(--chart-actual)" stopOpacity={0.01} />
                </linearGradient>
              </defs>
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
                unit="°"
                width={28}
              />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: '8px', fontFamily: 'Inter' }} iconSize={7} />
              <Area
                type="monotone"
                dataKey="max_temp_c"
                name="Max (°C)"
                stroke="var(--status-warning)"
                strokeWidth={1.75}
                fill="url(#gradMax)"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--status-warning)' }}
              />
              <Area
                type="monotone"
                dataKey="mean_temp_c"
                name="Mean (°C)"
                stroke="var(--chart-target)"
                strokeWidth={1.25}
                fill="none"
                dot={false}
                strokeDasharray="3 3"
              />
              <Area
                type="monotone"
                dataKey="min_temp_c"
                name="Min (°C)"
                stroke="var(--chart-actual)"
                strokeWidth={1.75}
                fill="url(#gradMin)"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--chart-actual)' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Seasonal pattern */}
        <ChartContainer
          title="Seasonal Weather Pattern"
          subtitle={`${riskRegion} · avg by calendar month · rainfall mm & heavy rain days`}
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={seasonal_weather_pattern} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="rain"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <YAxis
                yAxisId="days"
                orientation="right"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                width={24}
              />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: '8px', fontFamily: 'Inter' }} iconSize={7} />
              <Bar
                yAxisId="rain"
                dataKey="avg_rainfall_mm"
                name="Avg Rainfall (mm)"
                fill="var(--chart-actual)"
                fillOpacity={0.65}
                radius={[2, 2, 0, 0]}
                maxBarSize={16}
              />
              <Line
                yAxisId="days"
                type="monotone"
                dataKey="avg_heavy_rain_days"
                name="Heavy Rain Days"
                stroke="var(--status-critical)"
                strokeWidth={1.75}
                dot={{ fill: 'var(--status-critical)', r: 3, strokeWidth: 0 }}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* ── Risk assessment panel ────────────────────────────────────────────── */}
      <div className="card-panel p-4">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle size={11} strokeWidth={1.75} style={{ color: 'var(--amber-light)', flexShrink: 0 }} />
          <span className="section-header">Operational Risk Assessment by Season</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              risk: 'HIGH' as const,
              title: 'Monsoon Season',
              desc: riskRegion === 'Balaghat'
                ? 'July–September: avg daily rainfall 13.13 mm/day, heavy rain days 6.75/mo, humidity 82.51%. Equipment downtime increases 35–50%. Blasting delays and site flooding expected.'
                : 'July–September: avg daily rainfall 12.85 mm/day, heavy rain days 6.38/mo, humidity 82.97%. Equipment downtime increases 35–50%. Blasting delays and site flooding expected.',
              months: 'Jul · Aug · Sep',
              impact: '~700 t/month production loss',
              stats: riskRegion === 'Balaghat' ? '13.13 mm/day · 82.5% humidity' : '12.85 mm/day · 83.0% humidity',
              Icon: ShieldOff,
            },
            {
              risk: 'MEDIUM' as const,
              title: 'Transition Months',
              desc: riskRegion === 'Balaghat'
                ? 'June and October: avg daily rainfall 6.25 mm/day, heavy rain days 2.12/mo, humidity 68.33%. Monitor equipment availability closely. Plan contingency blasting schedules.'
                : 'June and October: avg daily rainfall 4.36 mm/day, heavy rain days 1.12/mo, humidity 68.60%. Monitor equipment availability closely. Plan contingency blasting schedules.',
              months: 'Jun · Oct',
              impact: '~300 t/month production impact',
              stats: riskRegion === 'Balaghat' ? '6.25 mm/day · 68.3% humidity' : '4.36 mm/day · 68.6% humidity',
              Icon: ShieldAlert,
            },
            {
              risk: 'LOW' as const,
              title: 'Dry Season',
              desc: riskRegion === 'Balaghat'
                ? 'November–May: avg daily rainfall 0.44 mm/day, heavy rain days 0.12/mo, humidity 48.75%. Minimal rainfall impact on operations. Optimal window for maximising targets.'
                : 'November–May: avg daily rainfall 0.45 mm/day, heavy rain days 0.00/mo, humidity 48.42%. Minimal rainfall impact on operations. Optimal window for maximising targets.',
              months: 'Nov – May',
              impact: 'Optimal production window',
              stats: riskRegion === 'Balaghat' ? '0.44 mm/day · 48.8% humidity' : '0.45 mm/day · 48.4% humidity',
              Icon: ShieldCheck,
            },
          ].map(({ risk, title, desc, months, impact, stats, Icon }) => {
            const colors = {
              HIGH:   { color: 'var(--status-critical)', bg: 'rgba(217,79,79,0.05)',   border: 'rgba(217,79,79,0.18)'  },
              MEDIUM: { color: 'var(--status-warning)',  bg: 'rgba(204,112,10,0.05)',  border: 'rgba(204,112,10,0.18)' },
              LOW:    { color: 'var(--status-ok)',        bg: 'rgba(29,185,84,0.05)', border: 'rgba(29,185,84,0.16)'  },
            }[risk]

            return (
              <div
                key={risk}
                className="flex flex-col"
                style={{
                  background: colors.bg,
                  border: `1px solid ${colors.border}`,
                  borderLeft: `3px solid ${colors.color}`,
                  borderRadius: '3px',
                  padding: '12px',
                }}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <Icon size={11} strokeWidth={2} style={{ color: colors.color, flexShrink: 0 }} />
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        color: colors.color,
                        letterSpacing: '0.07em',
                        textTransform: 'uppercase',
                      }}
                    >
                      {risk}
                    </span>
                  </div>
                  <span
                    className="font-coord"
                    style={{ fontSize: '9px', color: colors.color, opacity: 0.8 }}
                  >
                    {stats}
                  </span>
                </div>
                <div
                  className="font-semibold mb-1"
                  style={{ fontSize: '12px', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
                >
                  {title}
                </div>
                <div className="section-title mb-1.5">{months} ({riskRegion})</div>
                <p
                  style={{
                    fontSize: '11px',
                    lineHeight: 1.55,
                    color: 'var(--text-muted)',
                    letterSpacing: '-0.005em',
                    flex: 1,
                  }}
                >
                  {desc}
                </p>
                <div
                  className="mt-2 pt-2"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      color: colors.color,
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {impact}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Data intelligence note */}
        <div
          className="mt-3 pt-3 flex items-start gap-2 text-xs"
          style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <Info size={11} style={{ color: 'var(--chart-actual)', marginTop: '2px', flexShrink: 0 }} />
          <span style={{ fontSize: '10.5px', lineHeight: 1.5 }}>
            Weather risk is directly correlated with CatBoost production shortfall predictions.
            HIGH rainfall reduces simulated production by ~700 t/month.
            Each additional heavy rain day correlates with a ~1.2% increase in predicted shortfall,
            confirmed across 3,500+ daily observations from 2018–2025.
          </span>
        </div>
      </div>
    </PageTransition>
  )
}
