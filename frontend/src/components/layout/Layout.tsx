import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useDashboard } from '@/context/DashboardContext'
import { MiningEnvironment } from '@/components/ui/MiningEnvironment'
import { CursorGlow } from '@/components/ui/Motion'
import { MiningIntro } from '@/components/ui/MiningIntro'
import {
  LayoutDashboard,
  MapPin,
  TrendingUp,
  CloudRain,
  Settings2,
  Cpu,
  FlaskConical,
  BarChart3,
  Bell,
  Menu,
  X,
  Signal,
  ChevronRight,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState, useEffect, useRef } from 'react'

const NAV = [
  { to: '/command-center', label: 'Command Center',     icon: LayoutDashboard, group: 'Operations' },
  { to: '/reserve',        label: 'Reserve Intelligence', icon: MapPin,         group: 'Operations' },
  { to: '/production',     label: 'Production',          icon: TrendingUp,      group: 'Operations' },
  { to: '/risk-weather',   label: 'Risk & Weather',      icon: CloudRain,       group: 'Operations' },
  { to: '/operations',     label: 'Operations',          icon: Settings2,       group: 'Operations' },
  { to: '/ai-action',      label: 'AI Action Center',    icon: Cpu,             group: 'Intelligence' },
  { to: '/simulator',      label: 'What-if Simulator',   icon: FlaskConical,    group: 'Intelligence' },
  { to: '/models',         label: 'Model Intelligence',  icon: BarChart3,       group: 'Intelligence' },
]

function NavItem({ to, label, icon: Icon }: { to: string; label: string; icon: LucideIcon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'nav-item group transition-all duration-200 relative',
          isActive ? 'active' : 'hover:bg-white/[0.04]'
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Active left indicator light */}
          {isActive && (
            <span
              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-sm"
              style={{
                background: 'var(--amber-light)',
                boxShadow: '0 0 10px rgba(232, 170, 46, 0.8), 0 0 2px #fff',
              }}
            />
          )}

          <Icon
            size={14}
            strokeWidth={isActive ? 2 : 1.7}
            style={{
              flexShrink: 0,
              opacity: isActive ? 1 : 0.65,
              color: isActive ? 'var(--amber-light)' : 'var(--text-muted)',
              transition: 'all 0.2s ease',
            }}
          />
          <span className="flex-1 min-w-0 truncate tracking-tight text-[12.5px]">{label}</span>
          {isActive && (
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse"
              style={{ background: 'var(--amber-light)', boxShadow: '0 0 8px var(--amber)' }}
            />
          )}
        </>
      )}
    </NavLink>
  )
}

// OreCast-Mn logomark SVG — manganese hexagonal crystal geometry with luminous core
function OreCastMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="30" rx="4" fill="rgba(18, 24, 38, 0.85)" stroke="rgba(255,255,255,0.09)" />
      <polygon
        points="15,3.5 23.5,8.5 23.5,21.5 15,26.5 6.5,21.5 6.5,8.5"
        fill="none"
        stroke="var(--amber)"
        strokeWidth="1.2"
      />
      <polygon
        points="15,8.5 20,11.5 20,18.5 15,21.5 10,18.5 10,11.5"
        fill="var(--amber-dim)"
        stroke="var(--amber-light)"
        strokeWidth="0.75"
        opacity="0.85"
      />
      <circle cx="15" cy="15" r="2.2" fill="var(--amber-light)" style={{ filter: 'drop-shadow(0 0 4px rgba(232, 170, 46, 0.9))' }} />
      <line x1="15" y1="12.5" x2="15" y2="6.5" stroke="var(--amber-light)" strokeWidth="0.8" strokeDasharray="1.2 1.2" opacity="0.8" />
    </svg>
  )
}

