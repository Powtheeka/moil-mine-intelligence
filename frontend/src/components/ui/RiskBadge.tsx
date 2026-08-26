import { cn } from '@/lib/utils'
import { ShieldOff, ShieldAlert, Shield, ShieldCheck, type LucideIcon } from 'lucide-react'

type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NORMAL' | string

interface RiskBadgeProps {
  level: RiskLevel
  size?: 'sm' | 'md'
  className?: string
  showIcon?: boolean
}

const riskConfig: Record<string, { cls: string; Icon: LucideIcon }> = {
  CRITICAL: { cls: 'badge-risk-critical', Icon: ShieldOff },
  HIGH:     { cls: 'badge-risk-high',     Icon: ShieldAlert },
  MEDIUM:   { cls: 'badge-risk-medium',   Icon: Shield },
  LOW:      { cls: 'badge-risk-low',      Icon: ShieldCheck },
  NORMAL:   { cls: 'badge-risk-normal',   Icon: ShieldCheck },
}

export function RiskBadge({ level, size = 'md', className, showIcon = true }: RiskBadgeProps) {
  const normalized = level?.toUpperCase() ?? 'NORMAL'
  const config = riskConfig[normalized] ?? riskConfig.NORMAL
  const { cls, Icon } = config

  const iconSize = size === 'sm' ? 9 : 10

  return (
    <span className={cn(cls, size === 'sm' && 'text-[9px] px-1.5 py-px gap-1', className)}>
      {showIcon && <Icon size={iconSize} strokeWidth={2} />}
      {normalized}
    </span>
  )
}
