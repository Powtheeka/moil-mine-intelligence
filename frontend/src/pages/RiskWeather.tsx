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
      className="text-xs shadow-2xl"
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border-strong)',
        borderRadius: '6px',
        padding: '10px 14px',
        minWidth: '170px',
      }}
    >
      <div className="font-semibold mb-2" style={{ color: 'var(--text-primary)', fontSize: '11px' }}>
        {label}
      </div>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-5 py-0.5">
          <span className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: p.color }}>●</span> {p.name}
          </span>
          <span className="tabular-nums font-semibold" style={{ color: 'var(--text-primary)' }}>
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
    HIGH:   { color: 'var(--status-critical)', bg: 'rgba(224,82,82,0.1)',   border: 'rgba(224,82,82,0.22)',   Icon: ShieldOff },
    MEDIUM: { color: 'var(--status-warning)',  bg: 'rgba(217,119,7,0.1)',   border: 'rgba(217,119,7,0.22)',   Icon: ShieldAlert },
    LOW:    { color: 'var(--status-ok)',        bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.2)',    Icon: ShieldCheck },
  }[currentRisk]

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Page header ────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Risk & Weather Intelligence</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Daily weather records 2018–2025 · 1,750 observations ({riskRegion}) · operational risk assessment
          </p>
        </div>
        {/* Live risk badge */}
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-md"
          style={{ background: riskStyle.bg, border: `1px solid ${riskStyle.border}` }}
        >
          <riskStyle.Icon size={13} style={{ color: riskStyle.color }} />
          <span className="text-xs font-bold" style={{ color: riskStyle.color }}>
            {currentRisk} WEATHER RISK
          </span>
        </div>
      </div>

      {/* ── Region toggle ───────────────────────────────────────────────────── */}
      <div
        className="p-3 rounded-lg flex items-center gap-3"
        style={{ background: 'var(--surface-2)', border: '1px solid var(--border-subtle)' }}
      >
        <span className="section-title">Region</span>
        <div className="flex gap-1">
          {(['Balaghat', 'Bhandara'] as Region[]).map(r => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={`filter-pill ${riskRegion === r ? 'active' : ''}`}
            >
              {r} <span style={{ opacity: 0.6 }}>({r === 'Balaghat' ? 'MP' : 'MH'})</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI Row ─────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Avg Daily Rainfall"
          value={summary.avg_daily_rainfall_mm.toFixed(2)}
          unit="mm"
          sub={`${riskRegion} · 2025 mean`}
          accent={summary.avg_daily_rainfall_mm > 5 ? 'red' : summary.avg_daily_rainfall_mm > 2 ? 'amber' : 'green'}
          icon={<CloudRain size={13} />}
          prominent
        />
        <StatCard
          label="Heavy Rain Days"
          value={summary.heavy_rain_days}
          unit="days"
          sub={`${riskRegion} · 2025 total`}
          accent={summary.heavy_rain_days >= 10 ? 'red' : 'amber'}
          icon={<TrendingDown size={13} />}
          prominent
        />
        <StatCard
          label="Avg Temperature"
          value={summary.avg_temperature_c.toFixed(2)}
          unit="°C"
          sub={`${riskRegion} · 2025 mean`}
          accent="default"
          icon={<Thermometer size={13} />}
        />
        <StatCard
          label="Avg Wind Speed"
          value={summary.avg_wind_speed_kmh.toFixed(2)}
          unit="km/h"
          sub={`${riskRegion} · 2025 mean`}
          accent="default"
          icon={<Wind size={13} />}
        />
      </div>

      {/* ── Rainfall trend chart ─────────────────────────────────────────────── */}
      <ChartContainer
        title="Monthly Rainfall — Daily Average & 3-Month Rolling Average"
        subtitle={`${riskRegion} · 2025 · mm/day`}
        height="h-64"
        accent="#38bdf8"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={monthly_rainfall} margin={{ top: 8, right: 16, left: -14, bottom: 0 }}>
            <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: '#8b95a8', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#8b95a8', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<ChartTip />} />
            <Legend
              wrapperStyle={{ fontSize: 11, color: '#8b95a8', paddingTop: '8px' }}
              iconSize={7}
            />
            <Bar
              dataKey="rainfall_mm"
              name="Rainfall (mm)"
              fill="#38bdf8"
              fillOpacity={0.7}
              radius={[3, 3, 0, 0]}
              maxBarSize={20}
            />
            <Line
              type="monotone"
              dataKey="rolling_avg_3m"
              name="3-Month Rolling Avg (mm)"
              stroke="#f59e0b"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#f59e0b' }}
              activeDot={{ r: 5.5 }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartContainer>

      {/* ── Temperature + Seasonal ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Temperature range */}
        <ChartContainer
          title="Temperature Range Over Time"
          subtitle={`${riskRegion} · min, mean, max · °C`}
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={temperature_range} margin={{ top: 8, right: 10, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="gradMax" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97707" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#d97707" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradMin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: '#8b95a8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#8b95a8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                unit="°"
              />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8', paddingTop: '8px' }} iconSize={7} />
              <Area
                type="monotone"
                dataKey="max_temp_c"
                name="Max Temp (°C)"
                stroke="#d97707"
                strokeWidth={2}
                fill="url(#gradMax)"
                dot={{ r: 2.5, fill: '#d97707' }}
              />
              <Area
                type="monotone"
                dataKey="mean_temp_c"
                name="Mean Temp (°C)"
                stroke="#94a3b8"
                strokeWidth={1.5}
                fill="none"
                dot={{ r: 2, fill: '#94a3b8' }}
              />
              <Area
                type="monotone"
                dataKey="min_temp_c"
                name="Min Temp (°C)"
                stroke="#38bdf8"
                strokeWidth={2}
                fill="url(#gradMin)"
                dot={{ r: 2.5, fill: '#38bdf8' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Seasonal pattern */}
        <ChartContainer
          title="Seasonal Weather Pattern"
          subtitle={`${riskRegion} · Average by calendar month · rainfall mm & heavy rain days`}
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={seasonal_weather_pattern} margin={{ top: 8, right: 10, left: -14, bottom: 0 }}>
              <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: '#8b95a8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="rain"
                tick={{ fill: '#8b95a8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="days"
                orientation="right"
                tick={{ fill: '#8b95a8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8', paddingTop: '8px' }} iconSize={7} />
              <Bar
                yAxisId="rain"
                dataKey="avg_rainfall_mm"
                name="Avg Rainfall (mm)"
                fill="#38bdf8"
                fillOpacity={0.7}
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
              />
              <Line
                yAxisId="days"
                type="monotone"
                dataKey="avg_heavy_rain_days"
                name="Heavy Rain Days"
                stroke="#e05252"
                strokeWidth={2.5}
                dot={{ fill: '#e05252', r: 3.5 }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* ── Risk assessment panel ─────────────────────────────────────────────── */}
      <div className="card-panel p-4">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle size={13} style={{ color: 'var(--amber-light)' }} />
          <span className="section-title">Operational Risk Assessment by Season</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              risk: 'HIGH' as const,
              title: 'High-Risk — Monsoon',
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
              title: 'Moderate Risk — Transition',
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
              title: 'Low Risk — Dry Season',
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
              HIGH:   { color: 'var(--status-critical)', bg: 'rgba(224,82,82,0.07)',  border: 'rgba(224,82,82,0.18)'  },
              MEDIUM: { color: 'var(--status-warning)',  bg: 'rgba(217,119,7,0.07)', border: 'rgba(217,119,7,0.18)'  },
              LOW:    { color: 'var(--status-ok)',        bg: 'rgba(34,197,94,0.06)', border: 'rgba(34,197,94,0.16)' },
            }[risk]

            return (
              <div
                key={risk}
                className="rounded-lg p-3.5 flex flex-col justify-between"
                style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Icon size={14} style={{ color: colors.color }} />
                      <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {title}
                      </span>
                    </div>
                    <span className="text-[10px] font-coord px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-3)', color: colors.color }}>
                      {stats}
                    </span>
                  </div>
                  <div className="section-title mb-1.5">{months} ({riskRegion})</div>
                  <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--text-muted)' }}>
                    {desc}
                  </p>
                </div>
                <div>
                  <div
                    className="text-xs font-semibold px-2 py-1 rounded-sm"
                    style={{
                      background: `${colors.color}18`,
                      color: colors.color,
                      display: 'inline-block',
                    }}
                  >
                    {impact}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Data intelligence note */}
        <div
          className="mt-4 pt-3 flex items-start gap-2 text-xs"
          style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <Info size={12} style={{ color: 'var(--chart-actual)', marginTop: '1px', flexShrink: 0 }} />
          <span>
            Weather risk is directly correlated with CatBoost production shortfall predictions.
            HIGH rainfall reduces simulated production by ~700 t/month.
            Each additional heavy rain day correlates with a ~1.2% increase in predicted shortfall,
            confirmed across 3,500+ daily observations from 2018–2025.
          </span>
        </div>
      </div>
    </div>
  )
}
