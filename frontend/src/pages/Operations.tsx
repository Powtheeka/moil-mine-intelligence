import { useEffect, useState, useMemo } from 'react'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import { ChartContainer } from '@/components/ui/ChartContainer'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { loadTestPredictions, type PredictionRow } from '@/lib/data'
import { useDashboard } from '@/context/DashboardContext'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts'
import {
  Wrench, Timer, Activity, AlertOctagon, CheckCircle2,
  Clock, ShieldAlert, Cpu,
} from 'lucide-react'

// Custom tooltip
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
  const [rows, setRows] = useState<PredictionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
    <div className="space-y-4 animate-fade-in">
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
              {r}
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
        {/* Scenario Impact on Production */}
        <ChartContainer
          title="Operational Scenario Impact"
          subtitle="Predicted production & shortfall across operational modes (tonnes)"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={disruptionData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="category"
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                width={32}
              />
              <Tooltip content={<OperationsTooltip />} />
              <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)', paddingTop: '8px' }} iconSize={7} />
              <Bar dataKey="avgPredicted" name="Predicted Production" fill="var(--chart-predicted)" radius={[2, 2, 0, 0]} maxBarSize={20} />
              <Bar dataKey="avgShortfall" name="Predicted Shortfall" fill="var(--status-critical)" radius={[2, 2, 0, 0]} maxBarSize={20} />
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
            <LineChart data={lossCurveData} margin={{ top: 6, right: 14, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }} axisLine={false} tickLine={false} unit=" t" width={36} />
              <Tooltip content={<OperationsTooltip />} />
              <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)', paddingTop: '8px' }} iconSize={7} />
              <Line type="monotone" dataKey="downtimeLoss" name="Downtime Loss (70t/h)" stroke="var(--chart-predicted)" strokeWidth={1.75} dot={{ r: 3, fill: 'var(--chart-predicted)', strokeWidth: 0 }} />
              <Line type="monotone" dataKey="blastingLoss" name="Blasting Delay (50t/h)" stroke="var(--chart-actual)" strokeWidth={1.75} dot={{ r: 3, fill: 'var(--chart-actual)', strokeWidth: 0 }} />
              <Line type="monotone" dataKey="compoundLoss" name="Combined Loss (120t/h)" stroke="var(--status-critical)" strokeWidth={1.75} strokeDasharray="3 3" dot={{ r: 3, fill: 'var(--status-critical)', strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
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
    </div>
  )
}
