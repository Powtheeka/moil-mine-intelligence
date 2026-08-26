import { useState, useEffect } from 'react'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { SectionHeader } from '@/components/ui/SectionHeader'
import {
  findBestActions, callRecommendAPI, type RecommendResponse, type RecommendRequest, MOIL_AVG_MONTHLY_TARGET,
} from '@/lib/data'
import { formatTonnes, formatPct } from '@/lib/utils'
import { useDashboard } from '@/context/DashboardContext'
import {
  Sparkles, CheckCircle, AlertTriangle, ShieldCheck,
  Zap, Wrench, RefreshCw, Cpu, TrendingUp,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'

interface ScenarioPreset {
  name: string
  desc: string
  params: RecommendRequest
}

const PRESETS: ScenarioPreset[] = [
  {
    name: 'Heavy Monsoon & Breakdown',
    desc: 'High rainfall with 7h equipment downtime and 3h blasting delay',
    params: { rainfall_level: 'HIGH', downtime: 7, availability: 52, blasting_delay: 3 },
  },
  {
    name: 'Equipment Failure Crisis',
    desc: 'Moderate rain, critical downtime 9h, low availability 45%',
    params: { rainfall_level: 'MEDIUM', downtime: 9, availability: 45, blasting_delay: 2 },
  },
  {
    name: 'Blasting Schedule Bottleneck',
    desc: 'Low rainfall, normal equipment, severe blasting delay 4h',
    params: { rainfall_level: 'LOW', downtime: 3, availability: 70, blasting_delay: 4 },
  },
  {
    name: 'Standard Operational Baseline',
    desc: 'Low rainfall, 2h downtime, 85% availability, 1h blasting delay',
    params: { rainfall_level: 'LOW', downtime: 2, availability: 85, blasting_delay: 1 },
  },
]

const ACTION_METADATA: Record<string, { desc: string; impact: number; icon: typeof Wrench; color: string }> = {
  'Reduce Downtime': {
    desc: 'Deploy fast-response maintenance crew; streamline spares inventory.',
    impact: 3240,
    icon: Wrench,
    color: 'var(--amber-light)',
  },
  'Redeploy Equipment': {
    desc: 'Re-assign spare dumpers & excavators to high-grade extraction faces.',
    impact: 4320,
    icon: RefreshCw,
    color: 'var(--chart-actual)',
  },
  'Optimize Blasting': {
    desc: 'Synchronize pre-split drilling with clear atmospheric windows.',
    impact: 3600,
    icon: Zap,
    color: 'var(--status-ok)',
  },
  'Adjust Schedule': {
    desc: 'Add staggered shift relief & overtime buffers during clear weather.',
    impact: 2160,
    icon: TrendingUp,
    color: 'var(--amber)',
  },
}

export function AIActionCenter() {
  const { region, scenario } = useDashboard()
  const [params, setParams] = useState<RecommendRequest>(PRESETS[0].params)
  const [result, setResult] = useState<RecommendResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].name)
  const [apiMode] = useState<'api' | 'client'>('client')

  // Run recommendation
  const runRecommendation = async (req: RecommendRequest) => {
    setLoading(true)
    try {
      if (apiMode === 'api') {
        const res = await callRecommendAPI(req)
        setResult(res)
      } else {
        const res = findBestActions(req.rainfall_level, req.downtime, req.availability, req.blasting_delay)
        setResult(res)
      }
    } catch {
      const res = findBestActions(req.rainfall_level, req.downtime, req.availability, req.blasting_delay)
      setResult(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    runRecommendation(params)
  }, [params, apiMode])

  const selectPreset = (preset: ScenarioPreset) => {
    setActivePreset(preset.name)
    setParams(preset.params)
  }

  const TARGET = MOIL_AVG_MONTHLY_TARGET
  const baselineShortfall = result ? TARGET - result.current_production : 0
  const optimizedShortfall = result ? TARGET - result.optimized_production : 0
  const recoveryPct = result && baselineShortfall > 0
    ? Math.min(100, Math.round((result.shortfall_reduction / baselineShortfall) * 100))
    : 100

  // Chart data for Before vs After comparison
  const comparisonData = result ? [
    {
      stage: '1. Baseline',
      Production: result.current_production,
      Shortfall: Math.max(0, TARGET - result.current_production),
    },
    {
      stage: '2. AI Optimized',
      Production: result.optimized_production,
      Shortfall: Math.max(0, TARGET - result.optimized_production),
    },
  ] : []

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="page-title">AI Action Center</h1>
            <span
              className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-sm"
              style={{
                background: 'var(--amber-dim)',
                color: 'var(--amber-light)',
                border: '1px solid var(--amber-border)',
              }}
            >
              <Sparkles size={11} /> Decision Engine v1.0
            </span>
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Automated optimization matrix · Root-cause diagnostics · Multi-action synergy evaluation
            {region !== 'All' && <span style={{ color: 'var(--amber)', marginLeft: 6 }}>· {region}</span>}
            {scenario !== 'Normal' && <span style={{ color: 'var(--amber-light)', marginLeft: 6 }}>· {scenario} scenario active in Production Intelligence</span>}
          </p>
        </div>

        {result && <RiskBadge level={result.risk_level} />}
      </div>

      {/* ── Preset Scenarios ────────────────────────────────────────────────── */}
      <div className="card-panel p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="section-title">Operational Scenario Presets</span>
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Select a scenario to evaluate AI response</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {PRESETS.map(p => {
            const isActive = activePreset === p.name
            return (
              <button
                key={p.name}
                onClick={() => selectPreset(p)}
                className="p-3 rounded-md text-left transition-all"
                style={{
                  background: isActive ? 'var(--surface-3)' : 'var(--surface-2)',
                  border: isActive ? '1px solid var(--amber-border)' : '1px solid var(--border-subtle)',
                  boxShadow: isActive ? '0 0 12px rgba(196,130,10,0.12)' : 'none',
                }}
              >
                <div className="text-xs font-semibold flex items-center justify-between" style={{ color: isActive ? 'var(--amber-light)' : 'var(--text-primary)' }}>
                  <span>{p.name}</span>
                  {isActive && <CheckCircle size={12} style={{ color: 'var(--amber-light)' }} />}
                </div>
                <div className="text-[11px] mt-1 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{p.desc}</div>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── BEFORE -> AI ACTION -> AFTER Comparison Strip ───────────────────── */}
      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          {/* 1. Baseline */}
          <div
            className="card-panel p-4 flex flex-col justify-between"
            style={{ borderTop: '2px solid var(--status-critical)' }}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--status-critical)' }}>
                  1. Current Baseline
                </span>
                <RiskBadge level={result.risk_level} size="sm" />
              </div>
              <div className="mt-3">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Production Without Intervention</div>
                <div className="text-2xl font-bold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {formatTonnes(result.current_production)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 text-xs space-y-1" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <div className="flex justify-between" style={{ color: 'var(--text-muted)' }}>
                <span>Target:</span>
                <span className="font-coord" style={{ color: 'var(--text-primary)' }}>{formatTonnes(TARGET)}</span>
              </div>
              <div className="flex justify-between font-medium" style={{ color: 'var(--status-critical)' }}>
                <span>Initial Shortfall:</span>
                <span className="font-coord">-{formatTonnes(baselineShortfall)} ({formatPct((baselineShortfall / TARGET) * 100)})</span>
              </div>
            </div>
          </div>

          {/* 2. AI Recommendation */}
          <div
            className="card-panel p-4 flex flex-col justify-between relative overflow-hidden"
            style={{ borderTop: '2px solid var(--amber)' }}
          >
            <div className="absolute top-2 right-2 opacity-5 pointer-events-none">
              <Sparkles size={72} style={{ color: 'var(--amber)' }} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--amber-light)' }}>
                <Cpu size={12} /> 2. AI Recommended Plan
              </div>
              <div className="mt-3">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Recoverable Tonnage</div>
                <div className="text-2xl font-bold tabular-nums mt-0.5" style={{ color: 'var(--amber-light)' }}>
                  +{formatTonnes(result.shortfall_reduction)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 text-xs" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {result.recommended_actions.length} Interventions Selected:
              </div>
              <div className="flex flex-wrap gap-1">
                {result.recommended_actions.map(act => (
                  <span
                    key={act}
                    className="text-[10px] px-2 py-0.5 rounded-sm font-medium"
                    style={{
                      background: 'var(--amber-dim)',
                      color: 'var(--amber-light)',
                      border: '1px solid var(--amber-border)',
                    }}
                  >
                    {act}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Optimized Result */}
          <div
            className="card-panel p-4 flex flex-col justify-between"
            style={{ borderTop: '2px solid var(--status-ok)' }}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--status-ok)' }}>
                  3. Optimized Result
                </span>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-sm"
                  style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--status-ok)' }}
                >
                  {recoveryPct}% RECOVERED
                </span>
              </div>
              <div className="mt-3">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Optimized Projected Output</div>
                <div className="text-2xl font-bold tabular-nums mt-0.5" style={{ color: 'var(--status-ok)' }}>
                  {formatTonnes(result.optimized_production)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 text-xs space-y-1" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <div className="flex justify-between" style={{ color: 'var(--text-muted)' }}>
                <span>Remaining Shortfall:</span>
                <span className="font-coord font-medium" style={{ color: 'var(--text-primary)' }}>
                  {optimizedShortfall > 0 ? `-${formatTonnes(optimizedShortfall)}` : '0 t (Target Met)'}
                </span>
              </div>
              <div className="flex justify-between font-medium" style={{ color: 'var(--status-ok)' }}>
                <span>Net Improvement:</span>
                <span className="font-coord">+{formatTonnes(result.shortfall_reduction)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Action Breakdown & Diagnostics ──────────────────────────────────── */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Diagnostic Reasons & Comparison Chart */}
          <div className="card-panel p-4 space-y-3">
            <SectionHeader title="Root-Cause Risk Diagnosis" subtitle="Triggered by operational conditions" />
            {result.reasons.length === 0 ? (
              <div
                className="flex items-center gap-2 p-3 rounded-md text-xs"
                style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', color: 'var(--status-ok)' }}
              >
                <ShieldCheck size={15} /> All operational parameters are within standard safe tolerances.
              </div>
            ) : (
              <div className="space-y-2">
                {result.reasons.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 p-2.5 rounded-md text-xs"
                    style={{ background: 'rgba(224,82,82,0.08)', border: '1px solid rgba(224,82,82,0.2)' }}
                  >
                    <AlertTriangle size={13} style={{ color: 'var(--status-critical)', marginTop: '2px', flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{r}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Comparison Bar Chart */}
            <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <div className="section-title mb-2">Production vs Shortfall Comparison</div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="0" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} unit=" t" />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '6px',
                        fontSize: 11,
                        color: 'var(--text-primary)',
                      }}
                      formatter={(v: number) => [`${v.toLocaleString('en-IN')} t`, '']}
                    />
                    <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)', paddingTop: 4 }} iconSize={7} />
                    <Bar dataKey="Production" fill="var(--chart-predicted)" radius={[2, 2, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="Shortfall" fill="var(--status-critical)" radius={[2, 2, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Action Impact Breakdown */}
          <div className="card-panel p-4 space-y-3">
            <SectionHeader title="Recommended Intervention Details" subtitle="Calculated contribution to shortfall reduction" />
            <div className="space-y-2.5">
              {result.recommended_actions.map(actName => {
                const meta = ACTION_METADATA[actName] || {
                  desc: 'Operational intervention approved by decision matrix.',
                  impact: 300,
                  icon: Zap,
                  color: 'var(--amber-light)',
                }
                const Icon = meta.icon

                return (
                  <div
                    key={actName}
                    className="p-3 rounded-md flex items-start gap-3"
                    style={{ background: 'var(--surface-3)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div
                      className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0"
                      style={{ background: 'var(--surface-0)', border: '1px solid var(--border-mid)' }}
                    >
                      <Icon size={14} style={{ color: meta.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{actName}</span>
                        <span className="text-xs font-bold font-coord" style={{ color: 'var(--status-ok)' }}>+{meta.impact} t</span>
                      </div>
                      <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{meta.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
