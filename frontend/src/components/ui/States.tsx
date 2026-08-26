import { cn } from '@/lib/utils'
import { Loader2, AlertTriangle, CircleSlash } from 'lucide-react'

interface LoadingStateProps {
  message?: string
  className?: string
  /** Compact mode for use inside chart panels */
  compact?: boolean
}

export function LoadingState({ message = 'Loading data…', className, compact }: LoadingStateProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-2 py-8', className)}>
        <div className="loading-bar-track">
          <div className="loading-bar-fill" />
        </div>
        <span className="state-message">{message}</span>
      </div>
    )
  }
  return (
    <div className={cn('state-container', className)}>
      <div
        className="state-icon"
        style={{ background: 'var(--surface-3)', border: '1px solid var(--border-mid)' }}
      >
        <Loader2 size={16} strokeWidth={1.75} style={{ color: 'var(--amber)' }} className="animate-spin-slow" />
      </div>
      <div>
        <div className="state-title">Loading</div>
        <div className="state-message mt-0.5">{message}</div>
      </div>
      <div className="loading-bar-track mt-2">
        <div className="loading-bar-fill" />
      </div>
    </div>
  )
}

interface ErrorStateProps {
  message?: string
  className?: string
  compact?: boolean
}

export function ErrorState({ message = 'Failed to load data.', className, compact }: ErrorStateProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-1.5 py-8', className)}>
        <AlertTriangle size={14} strokeWidth={1.75} style={{ color: 'var(--status-critical)' }} />
        <span className="state-message" style={{ color: 'var(--status-critical)' }}>{message}</span>
      </div>
    )
  }
  return (
    <div className={cn('state-container', className)}>
      <div
        className="state-icon"
        style={{
          background: 'rgba(217, 79, 79, 0.08)',
          border: '1px solid rgba(217, 79, 79, 0.2)',
        }}
      >
        <AlertTriangle size={16} strokeWidth={1.75} style={{ color: 'var(--status-critical)' }} />
      </div>
      <div>
        <div className="state-title">Data Unavailable</div>
        <div className="state-message mt-0.5">{message}</div>
      </div>
    </div>
  )
}

interface EmptyStateProps {
  message?: string
  className?: string
  compact?: boolean
}

export function EmptyState({ message = 'No data available.', className, compact }: EmptyStateProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-1.5 py-8', className)}>
        <CircleSlash size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
        <span className="state-message">{message}</span>
      </div>
    )
  }
  return (
    <div className={cn('state-container', className)}>
      <div
        className="state-icon"
        style={{ background: 'var(--surface-3)', border: '1px solid var(--border-mid)' }}
      >
        <CircleSlash size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
      </div>
      <div>
        <div className="state-title">No Data</div>
        <div className="state-message mt-0.5">{message}</div>
      </div>
    </div>
  )
}
