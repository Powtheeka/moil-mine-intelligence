import type React from 'react'
import { cn } from '@/lib/utils'

interface ChartContainerProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  className?: string
  action?: React.ReactNode
  /** Optional right-side badge (e.g. RiskBadge or status indicator) */
  badge?: React.ReactNode
  /** Toolbar content rendered below header divider */
  toolbar?: React.ReactNode
  height?: string
}

export function ChartContainer({
  title,
  subtitle,
  children,
  className,
  action,
  badge,
  toolbar,
  height = 'h-56',
}: ChartContainerProps) {
  return (
    <div className={cn('card-panel', className)}>
      <div
        className="flex items-start justify-between px-4 pt-3 pb-2.5"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="min-w-0 flex-1">
          <h3 className="chart-title truncate">{title}</h3>
          {subtitle && (
            <p className="mt-0.5" style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '-0.005em' }}>
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 ml-3">
          {badge}
          {action}
        </div>
      </div>
      {toolbar && (
        <div
          className="px-4 py-2"
          style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-1)' }}
        >
          {toolbar}
        </div>
      )}
      <div className={cn('w-full px-3 pt-2 pb-3', height)}>{children}</div>
    </div>
  )
}
