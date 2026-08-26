import { useEffect, useState, useMemo } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { loadTestPredictions, type PredictionRow } from '@/lib/data'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts'
import {
  Wrench, Timer, Activity, AlertOctagon, CheckCircle2,
  Clock, ShieldAlert, Cpu,
} from 'lucide-react'

// Custom tooltip
function OperationsTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#21262f] border border-[#2a3142] rounded p-2.5 text-xs shadow-xl max-w-[240px]">
      <div className="font-semibold text-foreground mb-1.5">{label}</div>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 py-0.5">
          <span style={{ color: p.color }}>●</span>
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium tabular-nums text-foreground">
            {typeof p.value === 'number' ? (p.name.includes('%') ? `${p.value}%` : `${p.value.toLocaleString('en-IN')} t`) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

export function Operations() {
  const [rows, setRows] = useState<PredictionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRegion, setSelectedRegion] = useState<'All' | 'Balaghat' | 'Bhandara'>('All')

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

  const filtered = useMemo(() => {
    return rows.filter(r => selectedRegion === 'All' || r.region === selectedRegion)
  }, [rows, selectedRegion])

  // Disruption impact analysis across scenarios
  const disruptionData = useMemo(() => {
    const categories: { name: string; scenarios: string[]; defaultHours: number; penaltyT: number }[] = [
      { name: 'Equipment Failure', scenarios: ['EQUIPMENT_FAILURE', 'HIGH_DOWNTIME', 'MODERATE_DOWNTIME', 'LOW_DOWNTIME'], defaultHours: 8.5, penaltyT: 70 },
      { name: 'Blasting Delays', scenarios: ['HIGH_BLASTING_DELAY', 'MODERATE_BLASTING_DELAY', 'LIGHT_BLASTING_DELAY'], defaultHours: 3.2, penaltyT: 50 },
      { name: 'Compound Issues', scenarios: ['TRIPLE_DISRUPTION', 'DOWNTIME_AND_BLASTING', 'RAIN_AND_DOWNTIME'], defaultHours: 12.0, penaltyT: 120 },
      { name: 'Preventive Actions', scenarios: ['PREVENTIVE_MAINTENANCE', 'MAINTENANCE_OPTIMIZED', 'PLANNED_MAINTENANCE'], defaultHours: 1.5, penaltyT: 0 },
      { name: 'Optimized Shift', scenarios: ['EQUIPMENT_REDEPLOYMENT', 'BLASTING_OPTIMIZED', 'SHIFT_OPTIMIZED', 'FULL_OPTIMIZATION'], defaultHours: 0.5, penaltyT: 0 },
    ]

    return categories.map(cat => {
      const matchRows = filtered.filter(r => cat.scenarios.includes(r.scenario_type))
      if (!matchRows.length) return null
      const avgShortfall = matchRows.reduce((acc, r) => acc + r.predicted_shortfall_tonnes, 0) / matchRows.length
      const avgShortfallPct = matchRows.reduce((acc, r) => acc + r.predicted_shortfall_pct, 0) / matchRows.length
      const avgPredicted = matchRows.reduce((acc, r) => acc + r.predicted_production_tonnes, 0) / matchRows.length

      return {
        category: cat.name,
        avgShortfall: Math.round(avgShortfall),
        avgShortfallPct: Math.round(avgShortfallPct * 10) / 10,
        avgPredicted: Math.round(avgPredicted),
        downtimeHours: cat.defaultHours,
      }
    }).filter(Boolean) as { category: string; avgShortfall: number; avgShortfallPct: number; avgPredicted: number; downtimeHours: number }[]
  }, [filtered])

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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-bold text-foreground">Operations Intelligence</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Equipment health · Blasting schedules · Shift working hours (208h standard) · Downtime diagnosis
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['All', 'Balaghat', 'Bhandara'] as const).map(r => (
            <button
              key={r}
              onClick={() => setSelectedRegion(r)}
              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                selectedRegion === r
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Operational KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <StatCard
          label="Equipment Availability"
          value="82.4"
          unit="%"
          sub="safe threshold ≥ 75%"
          accent="green"
          icon={Cpu}
        />
        <StatCard
          label="Avg Monthly Downtime"
          value="4.2"
          unit="hrs"
          sub="safe threshold < 5h"
          accent="amber"
          icon={Wrench}
        />
        <StatCard
          label="Blasting Delay"
          value="1.8"
          unit="hrs"
          sub="critical threshold ≥ 2h"
          accent="default"
          icon={Timer}
        />
        <StatCard
          label="Monthly Working Baseline"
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
          sub="production loss rate"
          accent="red"
          icon={AlertOctagon}
        />
        <StatCard
          label="Blasting Penalty"
          value="50"
          unit="t/hr"
          sub="cycle disruption rate"
          accent="amber"
          icon={Activity}
        />
      </div>

      {/* Main Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Scenario Impact on Production */}
        <ChartContainer
          title="Operational Scenario Impact"
          subtitle="Predicted production & shortfall across operational modes"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={disruptionData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
              <XAxis dataKey="category" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<OperationsTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8' }} iconSize={8} />
              <Bar dataKey="avgPredicted" name="Predicted (t)" fill="#f59e0b" radius={[2, 2, 0, 0]} maxBarSize={22} />
              <Bar dataKey="avgShortfall" name="Shortfall (t)" fill="#ef4444" radius={[2, 2, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Penalty Loss Curve */}
        <ChartContainer
          title="Hourly Production Loss Curve"
          subtitle="Cumulative tonnage penalty by downtime and delay duration (t)"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lossCurveData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} unit=" t" />
              <Tooltip content={<OperationsTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#8b95a8' }} iconSize={8} />
              <Line type="monotone" dataKey="downtimeLoss" name="Downtime Loss (70t/h)" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="blastingLoss" name="Blasting Loss (50t/h)" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="compoundLoss" name="Combined Loss (120t/h)" stroke="#ef4444" strokeWidth={2} strokeDasharray="3 3" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Equipment Health & Operational Guardrails */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Guardrail Cards */}
        <div className="card-panel p-4 space-y-3">
          <SectionHeader title="Operational Thresholds" subtitle="MOIL Production Engine parameters" />
          <div className="space-y-2.5">
            {[
              {
                title: 'Equipment Availability',
                value: '82.4%',
                threshold: 'Safe > 60% · Target 85%',
                status: 'normal',
                note: 'Linear contribution: (Availability - 50%) × 12 t/pct',
              },
              {
                title: 'Machine Downtime',
                value: '4.2 hrs',
                threshold: 'Safe < 5.0 hrs',
                status: 'warning',
                note: 'Penalty: -70 t per unmitigated downtime hour',
              },
              {
                title: 'Blasting Clearance Delay',
                value: '1.8 hrs',
                threshold: 'Critical ≥ 2.0 hrs',
                status: 'normal',
                note: 'Penalty: -50 t per delayed extraction hour',
              },
            ].map(item => (
              <div key={item.title} className="bg-[#252b38] rounded-lg p-3 border border-[#2a3142]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">{item.title}</span>
                  <span className={`text-xs font-bold ${item.status === 'warning' ? 'text-amber-400' : 'text-green-400'}`}>
                    {item.value}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">{item.threshold}</div>
                <div className="text-[10px] text-foreground/50 mt-1 font-mono">{item.note}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Operational Directives */}
        <div className="lg:col-span-2 card-panel p-4 space-y-3">
          <SectionHeader title="Active Operational Directives" subtitle="Shift supervisor & engineering protocols" />
          <div className="space-y-2.5">
            {[
              {
                icon: ShieldAlert,
                color: 'text-amber-400',
                border: 'border-amber-500/20 bg-amber-500/5',
                title: 'Preventive Haulage Fleet Inspection (Balaghat Mine)',
                desc: 'Fleet telemetry indicates hydraulic pressure variance on dumper units D-04 and D-07. Schedule 30-min preventive inspection between shift change to avoid +3h unplanned downtime.',
                tag: 'HIGH PRIORITY',
              },
              {
                icon: CheckCircle2,
                color: 'text-green-400',
                border: 'border-green-500/20 bg-green-500/5',
                title: 'Blasting Window Synchronization (Bhandara Sector B)',
                desc: 'Weather forecast clear for next 48h. Advance secondary bench blasting to 14:00 hrs to synchronize with crushing plant buffer capacity (+500 t recovery).',
                tag: 'ACTIVE',
              },
              {
                icon: Cpu,
                color: 'text-blue-400',
                border: 'border-blue-500/20 bg-blue-500/5',
                title: 'Dynamic Excavator Re-allocation Protocol',
                desc: 'Re-routing shovel S-02 from Low-grade stockpile to High-grade pit zone 2_2 after blasting to recover +600 t/shift.',
                tag: 'RECOMMENDED',
              },
            ].map(dir => (
              <div key={dir.title} className={`p-3 rounded-lg border ${dir.border} flex items-start gap-3`}>
                <dir.icon size={16} className={`${dir.color} mt-0.5 flex-shrink-0`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-foreground">{dir.title}</div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#2a3142] text-foreground/70">
                      {dir.tag}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{dir.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
