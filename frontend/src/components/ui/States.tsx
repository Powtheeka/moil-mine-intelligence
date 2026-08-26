import { cn } from '@/lib/utils'
import { AlertTriangle, CircleSlash, Activity } from 'lucide-react'

interface LoadingStateProps {
  message?: string
  className?: string
  compact?: boolean
}

export function LoadingState({
  message = 'INITIALIZING GEOLOGICAL TELEMETRY // 2,773 NODES…',
  className,
  compact,
}: LoadingStateProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-2 py-8', className)}>
        <div className="loading-bar-track">
          <div className="loading-bar-fill" />
        </div>
        <span className="font-coord text-[10.5px] tracking-wide" style={{ color: 'var(--amber-light)' }}>
          {message}
        </span>
      </div>
    )
  }

  return (
    <div className={cn('state-container', className)}>
      <div
        className="state-icon relative"
        style={{
          background: 'rgba(232, 170, 46, 0.08)',
          border: '1px solid rgba(232, 170, 46, 0.25)',
          boxShadow: '0 0 20px rgba(232, 170, 46, 0.15)',
        }}
      >
        <Activity size={18} strokeWidth={2} style={{ color: 'var(--amber-light)' }} className="animate-pulse" />
      </div>
      <div className="text-center">
        <div className="state-title font-coord tracking-wider uppercase text-[12px]" style={{ color: 'var(--amber-light)' }}>
          System Telemetry Calibration
        </div>
        <div className="state-message font-coord mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          {message}
        </div>
      </div>
      <div className="loading-bar-track mt-3">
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

export function ErrorState({ message = 'Subterranean telemetry signal lost.', className, compact }: ErrorStateProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-1.5 py-8', className)}>
        <AlertTriangle size={14} strokeWidth={1.8} style={{ color: 'var(--status-critical)' }} />
        <span className="font-coord text-[11px]" style={{ color: 'var(--status-critical)' }}>{message}</span>
      </div>
    )
  }
  return (
    <div className={cn('state-container', className)}>
      <div
        className="state-icon"
        style={{
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)',
        }}
      >
        <AlertTriangle size={18} strokeWidth={2} style={{ color: 'var(--status-critical)' }} />
      </div>
      <div className="text-center">
        <div className="state-title font-bold text-red-400">Sensor Array Offline</div>
        <div className="state-message font-coord mt-1">{message}</div>
      </div>
    </div>
  )
}

interface EmptyStateProps {
  message?: string
  className?: string
  compact?: boolean
}

export function EmptyState({ message = 'No sensor telemetry in current spatial quadrant.', className, compact }: EmptyStateProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-1.5 py-8', className)}>
        <CircleSlash size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
        <span className="font-coord text-[11px] text-slate-500">{message}</span>
      </div>
    )
  }
  return (
    <div className={cn('state-container', className)}>
      <div
        className="state-icon"
        style={{ background: 'var(--surface-3)', border: '1px solid var(--border-mid)' }}
      >
        <CircleSlash size={18} strokeWidth={1.6} style={{ color: 'var(--text-muted)' }} />
      </div>
      <div className="text-center">
        <div className="state-title text-slate-400">Quadrant Empty</div>
        <div className="state-message font-coord mt-1 text-slate-500">{message}</div>
      </div>
    </div>
  )
}
