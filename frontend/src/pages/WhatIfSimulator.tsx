import { useState, useMemo } from 'react'
import { RiskBadge } from '@/components/ui/RiskBadge'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { ChartContainer } from '@/components/ui/ChartContainer'
import {
  simulateProduction, findBestActions, type RecommendResponse,
} from '@/lib/data'
import { formatTonnes } from '@/lib/utils'
import {
  RefreshCcw, Sparkles, Check,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine, Cell,
} from 'recharts'

export function WhatIfSimulator() {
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

  const TARGET = 10000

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
    baselineProduction >= 9000 ? 'LOW' : baselineProduction >= 8000 ? 'MEDIUM' : 'HIGH'

  // Chart comparison data
  const comparisonData = [
    { name: '1. Baseline', production: baselineProduction, shortfall: baselineShortfall, fill: '#ef4444' },
    { name: '2. User Simulation', production: userProduction, shortfall: userShortfall, fill: '#60a5fa' },
    { name: '3. AI Optimized', production: aiOptimization.optimized_production, shortfall: aiShortfall, fill: '#22c55e' },
  ]

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-bold text-foreground">What-If Scenario Simulator</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time interactive decision testing · MOIL production engine simulation · Constraint solver
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetSimulation}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border border-[#2a3142] text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCcw size={12} /> Reset Defaults
          </button>
          <RiskBadge level={currentRisk} />
        </div>
      </div>

      {/* Main Simulator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Environmental & Operational Inputs */}
          <div className="card-panel p-4 space-y-4">
            <SectionHeader title="Operational Inputs" subtitle="Modify parameters to observe impact" />

            {/* 1. Rainfall */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-muted-foreground">Rainfall Intensity</span>
                <span className="font-semibold text-foreground">{rainfall} ({rainfall === 'HIGH' ? '-700 t' : rainfall === 'MEDIUM' ? '-300 t' : '0 t'})</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['LOW', 'MEDIUM', 'HIGH'] as const).map(lvl => (
                  <button
                    key={lvl}
                    onClick={() => setRainfall(lvl)}
                    className={`py-1.5 text-xs font-medium rounded border transition-colors ${
                      rainfall === lvl
                        ? 'bg-amber-500/20 border-amber-500 text-amber-400 font-bold'
                        : 'bg-[#252b38] border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Downtime Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Equipment Downtime</span>
                <span className="font-mono font-semibold text-amber-400">{downtime} hrs (-{downtime * 70} t)</span>
              </div>
              <input
                type="range"
                min="0"
                max="15"
                step="1"
                value={downtime}
                onChange={e => setDowntime(Number(e.target.value))}
                className="w-full accent-amber-500 h-1.5 bg-[#2a3142] rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>0h (Ideal)</span>
                <span>5h (Safe limit)</span>
                <span>15h (Critical)</span>
              </div>
            </div>

            {/* 3. Availability Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Equipment Availability</span>
                <span className="font-mono font-semibold text-green-400">{availability}% ({availability >= 50 ? `+${(availability - 50) * 12}` : `${(availability - 50) * 12}`} t)</span>
              </div>
              <input
                type="range"
                min="40"
                max="100"
                step="1"
                value={availability}
                onChange={e => setAvailability(Number(e.target.value))}
                className="w-full accent-green-500 h-1.5 bg-[#2a3142] rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>40% (Critically low)</span>
                <span>75% (Nominal)</span>
                <span>100% (Maximum)</span>
              </div>
            </div>

            {/* 4. Blasting Delay Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Blasting Clearance Delay</span>
                <span className="font-mono font-semibold text-red-400">{blastingDelay} hrs (-{blastingDelay * 50} t)</span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="1"
                value={blastingDelay}
                onChange={e => setBlastingDelay(Number(e.target.value))}
                className="w-full accent-red-500 h-1.5 bg-[#2a3142] rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>0h (On-time)</span>
                <span>2h (Threshold)</span>
                <span>8h (Severe)</span>
              </div>
            </div>
          </div>

          {/* Manual Interventions Matrix */}
          <div className="card-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <SectionHeader title="Interventions Matrix" subtitle="Toggle mitigation actions" className="mb-0" />
              <button
                onClick={applyAIOptimization}
                className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 transition-colors"
              >
                <Sparkles size={12} /> Apply AI Best Plan
              </button>
            </div>

            <div className="space-y-2 pt-1">
              {[
                { key: 'reduce_downtime' as const, label: 'Reduce Downtime', boost: '+450 t', desc: 'Deploy emergency repair unit' },
                { key: 'redeploy_equipment' as const, label: 'Redeploy Equipment', boost: '+600 t', desc: 'Reallocate shovel fleet to high ore zones' },
                { key: 'optimize_blasting' as const, label: 'Optimize Blasting', boost: '+500 t', desc: 'Pre-split pattern adjustment' },
                { key: 'adjust_schedule' as const, label: 'Adjust Schedule', boost: '+300 t', desc: 'Extended shift overtime buffer' },
              ].map(action => (
                <button
                  key={action.key}
                  onClick={() => toggleAction(action.key)}
                  className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between transition-all ${
                    manualActions[action.key]
                      ? 'bg-amber-500/15 border-amber-500/50 text-foreground'
                      : 'bg-[#252b38] border-[#2a3142] text-muted-foreground hover:border-[#3a4255]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                      manualActions[action.key] ? 'bg-amber-500 border-amber-500 text-black' : 'border-muted-foreground'
                    }`}>
                      {manualActions[action.key] && <Check size={12} strokeWidth={3} />}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-foreground">{action.label}</div>
                      <div className="text-[10px] text-muted-foreground">{action.desc}</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-green-400">{action.boost}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results & Visualization Column (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Live Outcome Banner */}
          <div className="card-panel p-4 bg-gradient-to-r from-[#21262f] via-[#252b38] to-[#21262f] border-amber-500/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-amber-400">Simulation Outcome</span>
              <span className="text-xs font-mono text-muted-foreground">Monthly Target: {formatTonnes(TARGET)}</span>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="bg-[#1a1d24] p-3 rounded-lg border border-[#2a3142]">
                <div className="text-[10px] text-muted-foreground">Baseline Output</div>
                <div className="text-xl font-bold text-foreground tabular-nums mt-0.5">
                  {formatTonnes(baselineProduction)}
                </div>
                <div className="text-[10px] text-red-400 mt-1">Shortfall: -{formatTonnes(baselineShortfall)}</div>
              </div>

              <div className="bg-[#1a1d24] p-3 rounded-lg border border-blue-500/30">
                <div className="text-[10px] text-blue-400 font-medium">Your Simulation</div>
                <div className="text-xl font-bold text-blue-400 tabular-nums mt-0.5">
                  {formatTonnes(userProduction)}
                </div>
                <div className="text-[10px] text-green-400 mt-1">Improvement: +{formatTonnes(userImprovement)}</div>
              </div>

              <div className="bg-[#1a1d24] p-3 rounded-lg border border-green-500/30">
                <div className="text-[10px] text-green-400 font-medium">AI Best Optimum</div>
                <div className="text-xl font-bold text-green-400 tabular-nums mt-0.5">
                  {formatTonnes(aiOptimization.optimized_production)}
                </div>
                <div className="text-[10px] text-green-400 mt-1">Max Recovery: +{formatTonnes(aiOptimization.shortfall_reduction)}</div>
              </div>
            </div>
          </div>

          {/* Outcome Comparison Chart */}
          <ChartContainer
            title="Production & Shortfall Delta"
            subtitle="Comparing Baseline vs Your Simulated Scenario vs AI Optimized Optimum (t)"
            height="h-64"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#8b95a8', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5a6478', fontSize: 10 }} axisLine={false} tickLine={false} unit=" t" />
                <Tooltip
                  contentStyle={{ background: '#21262f', border: '1px solid #2a3142', borderRadius: 4, fontSize: 11 }}
                  formatter={(v: number, name: string) => [`${v.toLocaleString('en-IN')} t`, name === 'production' ? 'Production Output' : 'Shortfall']}
                />
                <ReferenceLine y={TARGET} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: 'Target 10k t', fill: '#f59e0b', fontSize: 10, position: 'insideTopRight' }} />
                <Bar dataKey="production" name="Production" radius={[3, 3, 0, 0]} maxBarSize={36}>
                  {comparisonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>

          {/* AI Recommended Actions Summary */}
          <div className="card-panel p-4 space-y-3">
            <SectionHeader title="AI Recommended Strategy" subtitle="Optimal action sequence computed for current input values" />
            <div className="flex flex-wrap gap-2">
              {aiOptimization.recommended_actions.map(act => (
                <div key={act} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-semibold">
                  <Check size={13} strokeWidth={2.5} />
                  <span>{act}</span>
                </div>
              ))}
            </div>

            <div className="text-xs text-muted-foreground leading-relaxed pt-1">
              {aiOptimization.reasons.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-foreground/80">
                  {aiOptimization.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-green-400 font-medium">All constraints are within normal operating thresholds.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
