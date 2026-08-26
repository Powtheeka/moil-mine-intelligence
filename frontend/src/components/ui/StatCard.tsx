import React from 'react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  unit?: string
  sub?: string
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  accent?: 'amber' | 'green' | 'red' | 'blue' | 'cyan' | 'default'
  className?: string
  loading?: boolean
  /** Can be a React node (element) or a component type (like Lucide icon) */
  icon?: React.ReactNode | React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
  /** If true, renders a top border accent stripe */
  prominent?: boolean
}

const accentColors: Record<NonNullable<StatCardProps['accent']>, string> = {
  amber:   'var(--amber-light)',
  green:   'var(--status-ok)',
  red:     'var(--status-critical)',
  blue:    'var(--chart-actual)',
  cyan:    'var(--chart-actual)',
  default: 'var(--text-primary)',
}

const trendColors = {
  up:      'var(--status-ok)',
  down:    'var(--status-critical)',
  neutral: 'var(--text-muted)',
}

function renderIcon(
  icon: StatCardProps['icon'],
  valueColor: string
): React.ReactNode | null {
  if (!icon) return null

  // If it's already an instantiated JSX element, render it inside a colored span wrapper
  if (React.isValidElement(icon)) {
    return (
      <span style={{ color: valueColor, opacity: 0.75, display: 'flex', alignItems: 'center' }}>
        {icon}
      </span>
    )
  }

  // Otherwise it's a component function or forwardRef object (e.g. Lucide icons)
  try {
    const IconComp = icon as React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
    return <IconComp size={13} strokeWidth={1.75} style={{ color: valueColor, opacity: 0.7 }} />
  } catch {
    return null
  }
}

export function StatCard({
  label,
  value,
  unit,
  sub,
  trend,
  trendValue,
  accent = 'default',
  className,
  loading,
  icon,
  prominent,
}: StatCardProps) {
  const valueColor = accentColors[accent]
  const trendColor = trend ? trendColors[trend] : trendColors.neutral
  const trendArrow = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '—'

  return (
    <div
      className={cn('card-panel p-3.5 flex flex-col gap-2 relative overflow-hidden', className)}
      style={prominent ? {
        borderTop: `2px solid ${valueColor}`,
        paddingTop: '12px',
      } : undefined}
    >
      {/* Label + icon row */}
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        {renderIcon(icon, valueColor)}
      </div>

      {/* Value */}
      <div className="flex items-baseline gap-1">
        {loading ? (
          <div
            className="h-7 w-20 rounded-sm animate-pulse"
            style={{ background: 'var(--surface-4)' }}
          />
        ) : (
          <>
            <span
              className="font-bold tabular-nums leading-none"
              style={{ fontSize: '1.35rem', color: valueColor, letterSpacing: '-0.025em' }}
            >
              {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
            </span>
            {unit && (
              <span
                className="font-medium"
                style={{ fontSize: '11px', color: 'var(--text-muted)' }}
              >
                {unit}
              </span>
            )}
          </>
        )}
      </div>

      {/* Sub / trend */}
      <div className="flex items-center gap-2 min-h-[14px]">
        {trendValue && (
          <span
            className="font-semibold tabular-nums"
            style={{ fontSize: '11px', color: trendColor }}
          >
            {trendArrow} {trendValue}
          </span>
        )}
        {sub && (
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{sub}</span>
        )}
      </div>

      {/* Ambient glow for prominent cards */}
      {prominent && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at top left, ${valueColor}09 0%, transparent 60%)`,
          }}
        />
      )}
    </div>
  )
}
