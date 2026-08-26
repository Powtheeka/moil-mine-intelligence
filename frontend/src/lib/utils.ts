import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(n: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

export function formatTonnes(n: number): string {
  if (n >= 100000) return `${(n / 1000).toFixed(1)}k t`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k t`
  return `${n.toFixed(0)} t`
}

export function formatPct(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`
}

export function riskColor(risk: 'HIGH' | 'MEDIUM' | 'LOW' | string): string {
  switch (risk) {
    case 'HIGH': return '#ef4444'
    case 'MEDIUM': return '#f59e0b'
    case 'LOW': return '#22c55e'
    default: return '#8b95a8'
  }
}

export function riskBgClass(risk: string): string {
  switch (risk) {
    case 'HIGH': return 'badge-risk-high'
    case 'MEDIUM': return 'badge-risk-medium'
    case 'LOW': return 'badge-risk-low'
    default: return 'badge-risk-low'
  }
}

export function prospectivityColor(score: number): string {
  if (score >= 0.7) return '#f59e0b'   // amber — high
  if (score >= 0.4) return '#f97316'   // orange — medium-high
  if (score >= 0.2) return '#3b82f6'   // blue — medium
  return '#374151'                     // grey — low
}

export function parseMonthKey(dateStr: string): string {
  const parts = dateStr.split('-')
  if (parts.length >= 2) {
    const year = parts[0]
    const monthIdx = parseInt(parts[1], 10) - 1
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${monthNames[monthIdx]} '${year.slice(2)}`
    }
  }
  const d = new Date(dateStr)
  return `${d.toLocaleString('en', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`
}

export function formatMonthYear(dateStr: string): string {
  const parts = dateStr.split('-')
  if (parts.length >= 2) {
    const year = parts[0]
    const monthIdx = parseInt(parts[1], 10) - 1
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${monthNames[monthIdx]} ${year}`
    }
  }
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

