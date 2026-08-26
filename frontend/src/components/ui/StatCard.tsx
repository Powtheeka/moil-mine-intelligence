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
  /** Left-accent stripe variant (replaces top-border glow) */
  prominent?: boolean
  /** When true, renders "--" in muted style instead of the value */
  unavailable?: boolean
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

const trendIcons = {
  up:      '↑',
  down:    '↓',
  neutral: '—',
}

function renderIcon(
  icon: StatCardProps['icon'],
  valueColor: string
): React.ReactNode | null {
  if (!icon) return null
  if (React.isValidElement(icon)) {
    return (
      <span style={{ color: valueColor, opacity: 0.6, display: 'flex', alignItems: 'center' }}>
        {icon}
      </span>
    )
  }
  try {
    const IconComp = icon as React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
    return <IconComp size={12} strokeWidth={1.75} style={{ color: valueColor, opacity: 0.55 }} />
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
  unavailable,
}: StatCardProps) {
  const valueColor = accentColors[accent]
  const trendColor = trend ? trendColors[trend] : trendColors.neutral
  const trendArrow = trend ? trendIcons[trend] : trendIcons.neutral

  return (
    <div
      className={cn('card-metric p-3 flex flex-col gap-1.5 relative overflow-hidden', className)}
      style={prominent ? { borderLeft: `2px solid ${valueColor}`, paddingLeft: '10px' } : undefined}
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
            className="h-6 w-20 rounded-sm animate-pulse"
            style={{ background: 'var(--surface-4)' }}
          />
        ) : unavailable ? (
          <span
            className="font-bold tabular-nums leading-none value-unavailable"
            style={{ fontSize: '1.35rem', letterSpacing: '-0.025em' }}
          >
            —
          </span>
        ) : (
          <>
            <span
              className="font-bold tabular-nums leading-none"
              style={{ fontSize: '1.45rem', color: valueColor, letterSpacing: '-0.03em' }}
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
      <div className="flex items-center gap-2 min-h-[13px]">
        {trendValue && (
          <span
            className="font-semibold tabular-nums"
            style={{ fontSize: '10.5px', color: trendColor }}
          >
            {trendArrow} {trendValue}
          </span>
        )}
        {sub && (
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}>
            {sub}
          </span>
        )}
        {unavailable && (
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            Not available
          </span>
        )}
      </div>
    </div>
  )
}
