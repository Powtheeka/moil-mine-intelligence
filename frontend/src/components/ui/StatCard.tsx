import React, { useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { AnimatedNumber } from '@/components/ui/Motion'

interface StatCardProps {
  label: string
  value: string | number
  unit?: string
  sub?: string
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  accent?: 'amber' | 'green' | 'red' | 'blue' | 'cyan' | 'default'
  className?: string
  loading?: boolean
  icon?: React.ReactNode | React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
  prominent?: boolean
  unavailable?: boolean
  enterDelay?: number  // ms stagger delay for entrance
}

const accentColors: Record<NonNullable<StatCardProps['accent']>, { text: string; glow: string; border: string; bg: string }> = {
  amber: {
    text: 'var(--amber-light)',
    glow: 'rgba(232, 170, 46, 0.16)',
    border: 'rgba(232, 170, 46, 0.35)',
    bg: 'rgba(232, 170, 46, 0.05)',
  },
  green: {
    text: 'var(--status-ok)',
    glow: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(16, 185, 129, 0.35)',
    bg: 'rgba(16, 185, 129, 0.05)',
  },
  red: {
    text: 'var(--status-critical)',
    glow: 'rgba(239, 68, 68, 0.18)',
    border: 'rgba(239, 68, 68, 0.35)',
    bg: 'rgba(239, 68, 68, 0.05)',
  },
  blue: {
    text: 'var(--chart-actual)',
    glow: 'rgba(56, 189, 248, 0.16)',
    border: 'rgba(56, 189, 248, 0.35)',
    bg: 'rgba(56, 189, 248, 0.05)',
  },
  cyan: {
    text: 'var(--chart-actual)',
    glow: 'rgba(56, 189, 248, 0.16)',
    border: 'rgba(56, 189, 248, 0.35)',
    bg: 'rgba(56, 189, 248, 0.05)',
  },
  default: {
    text: 'var(--text-primary)',
    glow: 'rgba(255, 255, 255, 0.08)',
    border: 'var(--border-mid)',
    bg: 'rgba(255, 255, 255, 0.02)',
  },
}

const trendColors = {
  up:      'var(--status-ok)',
  down:    'var(--status-critical)',
  neutral: 'var(--text-muted)',
}

const trendIcons = {
  up:      '↑',
  down:    '↓',
  neutral: '—',
}

function renderIcon(
  icon: StatCardProps['icon'],
  color: string
): React.ReactNode | null {
  if (!icon) return null
  if (React.isValidElement(icon)) {
    return (
      <span
        className="transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3"
        style={{ color, opacity: 0.8, display: 'flex', alignItems: 'center' }}
      >
        {icon}
      </span>
    )
  }
  try {
    const IconComp = icon as React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
    return (
      <span className="transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3">
        <IconComp size={13} strokeWidth={1.8} style={{ color, opacity: 0.75 }} />
      </span>
    )
  } catch {
    return null
  }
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
  icon,
  prominent,
  unavailable,
  enterDelay = 0,
}: StatCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null)

  const cfg = accentColors[accent] || accentColors.default
  const trendColor = trend ? trendColors[trend] : trendColors.neutral
  const trendArrow = trend ? trendIcons[trend] : trendIcons.neutral

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  const handleMouseLeave = () => {
    setMousePos(null)
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'card-metric p-3.5 flex flex-col justify-between gap-2 relative overflow-hidden group cursor-default transition-all duration-200 kpi-animate-enter',
        className
      )}
      style={{
        borderLeft: prominent ? `3px solid ${cfg.text}` : undefined,
        background: `linear-gradient(145deg, rgba(20, 27, 43, 0.82) 0%, rgba(10, 14, 24, 0.88) 100%)`,
        animationDelay: `${enterDelay}ms`,
        animation: `kpi-enter 0.55s cubic-bezier(0.16,1,0.3,1) ${enterDelay}ms both`,
      }}
    >
      {/* ── Interactive Pointer-Following Radial Highlight ─────────────────── */}
      {mousePos && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            background: `radial-gradient(160px circle at ${mousePos.x}px ${mousePos.y}px, ${cfg.glow}, transparent 70%)`,
          }}
        />
      )}

      {/* ── Shimmer Sweep on Hover ───────────────────────────────────────── */}
      <div
        className="absolute inset-y-0 w-12 opacity-0 group-hover:opacity-100 pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.055), transparent)`,
          animation: 'sweep-shimmer 1.8s ease-in-out',
          animationPlayState: 'paused',
        }}
      />
      <div
        className="absolute inset-0 opacity-0 group-hover:animate-shimmer pointer-events-none overflow-hidden"
        style={{ borderRadius: 'inherit' }}
      >
        <div
          className="absolute inset-y-0 w-16"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)' }}
        />
      </div>

      {/* ── Top Label & Instrument Icon ──────────────────────────────────── */}
      <div className="flex items-center justify-between relative z-10">
        <span className="stat-label flex items-center gap-1.5">{label}</span>
        {renderIcon(icon, cfg.text)}
      </div>

      {/* ── Primary Dominant Metric Value ────────────────────────────────── */}
      <div className="flex items-baseline gap-1 relative z-10 my-0.5">
        {loading ? (
          <div
            className="h-7 w-24 rounded-sm animate-pulse"
            style={{ background: 'var(--surface-4)' }}
          />
        ) : unavailable ? (
          <span
            className="font-bold tabular-nums leading-none value-unavailable"
            style={{ fontSize: '1.45rem', letterSpacing: '-0.025em' }}
          >
            —
          </span>
        ) : (
          <>
            <span
              className="stat-number font-bold tabular-nums leading-none"
              style={{
                fontSize: '1.5rem',
                color: cfg.text,
                letterSpacing: '-0.03em',
                textShadow: `0 0 20px ${cfg.glow}`,
              }}
            >
              {typeof value === 'number' ? (
                <AnimatedNumber value={value} />
              ) : (
                value
              )}
            </span>
            {unit && (
              <span
                className="font-coord font-semibold"
                style={{ fontSize: '11px', color: 'var(--text-muted)' }}
              >
                {unit}
              </span>
            )}
          </>
        )}
      </div>

      {/* ── Subtitle / Trend Telemetry ───────────────────────────────────── */}
      <div className="flex items-center gap-2 min-h-[14px] relative z-10 text-[10px]">
        {trend && (
          <span
            className="font-coord font-bold tabular-nums flex items-center gap-0.5"
            style={{ color: trendColor }}
          >
            <span>{trendArrow}</span>
            {trendValue && <span>{trendValue}</span>}
          </span>
        )}
        {sub && (
          <span className="truncate" style={{ color: 'var(--text-muted)' }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  )
}
