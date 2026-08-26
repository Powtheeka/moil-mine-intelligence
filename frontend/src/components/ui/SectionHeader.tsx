import type React from 'react'
import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  title: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
  /** 'section' = 11px semi, prominent grouping header
   *  'label'   = 10px caps, compact inline label (default legacy behavior) */
  variant?: 'section' | 'label'
  /** Add a left amber accent stripe to section variant */
  accented?: boolean
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
  variant = 'label',
  accented,
}: SectionHeaderProps) {
  if (variant === 'section') {
    return (
      <div
        className={cn(
          'flex items-start justify-between mb-3',
          accented && 'pl-3 border-l-2 border-l-[var(--amber)]',
          className
        )}
      >
        <div>
          <h2 className="section-header">{title}</h2>
          {subtitle && (
            <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', letterSpacing: '-0.005em' }}>
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="flex-shrink-0 ml-3">{action}</div>}
      </div>
    )
  }

  return (
    <div className={cn('flex items-start justify-between mb-3', className)}>
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && (
          <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}
