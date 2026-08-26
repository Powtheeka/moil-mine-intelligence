import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

interface LoadingStateProps {
  message?: string
  className?: string
}

export function LoadingState({ message = 'Loading data…', className }: LoadingStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground', className)}>
      <Loader2 size={24} className="animate-spin text-amber-500" />
      <span className="text-sm">{message}</span>
    </div>
  )
}

interface ErrorStateProps {
  message?: string
  className?: string
}

export function ErrorState({ message = 'Failed to load data.', className }: ErrorStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground', className)}>
      <span className="text-3xl">⚠</span>
      <span className="text-sm text-red-400">{message}</span>
    </div>
  )
}

interface EmptyStateProps {
  message?: string
  className?: string
}

export function EmptyState({ message = 'No data available.', className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground', className)}>
      <span className="text-3xl opacity-40">◌</span>
      <span className="text-sm">{message}</span>
    </div>
  )
}
