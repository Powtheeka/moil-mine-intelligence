import { useState, useMemo } from 'react'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { ChartContainer } from '@/components/ui/ChartContainer'
import {
  simulateProduction, findBestActions, type RecommendResponse, MOIL_AVG_MONTHLY_TARGET,
} from '@/lib/data'
import { formatTonnes } from '@/lib/utils'
import { useDashboard } from '@/context/DashboardContext'
import {
  RefreshCcw, Sparkles, Check,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine, Cell,
} from 'recharts'
import { PageTransition } from '@/components/ui/Motion'

export function WhatIfSimulator() {
  const { region, scenario } = useDashboard()
  // Input parameters
  const [rainfall, setRainfall] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM')
  const [downtime, setDowntime] = useState<number>(6)
  const [availability, setAvailability] = useState<number>(65)
  const [blastingDelay, setBlastingDelay] = useState<number>(3)

  // Manual action toggles
  const [manualActions, setManualActions] = useState({
    reduce_downtime: false,
    redeploy_equipment: false,
    optimize_blasting: false,
    adjust_schedule: false,
  })

  const TARGET = MOIL_AVG_MONTHLY_TARGET

  // 1. Current Baseline (no manual actions)
  const baselineProduction = useMemo(() => {
    return simulateProduction(rainfall, downtime, availability, blastingDelay, {})
  }, [rainfall, downtime, availability, blastingDelay])

  // 2. User Simulated Production (with manual toggles)
  const userProduction = useMemo(() => {
    return simulateProduction(rainfall, downtime, availability, blastingDelay, manualActions)
  }, [rainfall, downtime, availability, blastingDelay, manualActions])

  // 3. AI Optimized Best Output
  const aiOptimization: RecommendResponse = useMemo(() => {
    return findBestActions(rainfall, downtime, availability, blastingDelay)
  }, [rainfall, downtime, availability, blastingDelay])

  const toggleAction = (key: keyof typeof manualActions) => {
    setManualActions(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const applyAIOptimization = () => {
    setManualActions({
      reduce_downtime: aiOptimization.recommended_actions.includes('Reduce Downtime'),
      redeploy_equipment: aiOptimization.recommended_actions.includes('Redeploy Equipment'),
      optimize_blasting: aiOptimization.recommended_actions.includes('Optimize Blasting'),
      adjust_schedule: aiOptimization.recommended_actions.includes('Adjust Schedule'),
    })
  }

  const resetSimulation = () => {
    setRainfall('LOW')
    setDowntime(2)
    setAvailability(85)
    setBlastingDelay(1)
    setManualActions({
      reduce_downtime: false,
      redeploy_equipment: false,
      optimize_blasting: false,
      adjust_schedule: false,
    })
  }

  // Shortfalls
  const baselineShortfall = TARGET - baselineProduction
  const userShortfall = TARGET - userProduction
  const aiShortfall = TARGET - aiOptimization.optimized_production

  const userImprovement = userProduction - baselineProduction

  // Risk determination
  const currentRisk: 'LOW' | 'MEDIUM' | 'HIGH' =
    baselineProduction >= MOIL_AVG_MONTHLY_TARGET * 0.92 ? 'LOW'
    : baselineProduction >= MOIL_AVG_MONTHLY_TARGET * 0.82 ? 'MEDIUM'
    : 'HIGH'

  // Chart comparison data
  const comparisonData = [
    { name: '1. Baseline', production: baselineProduction, shortfall: baselineShortfall, fill: 'var(--status-critical)' },
    { name: '2. User Simulation', production: userProduction, shortfall: userShortfall, fill: 'var(--chart-actual)' },
    { name: '3. AI Optimized', production: aiOptimization.optimized_production, shortfall: aiShortfall, fill: 'var(--status-ok)' },
  ]

  return (
    <PageTransition className="space-y-4">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">What-If Simulator</h1>
          <p className="mt-1" style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}>
            Interactive scenario modeling · Production shortfall simulation · Operational constraint solver
            {region !== 'All' && <span style={{ color: 'var(--amber-light)', marginLeft: 6 }}>· {region}</span>}
            {scenario !== 'Normal' && <span style={{ color: 'var(--chart-actual)', marginLeft: 6 }}>· {scenario}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetSimulation}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border-mid)',
              color: 'var(--text-secondary)',
            }}
          >
            <RefreshCcw size={11} /> Reset Defaults
          </button>
          <RiskBadge level={currentRisk} />
        </div>
      </div>

      {/* ── Main Simulator Grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Environmental & Operational Inputs */}
          <div className="card-panel p-4 space-y-3.5">
            <SectionHeader title="Operational Inputs" subtitle="Modify parameters to observe impact" />

            {/* 1. Rainfall */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="section-title">Rainfall Intensity</span>
                <span className="font-semibold tabular-nums" style={{ fontSize: '11px', color: 'var(--text-primary)' }}>
                  {rainfall} ({rainfall === 'HIGH' ? '-5,040 t' : rainfall === 'MEDIUM' ? '-2,160 t' : '0 t'})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['LOW', 'MEDIUM', 'HIGH'] as const).map(lvl => (
                  <button
                    key={lvl}
                    onClick={() => setRainfall(lvl)}
                    className="py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer"
                    style={{
                      background: rainfall === lvl ? 'var(--amber-dim)' : 'var(--surface-3)',
                      border: rainfall === lvl ? '1px solid var(--amber)' : '1px solid var(--border-subtle)',
                      color: rainfall === lvl ? 'var(--amber-light)' : 'var(--text-muted)',
                      fontWeight: rainfall === lvl ? 600 : 500,
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Downtime Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="section-title">Equipment Downtime</span>
                <span className="font-coord font-semibold" style={{ fontSize: '11px', color: 'var(--amber-light)' }}>
                  {downtime} hrs (-{(downtime * 504).toLocaleString('en-IN')} t)
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="15"
                step="1"
                value={downtime}
                onChange={e => setDowntime(Number(e.target.value))}
                className="w-full accent-amber-500 h-1.5 rounded-sm cursor-pointer"
                style={{ background: 'var(--surface-4)' }}
              />
              <div className="flex justify-between font-coord mt-1" style={{ fontSize: '9.5px', color: 'var(--text-muted)' }}>
                <span>0h (Ideal)</span>
                <span>5h (Safe limit)</span>
                <span>15h (Critical)</span>
              </div>
            </div>

            {/* 3. Availability Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="section-title">Equipment Availability</span>
                <span className="font-coord font-semibold" style={{ fontSize: '11px', color: 'var(--status-ok)' }}>
                  {availability}% ({availability >= 50 ? `+${Math.round((availability - 50) * 86.4).toLocaleString('en-IN')}` : `${Math.round((availability - 50) * 86.4).toLocaleString('en-IN')}`} t)
                </span>
              </div>
              <input
                type="range"
                min="40"
                max="100"
                step="1"
                value={availability}
                onChange={e => setAvailability(Number(e.target.value))}
                className="w-full accent-green-500 h-1.5 rounded-sm cursor-pointer"
                style={{ background: 'var(--surface-4)' }}
              />
              <div className="flex justify-between font-coord mt-1" style={{ fontSize: '9.5px', color: 'var(--text-muted)' }}>
                <span>40% (Critically low)</span>
                <span>75% (Nominal)</span>
                <span>100% (Maximum)</span>
              </div>
            </div>

            {/* 4. Blasting Delay Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="section-title">Blasting Clearance Delay</span>
                <span className="font-coord font-semibold" style={{ fontSize: '11px', color: 'var(--status-critical)' }}>
                  {blastingDelay} hrs (-{(blastingDelay * 360).toLocaleString('en-IN')} t)
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="1"
                value={blastingDelay}
                onChange={e => setBlastingDelay(Number(e.target.value))}
                className="w-full accent-red-500 h-1.5 rounded-sm cursor-pointer"
                style={{ background: 'var(--surface-4)' }}
              />
              <div className="flex justify-between font-coord mt-1" style={{ fontSize: '9.5px', color: 'var(--text-muted)' }}>
                <span>0h (On-time)</span>
                <span>2h (Threshold)</span>
                <span>8h (Severe)</span>
              </div>
            </div>
          </div>

          {/* Manual Interventions Matrix */}
          <div className="card-panel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <SectionHeader title="Interventions Matrix" subtitle="Toggle mitigation actions" className="mb-0" />
              <button
                onClick={applyAIOptimization}
                className="flex items-center gap-1 px-2 py-0.5 rounded-sm transition-colors cursor-pointer"
                style={{
                  background: 'var(--amber-dim)',
                  color: 'var(--amber-light)',
                  border: '1px solid var(--amber-border)',
                  fontSize: '10.5px',
                  fontWeight: 600,
                }}
              >
                <Sparkles size={11} /> Apply Recommended Actions
              </button>
            </div>

            <div className="space-y-1.5 pt-1">
              {[
                { key: 'reduce_downtime' as const, label: 'Reduce Downtime', boost: '+3,240 t', desc: 'Deploy emergency repair unit' },
                { key: 'redeploy_equipment' as const, label: 'Redeploy Equipment', boost: '+4,320 t', desc: 'Reallocate shovel fleet to high ore zones' },
                { key: 'optimize_blasting' as const, label: 'Optimize Blasting', boost: '+3,600 t', desc: 'Pre-split pattern adjustment' },
                { key: 'adjust_schedule' as const, label: 'Adjust Schedule', boost: '+2,160 t', desc: 'Extended shift overtime buffer' },
              ].map(action => {
                const isActive = manualActions[action.key]
                return (
                  <button
                    key={action.key}
                    onClick={() => toggleAction(action.key)}
                    className="w-full p-2.5 rounded-sm text-left flex items-center justify-between transition-all cursor-pointer"
                    style={{
                      background: isActive ? 'var(--surface-3)' : 'var(--surface-2)',
                      border: isActive ? '1px solid var(--amber)' : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3.5 h-3.5 rounded-sm flex items-center justify-center border"
                        style={{
                          background: isActive ? 'var(--amber)' : 'transparent',
                          borderColor: isActive ? 'var(--amber)' : 'var(--border-strong)',
                          color: isActive ? '#000' : 'transparent',
                        }}
                      >
                        {isActive && <Check size={10} strokeWidth={3} />}
                      </div>
                      <div>
                        <div className="font-semibold" style={{ fontSize: '11.5px', color: 'var(--text-primary)' }}>{action.label}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{action.desc}</div>
                      </div>
                    </div>
                    <span className="font-coord font-bold" style={{ fontSize: '11px', color: 'var(--status-ok)' }}>{action.boost}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Results & Visualization Column (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          {/* Live Outcome Banner */}
          <div className="card-panel p-3.5">
            <div className="flex items-center justify-between">
              <span className="section-title" style={{ color: 'var(--amber-light)' }}>Simulation Output</span>
              <span className="font-coord" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Monthly Target: {formatTonnes(TARGET)}</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mt-2.5">
              <div
                className="p-2.5 rounded-sm"
                style={{ background: 'var(--surface-0)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="stat-label">Baseline Output</div>
                <div className="font-bold tabular-nums mt-0.5" style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}>
                  {formatTonnes(baselineProduction)}
                </div>
                <div className="font-coord mt-1" style={{ fontSize: '10px', color: 'var(--status-critical)' }}>Shortfall: -{formatTonnes(baselineShortfall)}</div>
              </div>

              <div
                className="p-2.5 rounded-sm"
                style={{ background: 'var(--surface-0)', border: '1px solid rgba(47,168,224,0.25)' }}
              >
                <div className="stat-label" style={{ color: 'var(--chart-actual)' }}>Simulated Output</div>
                <div className="font-bold tabular-nums mt-0.5" style={{ fontSize: '1.15rem', color: 'var(--chart-actual)' }}>
                  {formatTonnes(userProduction)}
                </div>
                <div className="font-coord mt-1" style={{ fontSize: '10px', color: 'var(--status-ok)' }}>Gain: +{formatTonnes(userImprovement)}</div>
              </div>

              <div
                className="p-2.5 rounded-sm"
                style={{ background: 'var(--surface-0)', border: '1px solid rgba(29,185,84,0.25)' }}
              >
                <div className="stat-label" style={{ color: 'var(--status-ok)' }}>Optimized Output</div>
                <div className="font-bold tabular-nums mt-0.5" style={{ fontSize: '1.15rem', color: 'var(--status-ok)' }}>
                  {formatTonnes(aiOptimization.optimized_production)}
                </div>
                <div className="font-coord mt-1" style={{ fontSize: '10px', color: 'var(--status-ok)' }}>Max: +{formatTonnes(aiOptimization.shortfall_reduction)}</div>
              </div>
            </div>
          </div>

          {/* Outcome Comparison Chart */}
          <ChartContainer
            title="Production & Target Shortfall"
            subtitle="Baseline vs Simulated Scenario vs Optimized Output (t)"
            height="h-64"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 6, right: 14, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 9.5, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9.5, fontFamily: 'Inter' }} axisLine={false} tickLine={false} unit=" t" width={40} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '3px',
                    fontSize: '11px',
                    color: 'var(--text-primary)',
                  }}
                  formatter={(v: number, name: string) => [`${v.toLocaleString('en-IN')} t`, name === 'production' ? 'Production Output' : 'Shortfall']}
                />
                <ReferenceLine
                  y={TARGET}
                  stroke="var(--amber)"
                  strokeDasharray="4 2"
                  label={{ value: `Target ${formatTonnes(TARGET)}`, fill: 'var(--amber-light)', fontSize: 9.5, position: 'insideTopRight' }}
                />
                <Bar dataKey="production" name="Production" radius={[2, 2, 0, 0]} maxBarSize={32}>
                  {comparisonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>

          {/* AI Recommended Strategy Summary */}
          <div className="card-panel p-4 space-y-2.5">
            <SectionHeader title="Recommended Actions" subtitle="Priority action sequence computed for simulated parameters" />
            <div className="flex flex-wrap gap-1.5">
              {aiOptimization.recommended_actions.map(act => (
                <div
                  key={act}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-semibold"
                  style={{
                    background: 'rgba(29,185,84,0.08)',
                    border: '1px solid rgba(29,185,84,0.22)',
                    color: 'var(--status-ok)',
                  }}
                >
                  <Check size={11} strokeWidth={2.5} />
                  <span>{act}</span>
                </div>
              ))}
            </div>

            <div className="text-xs leading-relaxed pt-1" style={{ color: 'var(--text-muted)' }}>
              {aiOptimization.reasons.length > 0 ? (
                <ul className="list-disc list-inside space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  {aiOptimization.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p className="font-medium" style={{ color: 'var(--status-ok)' }}>All constraints are within normal operating thresholds.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  )
}
