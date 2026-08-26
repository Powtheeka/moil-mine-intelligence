import type React from 'react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  unit?: string
  sub?: string
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  accent?: 'amber' | 'green' | 'red' | 'blue' | 'default'
  className?: string
  loading?: boolean
  icon?: React.ComponentType<{ size?: number; className?: string }>
}

const accentMap = {
  amber: 'text-amber-400',
  green: 'text-green-400',
  red: 'text-red-400',
  blue: 'text-blue-400',
  default: 'text-foreground',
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
  icon: Icon,
}: StatCardProps) {
  const trendColor = trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-muted-foreground'
  const trendIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'

  return (
    <div className={cn('card-panel p-4 flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        {Icon && <Icon size={16} className={accentMap[accent]} />}
      </div>
      <div className="flex items-baseline gap-1.5">
        {loading ? (
          <div className="h-8 w-24 bg-muted/50 animate-pulse rounded" />
        ) : (
          <>
            <span className={cn('text-2xl font-semibold tabular-nums', accentMap[accent])}>
              {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
            </span>
            {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
          </>
        )}
      </div>
      <div className="flex items-center gap-2">
        {trendValue && (
          <span className={cn('text-xs font-medium', trendColor)}>
            {trendIcon} {trendValue}
          </span>
        )}
        {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
      </div>
    </div>
  )
}