function NavGroupLabel({ label }: { label: string }) {
  return (
    <div
      className="px-2.5 pt-3 pb-1 section-title"
      style={{ color: 'var(--text-muted)' }}
    >
      {label}
    </div>
  )
}

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [replayIntro, setReplayIntro] = useState(false)
  const [time, setTime] = useState(new Date())
  const location = useLocation()
  const { region, setRegion, scenario } = useDashboard()
  const currentPage = NAV.find(n => location.pathname.startsWith(n.to))?.label ?? 'OreCast-Mn'
  const activeGroup = NAV.find(n => location.pathname.startsWith(n.to))?.group ?? 'Operations'

  const containerRef = useRef<HTMLDivElement | null>(null)

  // Track global pointer coordinates for CSS custom properties
  useEffect(() => {
    const handlePointer = (e: MouseEvent) => {
      if (!containerRef.current) return
      containerRef.current.style.setProperty('--mouse-x', `${e.clientX}px`)
      containerRef.current.style.setProperty('--mouse-y', `${e.clientY}px`)
    }
    window.addEventListener('mousemove', handlePointer, { passive: true })
    return () => window.removeEventListener('mousemove', handlePointer)
  }, [])

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 15000)
    return () => clearInterval(t)
  }, [])

  const ops = NAV.filter(n => n.group === 'Operations')
  const intel = NAV.filter(n => n.group === 'Intelligence')

  return (
    <div
      ref={containerRef}
      className="flex h-screen overflow-hidden relative"
      style={{ background: '#04060a' }}
    >
      {/* ── Cinematic Subterranean Entrance Sequence ───────────────────────── */}
      <MiningIntro
        key={replayIntro ? `replay-${Date.now()}` : 'default-intro'}
        forceShow={replayIntro}
        onComplete={() => setReplayIntro(false)}
      />

      {/* ── Cinematic Multi-Plane Geological Environment ─────────────────── */}
      <MiningEnvironment />
      {/* Premium cursor-following ambient glow — amber/cyan radial, 420px radius */}
      <CursorGlow />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar (Floating Translucent Glass Rail) ───────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-[224px] flex flex-col z-50 transition-transform duration-200',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{
          background: 'linear-gradient(180deg, rgba(14, 19, 32, 0.88) 0%, rgba(7, 10, 18, 0.94) 100%)',
          backdropFilter: 'blur(28px)',
          WebkitBackdropFilter: 'blur(28px)',
          borderRight: '1px solid rgba(255, 255, 255, 0.07)',
          boxShadow: '4px 0 32px rgba(0, 0, 0, 0.65)',
        }}
      >
        {/* Brand Header — clickable to replay subterranean intro */}
        <div
          className="px-4 pt-4 pb-3 flex-shrink-0 cursor-pointer group select-none"
          style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}
          onClick={() => setReplayIntro(true)}
          title="Click to replay Subterranean Mine Entrance Sequence"
        >
          <div className="flex items-center gap-3">
            <OreCastMark size={32} />
            <div>
              <div
                className="font-bold leading-tight flex items-center gap-1.5 group-hover:text-amber-300 transition-colors"
                style={{ fontSize: '14px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}
              >
                <span>OreCast</span>
                <span style={{ color: 'var(--amber-light)' }}>-Mn</span>
              </div>
              <div
                className="leading-tight mt-0.5 flex items-center gap-1"
                style={{ fontSize: '9px', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}
              >
                <span>MOIL · Mine Intelligence</span>
              </div>
            </div>
          </div>

          {/* Coordinate Telemetry Strip */}
          <div
            className="mt-3 px-2 py-1.5 flex items-center justify-between font-coord"
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: '3px',
            }}
          >
            <span>21.58°N</span>
            <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>·</span>
            <span>79.55°E</span>
            <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>·</span>
            <span style={{ color: 'var(--amber-light)', fontWeight: 600 }}>Mn Corridor</span>
          </div>
        </div>

        {/* System telemetry status */}
        <div
          className="px-3.5 py-2 flex items-center gap-2 flex-shrink-0"
          style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}
        >
          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 status-online animate-pulse-status" />
          <span className="section-title" style={{ letterSpacing: '0.08em' }}>Telemetry Active</span>
          <span className="ml-auto font-coord" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2.5 py-2 overflow-y-auto space-y-1">
          <NavGroupLabel label="Operations" />
          <div className="space-y-0.5 mb-2">
            {ops.map(item => <NavItem key={item.to} {...item} />)}
          </div>

          <div className="divider-h mx-1 my-2" />

          <NavGroupLabel label="Intelligence" />
          <div className="space-y-0.5">
            {intel.map(item => <NavItem key={item.to} {...item} />)}
          </div>
        </nav>

        {/* Footer */}
        <div
          className="px-4 py-3 flex-shrink-0"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}
        >
          <div style={{ fontSize: '10px' }}>
            <div className="flex items-center justify-between font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <span>SIH 2026</span>
              <span className="telemetry-badge">ML v2.4</span>
            </div>
            <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
              Manganese Ore India Ltd.
            </div>
            <div className="font-coord" style={{ marginTop: '2px', color: 'var(--text-muted)', fontSize: '9.5px' }}>
              Balaghat (MP) · Bhandara (MH)
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content area ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[224px] relative z-10">
        {/* Top bar (Glass header) */}
        <header
          className="h-11 flex items-center px-4 lg:px-5 gap-3 flex-shrink-0"
          style={{
            background: 'rgba(10, 14, 24, 0.76)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          }}
        >
          {/* Mobile toggle */}
          <button
            className="lg:hidden transition-colors p-1"
            style={{ color: 'var(--text-muted)' }}
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          {/* Breadcrumb */}
          <div className="flex-1 min-w-0 flex items-center gap-1.5 flex-wrap">
            <span
              className="font-coord"
              style={{ fontSize: '10px', color: 'var(--text-muted)' }}
            >
              {activeGroup}
            </span>
            <ChevronRight size={10} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <span
              className="font-bold truncate"
              style={{ fontSize: '13px', color: 'var(--text-primary)', letterSpacing: '-0.015em' }}
            >
              {currentPage}
            </span>

            {/* Region Selector Pills */}
            <div className="hidden sm:flex items-center gap-1 ml-3 px-1.5 py-0.5 rounded-sm" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
              {(['All', 'Balaghat', 'Bhandara'] as const).map(r => (
                <button
                  key={r}
                  onClick={() => setRegion(r)}
                  className="px-2 py-0.5 text-[10px] font-semibold rounded-sm transition-all cursor-pointer"
                  style={{
                    background: region === r ? 'var(--amber)' : 'transparent',
                    color: region === r ? '#000' : 'var(--text-muted)',
                    boxShadow: region === r ? '0 0 10px rgba(232, 170, 46, 0.35)' : 'none',
                  }}
                >
                  {r === 'All' ? 'All Corridor' : r}
                </button>
              ))}
            </div>

            {scenario !== 'Normal' && (
              <span
                className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-coord font-semibold"
                style={{
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: 'var(--chart-actual)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                }}
              >
                {scenario}
              </span>
            )}
          </div>

          {/* Right system controls */}
          <div className="flex items-center gap-3">
            {/* Live Sensor Status */}
            <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-sm" style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <Signal size={10} strokeWidth={2.2} style={{ color: 'var(--status-ok)' }} />
              <span className="font-coord text-[9.5px] font-semibold text-emerald-400">
                2,773 NODES ACTIVE
              </span>
            </div>

            {/* Date */}
            <div
              className="hidden md:block font-coord"
              style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}
            >
              {time.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>

            {/* Alerts */}
            <button
              className="relative p-1.5 rounded-sm transition-colors hover:bg-white/[0.06] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title="Operational Alerts"
            >
              <Bell size={14} strokeWidth={1.75} />
              <span
                className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                style={{ background: 'var(--status-critical)', boxShadow: '0 0 6px rgba(239, 68, 68, 0.8)' }}
              />
            </button>
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-5 relative">
          <Outlet />
        </main>
      </div>
    </div>
  )
}