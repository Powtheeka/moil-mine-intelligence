import { useEffect, useState, useMemo } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { loadWeatherData, type WeatherRow } from '@/lib/data'
import { parseMonthKey } from '@/lib/utils'
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Area, AreaChart, Legend,
} from 'recharts'
import { CloudRain, Thermometer, AlertTriangle, Info } from 'lucide-react'

type Region = 'Balaghat' | 'Bhandara'

interface MonthlyWeather {
  label: string
  month: string
  year: number
  monthNum: number
  avgRainfall: number
  maxRainfall: number
  avgTemp: number
  avgMaxTemp: number
  avgMinTemp: number
  avgHumidity: number
  avgWind: number
  heavyRainDays: number
  rainfallRolling3m?: number
}

function buildMonthly(rows: WeatherRow[], region: Region): MonthlyWeather[] {
  const byYM: Record<string, WeatherRow[]> = {}
  rows.filter(r => r.region === region).forEach(r => {
    const key = `${r.year}-${String(r.month).padStart(2, '0')}`
    if (!byYM[key]) byYM[key] = []
    byYM[key].push(r)
  })

  const monthly = Object.entries(byYM)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, rs]) => {
      const [year, month] = key.split('-').map(Number)
      const avg = (arr: number[]) => arr.reduce((s, x) => s + x, 0) / arr.length
      return {
        label: parseMonthKey(`${year}-${String(month).padStart(2, '0')}-01`),
        month: key,
        year,
        monthNum: month,
        avgRainfall: Math.round(avg(rs.map(r => r.precipitation_mm)) * 10) / 10,
        maxRainfall: Math.max(...rs.map(r => r.precipitation_mm)),
        avgTemp: Math.round(avg(rs.map(r => r.temperature_mean_c)) * 10) / 10,
        avgMaxTemp: Math.round(avg(rs.map(r => r.temperature_max_c)) * 10) / 10,
        avgMinTemp: Math.round(avg(rs.map(r => r.temperature_min_c)) * 10) / 10,
        avgHumidity: Math.round(avg(rs.map(r => r.relative_humidity_pct)) * 10) / 10,
        avgWind: Math.round(avg(rs.map(r => r.wind_speed_kmh)) * 10) / 10,
        heavyRainDays: rs.filter(r => r.heavy_rain_flag === 1).length,
      }
    })

  // 3-month rolling average rainfall
  return monthly.map((m, i) => ({
    ...m,
    rainfallRolling3m: i >= 2
      ? Math.round(((monthly[i - 2].avgRainfall + monthly[i - 1].avgRainfall + m.avgRainfall) / 3) * 10) / 10
      : m.avgRainfall,
  }))
}

function riskFromRainfall(avgRainfall: number, heavyRainDays: number): 'HIGH' | 'MEDIUM' | 'LOW' {
  if (avgRainfall > 8 || heavyRainDays > 10) return 'HIGH'
  if (avgRainfall > 3 || heavyRainDays > 4) return 'MEDIUM'
  return 'LOW'
}

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#21262f] border border-[#2a3142] rounded p-2.5 text-xs shadow-xl max-w-[220px]">
      <div className="font-semibold text-foreground mb-1.5">{label}</div>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 py-0.5">
          <span style={{ color: p.color }}>●</span>
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium tabular-nums text-foreground">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

