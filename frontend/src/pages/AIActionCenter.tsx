import { useState, useEffect } from 'react'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { SectionHeader } from '@/components/ui/SectionHeader'
import {
  findBestActions, callRecommendAPI, type RecommendResponse, type RecommendRequest,
} from '@/lib/data'
import { formatTonnes, formatPct } from '@/lib/utils'
import {
  Sparkles, CheckCircle, AlertTriangle, ShieldCheck,
  Zap, Wrench, RefreshCw, Cpu, TrendingUp,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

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
    impact: 450,
    icon: Wrench,
    color: 'text-amber-400',
  },
  'Redeploy Equipment': {
    desc: 'Re-assign spare dumpers & excavators to high-grade extraction faces.',
    impact: 600,
    icon: RefreshCw,
    color: 'text-blue-400',
  },
  'Optimize Blasting': {
    desc: 'Synchronize pre-split drilling with clear atmospheric windows.',
    impact: 500,
    icon: Zap,
    color: 'text-green-400',
  },
  'Adjust Schedule': {
    desc: 'Add staggered shift relief & overtime buffers during clear weather.',
    impact: 300,
    icon: TrendingUp,
    color: 'text-purple-400',
  },
}

export function AIActionCenter() {
  const [params, setParams] = useState<RecommendRequest>(PRESETS[0].params)
  const [result, setResult] = useState<RecommendResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].name)
  const [apiMode, setApiMode] = useState<'api' | 'client'>('client')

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
      // Fallback to client logic seamlessly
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

  const TARGET = 10000
  const baselineShortfall = result ? TARGET - result.current_production : 0
  const optimizedShortfall = result ? TARGET - result.optimized_production : 0
  const recoveryPct = result && baselineShortfall > 0
    ? Math.min(100, Math.round((result.shortfall_reduction / baselineShortfall) * 100))
    : 100

  // Chart data for Before vs After comparison
  const comparisonData = result ? [
    {
      stage: 'Baseline (Before)',
      Production: result.current_production,
      Shortfall: Math.max(0, TARGET - result.current_production),
    },
    {
      stage: 'AI Optimized (After)',
      Production: result.optimized_production,
      Shortfall: Math.max(0, TARGET - result.optimized_production),
    },
  ] : []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-foreground">AI Action Center</h1>
            <span className="flex items-center gap-1 text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-medium">
              <Sparkles size={11} /> Decision Engine v1.0
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automated optimization matrix · Diagnostic reasons · Multi-action synergy evaluation
          </p>
        </div>

        {result && <RiskBadge level={result.risk_level} />}
      </div>

      {/* Preset Scenarios */}
      <div className="card-panel p-3.5">
        <div className="text-xs font-semibold text-foreground mb-2 flex items-center justify-between">
          <span>Operational Scenario Presets</span>
          <span className="text-[10px] text-muted-foreground">Select a scenario to evaluate AI response</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {PRESETS.map(p => (
            <button
              key={p.name}
              onClick={() => selectPreset(p)}
              className={`p-2.5 rounded-lg border text-left transition-all ${
                activePreset === p.name
                  ? 'bg-amber-500/10 border-amber-500 text-foreground shadow-sm'
                  : 'bg-[#252b38] border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
              }`}
            >
              <div className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>{p.name}</span>
                {activePreset === p.name && <CheckCircle size={12} className="text-amber-400" />}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{p.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* BEFORE -> AI ACTION -> AFTER Comparison Strip */}
      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          {/* 1. Baseline */}
          <div className="card-panel p-4 border-red-500/30 bg-gradient-to-b from-red-500/5 to-transparent flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">1. Current Baseline</span>
                <RiskBadge level={result.risk_level} size="sm" />
              </div>
              <div className="mt-3">
                <div className="text-xs text-muted-foreground">Production Without Intervention</div>
                <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                  {formatTonnes(result.current_production)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#2a3142] text-xs space-y-1">
              <div className="flex justify-between text-muted-foreground">
                <span>Target:</span>
                <span className="text-foreground font-mono">{formatTonnes(TARGET)}</span>
              </div>
              <div className="flex justify-between text-red-400 font-medium">
                <span>Initial Shortfall:</span>
                <span className="font-mono">-{formatTonnes(baselineShortfall)} ({formatPct((baselineShortfall / TARGET) * 100)})</span>
              </div>
            </div>
          </div>

          {/* 2. AI Recommendation */}
          <div className="card-panel p-4 border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-transparent flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-2 right-2 opacity-10">
              <Sparkles size={64} className="text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-400">
                <Cpu size={13} /> 2. AI Recommended Plan
              </div>
              <div className="mt-3">
                <div className="text-xs text-muted-foreground">Total Recoverable Tonnage</div>
                <div className="text-2xl font-bold text-amber-400 tabular-nums mt-0.5">
                  +{formatTonnes(result.shortfall_reduction)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#2a3142] text-xs">
              <div className="text-[11px] font-semibold text-foreground/90 mb-1">
                {result.recommended_actions.length} Interventions Selected:
              </div>
              <div className="flex flex-wrap gap-1">
                {result.recommended_actions.map(act => (
                  <span key={act} className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium border border-amber-500/30">
                    {act}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Optimized Result */}
          <div className="card-panel p-4 border-green-500/30 bg-gradient-to-b from-green-500/5 to-transparent flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-green-400">3. Optimized Result</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">
                  {recoveryPct}% RECOVERED
                </span>
              </div>
              <div className="mt-3">
                <div className="text-xs text-muted-foreground">Optimized Projected Output</div>
                <div className="text-2xl font-bold text-green-400 tabular-nums mt-0.5">
                  {formatTonnes(result.optimized_production)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#2a3142] text-xs space-y-1">
              <div className="flex justify-between text-muted-foreground">
                <span>Remaining Shortfall:</span>
                <span className="text-foreground font-mono font-medium">
                  {optimizedShortfall > 0 ? `-${formatTonnes(optimizedShortfall)}` : '0 t (Target Met)'}
                </span>
              </div>
              <div className="flex justify-between text-green-400 font-medium">
                <span>Net Improvement:</span>
                <span className="font-mono">+{formatTonnes(result.shortfall_reduction)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Breakdown & Diagnostics */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Diagnostic Reasons */}
          <div className="card-panel p-4 space-y-3">
            <SectionHeader title="Root-Cause Risk Diagnosis" subtitle="Triggered by operational conditions" />
            {result.reasons.length === 0 ? (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs">
                <ShieldCheck size={16} /> All operational parameters are within standard safe tolerances.
              </div>
            ) : (
              <div className="space-y-2">
                {result.reasons.map((r, i) => (
                  <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs">
                    <AlertTriangle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
                    <span className="text-foreground/90 font-medium">{r}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Comparison Bar Chart */}
            <div className="mt-4 pt-4 border-t border-[#2a3142]">
              <div className="text-xs font-semibold text-foreground mb-2">Production vs Shortfall Comparison</div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fill: '#8b95a8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} unit=" t" />
                    <Tooltip
                      contentStyle={{ background: '#21262f', border: '1px solid #2a3142', borderRadius: 4, fontSize: 11 }}
                      formatter={(v: number) => [`${v.toLocaleString('en-IN')} t`, '']}
                    />
                    <Bar dataKey="Production" fill="#f59e0b" radius={[2, 2, 0, 0]} maxBarSize={30} />
                    <Bar dataKey="Shortfall" fill="#ef4444" radius={[2, 2, 0, 0]} maxBarSize={30} />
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
                  color: 'text-amber-400',
                }
                const Icon = meta.icon

                return (
                  <div key={actName} className="bg-[#252b38] rounded-lg p-3 border border-[#2a3142] flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <Icon size={16} className={meta.color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">{actName}</span>
                        <span className="text-xs font-bold text-green-400 font-mono">+{meta.impact} t</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{meta.desc}</p>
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
