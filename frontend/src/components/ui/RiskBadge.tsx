import { cn } from '@/lib/utils'

interface RiskBadgeProps {
  level: 'HIGH' | 'MEDIUM' | 'LOW' | string
  size?: 'sm' | 'md'
  className?: string
}

export function RiskBadge({ level, size = 'md', className }: RiskBadgeProps) {
  const cls = {
    HIGH: 'badge-risk-high',
    MEDIUM: 'badge-risk-medium',
    LOW: 'badge-risk-low',
  }[level] ?? 'badge-risk-low'

  return (
    <span className={cn(cls, size === 'sm' && 'text-[10px] px-1.5', className)}>
      {level}
    </span>
  )
}