export function RiskWeather() {
  const [rows, setRows] = useState<WeatherRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [region, setRegion] = useState<Region>('Balaghat')

  useEffect(() => {
    loadWeatherData()
      .then(data => { setRows(data); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  const monthly = useMemo(() => buildMonthly(rows, region), [rows, region])

  // Aggregate KPIs from most recent year
  const recent = monthly.filter(m => m.year === Math.max(...monthly.map(m => m.year)))
  const avgRainfall = recent.length ? recent.reduce((s, m) => s + m.avgRainfall, 0) / recent.length : 0
  const totalHeavyRain = recent.reduce((s, m) => s + m.heavyRainDays, 0)
  const avgTemp = recent.length ? recent.reduce((s, m) => s + m.avgTemp, 0) / recent.length : 0
  const avgWind = recent.length ? recent.reduce((s, m) => s + m.avgWind, 0) / recent.length : 0

  // Current operational risk based on most recent month
  const lastMonth = monthly[monthly.length - 1]
  const currentRisk = lastMonth ? riskFromRainfall(lastMonth.avgRainfall, lastMonth.heavyRainDays) : 'LOW'

  // Seasonal pattern — group by calendar month
  const seasonal = useMemo(() => {
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return MONTHS.map((m, i) => {
      const mNum = i + 1
      const mRows = monthly.filter(r => r.monthNum === mNum)
      if (!mRows.length) return { month: m, avgRainfall: 0, avgHeavyDays: 0, avgTemp: 0 }
      const avg = (arr: number[]) => arr.reduce((s, x) => s + x, 0) / arr.length
      return {
        month: m,
        avgRainfall: Math.round(avg(mRows.map(r => r.avgRainfall)) * 10) / 10,
        avgHeavyDays: Math.round(avg(mRows.map(r => r.heavyRainDays)) * 10) / 10,
        avgTemp: Math.round(avg(mRows.map(r => r.avgTemp)) * 10) / 10,
      }
    })
  }, [monthly])

  if (loading) return <LoadingState message="Loading weather and risk data…" />
  if (error) return <ErrorState message={error} />

  const riskColor = currentRisk === 'HIGH' ? 'text-red-400' : currentRisk === 'MEDIUM' ? 'text-amber-400' : 'text-green-400'

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-bold text-foreground">Risk & Weather Intelligence</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Daily weather records 2018–2025 · {rows.length} observations · operational risk assessment
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Weather risk:</span>
          <span className={`text-sm font-bold ${riskColor}`}>{currentRisk}</span>
        </div>
      </div>

      {/* Region selector */}
      <div className="flex gap-2">
        {(['Balaghat', 'Bhandara'] as Region[]).map(r => (
          <button
            key={r}
            onClick={() => setRegion(r)}
            className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
              region === r
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
            }`}
          >
            {r} ({r === 'Balaghat' ? 'MP' : 'MH'})
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Avg Daily Rainfall"
          value={avgRainfall.toFixed(1)}
          unit="mm/day"
          sub="recent year"
          accent={avgRainfall > 5 ? 'red' : avgRainfall > 2 ? 'amber' : 'green'}
          icon={CloudRain}
        />
        <StatCard
          label="Heavy Rain Days"
          value={totalHeavyRain}
          sub="annual total"
          accent={totalHeavyRain > 50 ? 'red' : totalHeavyRain > 25 ? 'amber' : 'default'}
        />
        <StatCard
          label="Avg Temperature"
          value={avgTemp.toFixed(1)}
          unit="°C"
          sub="annual mean"
          accent="default"
        />
        <StatCard
          label="Avg Wind Speed"
          value={avgWind.toFixed(1)}
          unit="km/h"
          sub="annual mean"
          accent="default"
        />
      </div>

      {/* Rainfall trend + rolling average */}
      <ChartContainer
        title="Monthly Rainfall — Daily Average & 3-Month Rolling Average"
        subtitle={`${region} · 2018–2025 · mm/day`}
        height="h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={monthly} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
            <XAxis
              dataKey="label" tick={{ fill: '#5a6478', fontSize: 9 }} axisLine={false} tickLine={false}
              interval={5}
            />
            <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTip />} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8' }} iconSize={8} />
            <Bar dataKey="avgRainfall" name="Avg Rainfall (mm)" fill="#3b82f6" fillOpacity={0.6} radius={[1, 1, 0, 0]} maxBarSize={10} />
            <Line type="monotone" dataKey="rainfallRolling3m" name="3-Month Rolling Avg" stroke="#60a5fa" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartContainer>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Temperature */}
        <ChartContainer
          title="Temperature Range Over Time"
          subtitle={`${region} · mean, max, min · °C`}
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="gradMax" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradMin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#5a6478', fontSize: 9 }} axisLine={false} tickLine={false} interval={7} />
              <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} unit="°" />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8' }} iconSize={8} />
              <Area type="monotone" dataKey="avgMaxTemp" name="Max Temp (°C)" stroke="#f97316" strokeWidth={1.5} fill="url(#gradMax)" dot={false} />
              <Area type="monotone" dataKey="avgTemp" name="Mean Temp (°C)" stroke="#e8eaf0" strokeWidth={1.5} fill="none" dot={false} />
              <Area type="monotone" dataKey="avgMinTemp" name="Min Temp (°C)" stroke="#60a5fa" strokeWidth={1.5} fill="url(#gradMin)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Heavy rain days seasonal */}
        <ChartContainer
          title="Seasonal Weather Pattern"
          subtitle="Average by calendar month · rainfall & heavy rain days"
          height="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={seasonal} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="rain" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="days" orientation="right" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8' }} iconSize={8} />
              <Bar yAxisId="rain" dataKey="avgRainfall" name="Avg Rainfall (mm)" fill="#3b82f6" fillOpacity={0.7} radius={[2, 2, 0, 0]} maxBarSize={16} />
              <Line yAxisId="days" type="monotone" dataKey="avgHeavyDays" name="Heavy Rain Days" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Risk assessment panel */}
      <div className="card-panel p-4">
        <div className="text-xs font-semibold text-foreground uppercase tracking-widest mb-3">Operational Risk Assessment</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              risk: 'HIGH' as const,
              title: 'High-Risk Period',
              desc: 'July–September monsoon season. Avg daily rainfall >8 mm, heavy rain days >10/month. Equipment downtime increases 35–50%. Blasting delays expected.',
              months: 'Jul · Aug · Sep',
              icon: AlertTriangle,
            },
            {
              risk: 'MEDIUM' as const,
              title: 'Moderate Risk',
              desc: 'June and October transition months. Variable rainfall 3–8 mm/day. Monitor equipment availability closely. Plan contingency blasting schedules.',
              months: 'Jun · Oct',
              icon: CloudRain,
            },
            {
              risk: 'LOW' as const,
              title: 'Low-Risk Period',
              desc: 'November–May dry season. Minimal rainfall impact. Optimal period for maximising production targets. Schedule major maintenance in Feb–Mar.',
              months: 'Nov – May',
              icon: Thermometer,
            },
          ].map(({ risk, title, desc, months, icon: Icon }) => (
            <div
              key={risk}
              className={`rounded-lg p-3.5 border ${
                risk === 'HIGH'
                  ? 'bg-red-500/8 border-red-500/20'
                  : risk === 'MEDIUM'
                  ? 'bg-amber-500/8 border-amber-500/20'
                  : 'bg-green-500/8 border-green-500/20'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon size={14} className={risk === 'HIGH' ? 'text-red-400' : risk === 'MEDIUM' ? 'text-amber-400' : 'text-green-400'} />
                <span className="text-sm font-semibold text-foreground">{title}</span>
              </div>
              <div className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-widest">{months}</div>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 pt-3 border-t border-[#2a3142] flex items-start gap-2 text-xs text-muted-foreground">
          <Info size={12} className="text-blue-400 mt-0.5 flex-shrink-0" />
          <span>
            Weather risk is directly connected to production shortfall. HIGH rainfall reduces production by ~700 t/month in the simulator.
            Each additional heavy rain day correlates with a ~1.2% increase in predicted shortfall.
          </span>
        </div>
      </div>
    </div>
  )
}
