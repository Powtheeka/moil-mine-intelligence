import type React from 'react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

interface ChartContainerProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  className?: string
  action?: React.ReactNode
  badge?: React.ReactNode
  toolbar?: React.ReactNode
  height?: string
  loading?: boolean
  unavailable?: boolean
}

const HEIGHT_MAP: Record<string, number> = {
  'h-40': 160,
  'h-48': 192,
  'h-52': 208,
  'h-56': 224,
  'h-60': 240,
  'h-64': 260,
  'h-72': 290,
  'h-80': 320,
  'h-88': 350,
  'h-96': 384,
}

export function ChartContainer({
  title,
  subtitle,
  children,
  className,
  action,
  badge,
  toolbar,
  height = 'h-64',
  loading,
  unavailable,
}: ChartContainerProps) {
  const [hovered, setHovered] = useState(false)
  // Convert height class or value to exact pixels so Recharts ResponsiveContainer never collapses to 0
  const heightPx = HEIGHT_MAP[height] || (typeof height === 'number' ? height : parseInt(height, 10) || 260)

  return (
    <div
      className={cn(
        'card-panel relative overflow-hidden transition-all duration-300 flex flex-col',
        hovered && 'chart-hover-active',
        className
      )}
      style={{
        background: 'linear-gradient(145deg, rgba(16, 22, 36, 0.88) 0%, rgba(8, 12, 22, 0.92) 100%)',
        animation: 'chart-reveal-left 0.6s cubic-bezier(0.16,1,0.3,1) both',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* ── Top Header ──────────────────────────────────────────────────── */}
      <div
        className="flex items-start justify-between px-4 pt-3.5 pb-2.5 flex-shrink-0 relative z-10 overflow-hidden"
        style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}
      >
        {/* Shimmer sweep on hover — runs once per hover entry */}
        {hovered && (
          <div
            className="absolute inset-y-0 w-20 pointer-events-none animate-shimmer"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)',
              zIndex: 0,
            }}
          />
        )}
        <div className="min-w-0 flex-1 relative z-10">
          <div className="flex items-center gap-2">
            <h3 className="chart-title truncate">{title}</h3>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[10.5px] text-slate-400 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {action && (
          <div className="flex items-center gap-2 flex-shrink-0 ml-3 relative z-10">
            {action}
          </div>
        )}
      </div>

      {/* ── Optional Toolbar ─────────────────────────────────────────────── */}
      {toolbar && (
        <div
          className="px-4 py-2 flex-shrink-0 relative z-10"
          style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', background: 'rgba(255, 255, 255, 0.015)' }}
        >
          {toolbar}
        </div>
      )}

      {/* ── Chart Viewport with explicit pixel height for Recharts ──────── */}
      <div
        className="p-3 w-full relative z-10"
        style={{
          minHeight: `${heightPx}px`,
          height: `${heightPx}px`,
          width: '100%',
        }}
      >
        {loading ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2">
            <div className="loading-bar-track">
              <div className="loading-bar-fill" />
            </div>
            <span className="font-coord text-[10px] text-amber-400 uppercase tracking-wider">
              Calibrating Telemetry Matrix…
            </span>
          </div>
        ) : unavailable ? (
          <div className="h-full w-full flex items-center justify-center font-coord text-[11px] text-slate-500">
            Telemetry Signal Offline
          </div>
        ) : (
          <div className="h-full w-full relative" style={{ minHeight: `${heightPx - 24}px` }}>
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
