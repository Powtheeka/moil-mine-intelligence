/**
 * DashboardContext — global filter state shared across all dashboard modules.
 *
 * Provided at <Layout /> level so the selected Region, Scenario, and Timeline
 * Period survive React Router navigation between pages.
 *
 * Pages read from useDashboard() and write back via the setters so every
 * module stays in sync without prop-drilling.
 */

import { createContext, useContext, useState, type ReactNode } from 'react'

// ── Types ─────────────────────────────────────────────────────────────────────

export type DashboardRegion = 'All' | 'Balaghat' | 'Bhandara'

export type DashboardScenario =
  | 'Normal'
  | 'Rain Disruption'
  | 'Equipment Issues'
  | 'Blasting Delays'
  | 'Combined'
  | 'Optimized'

/** Index into TIMELINE_PERIODS array (0 = FY23-24, 1 = FY24-25, 2 = FY25-26, 3 = LTM) */
export type PeriodIndex = 0 | 1 | 2 | 3

export interface DashboardFilter {
  region: DashboardRegion
  scenario: DashboardScenario
  periodIndex: PeriodIndex
}

interface DashboardContextValue extends DashboardFilter {
  setRegion: (r: DashboardRegion) => void
  setScenario: (s: DashboardScenario) => void
  setPeriodIndex: (i: PeriodIndex) => void
}

// ── Context ───────────────────────────────────────────────────────────────────

const DashboardContext = createContext<DashboardContextValue | null>(null)

// ── Provider ──────────────────────────────────────────────────────────────────

/** Wrap once at Layout level — state persists across all child routes. */
export function DashboardProvider({ children }: { children: ReactNode }) {
  const [region, setRegion] = useState<DashboardRegion>('All')
  const [scenario, setScenario] = useState<DashboardScenario>('Normal')
  const [periodIndex, setPeriodIndex] = useState<PeriodIndex>(2) // default: FY25-26

  return (
    <DashboardContext.Provider
      value={{
        region,
        scenario,
        periodIndex,
        setRegion,
        setScenario,
        setPeriodIndex: (i: number) => setPeriodIndex(i as PeriodIndex),
      }}
    >
      {children}
    </DashboardContext.Provider>
  )
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext)
  if (!ctx) {
    throw new Error('useDashboard must be used inside <DashboardProvider>')
  }
  return ctx
}
