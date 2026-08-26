import type React from 'react'
import { cn } from '@/lib/utils'

interface ChartContainerProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  className?: string
  action?: React.ReactNode
  height?: string
  /** Accent color for the top border stripe */
  accent?: string
}

export function ChartContainer({
  title,
  subtitle,
  children,
  className,
  action,
  height = 'h-56',
  accent,
}: ChartContainerProps) {
  return (
    <div
      className={cn('card-panel', className)}
      style={accent ? { borderTop: `2px solid ${accent}` } : undefined}
    >
      <div
        className="flex items-start justify-between px-4 pt-3.5 pb-2.5"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div>
          <h3
            className="font-semibold"
            style={{ fontSize: '12px', color: 'var(--text-primary)', letterSpacing: '0.01em' }}
          >
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="flex-shrink-0 ml-3">{action}</div>}
      </div>
      <div className={cn('w-full px-3 pt-2 pb-3', height)}>{children}</div>
    </div>
  )
}
