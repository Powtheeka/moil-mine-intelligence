import type React from 'react'
import { cn } from '@/lib/utils'

interface ChartContainerProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  className?: string
  action?: React.ReactNode
  height?: string
}

export function ChartContainer({
  title,
  subtitle,
  children,
  className,
  action,
  height = 'h-56',
}: ChartContainerProps) {
  return (
    <div className={cn('card-panel p-4', className)}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
      <div className={cn('w-full', height)}>{children}</div>
    </div>
  )
}
