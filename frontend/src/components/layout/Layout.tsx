import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useDashboard } from '@/context/DashboardContext'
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
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState, useEffect } from 'react'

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

function NavItem({ to, label, icon: Icon }: { to: string; label: string; icon: typeof LayoutDashboard }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'nav-item group',
          isActive ? 'active' : ''
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={14}
            strokeWidth={isActive ? 2 : 1.65}
            style={{ flexShrink: 0, opacity: isActive ? 1 : 0.55 }}
          />
          <span className="flex-1 min-w-0 truncate">{label}</span>
        </>
      )}
    </NavLink>
  )
}

// OreCast-Mn logomark SVG — manganese hexagonal crystal geometry
function OreCastMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Background */}
      <rect width="30" height="30" rx="4" fill="var(--surface-3)" />
      {/* Outer hex */}
      <polygon
        points="15,3.5 23.5,8.5 23.5,21.5 15,26.5 6.5,21.5 6.5,8.5"
        fill="none"
        stroke="var(--amber)"
        strokeWidth="1.1"
      />
      {/* Inner hex */}
      <polygon
        points="15,8.5 20,11.5 20,18.5 15,21.5 10,18.5 10,11.5"
        fill="var(--amber-dim)"
        stroke="var(--amber)"
        strokeWidth="0.65"
        opacity="0.65"
      />
      {/* Central node */}
      <circle cx="15" cy="15" r="2.2" fill="var(--amber)" />
      {/* Forecast ray */}
      <line x1="15" y1="12.5" x2="15" y2="6.5" stroke="var(--amber-light)" strokeWidth="0.8" strokeDasharray="1.2 1.2" opacity="0.7" />
    </svg>
  )
}

// Minimal separator
function NavGroupLabel({ label }: { label: string }) {
  return (
    <div
      className="px-2 pt-2.5 pb-1 section-title"
      style={{ color: 'var(--text-muted)' }}
    >
      {label}
    </div>
  )
}

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [time, setTime] = useState(new Date())
  const location = useLocation()
  const { region, scenario } = useDashboard()
  const currentPage = NAV.find(n => location.pathname.startsWith(n.to))?.label ?? 'OreCast-Mn'
  // Active group for breadcrumb
  const activeGroup = NAV.find(n => location.pathname.startsWith(n.to))?.group ?? 'Operations'

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const ops = NAV.filter(n => n.group === 'Operations')
  const intel = NAV.filter(n => n.group === 'Intelligence')

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--surface-1)' }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/75 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-[220px] flex flex-col z-50 transition-transform duration-200',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{
          background: 'var(--surface-0)',
          borderRight: '1px solid var(--border-subtle)',
        }}
      >
        {/* Brand */}
        <div
          className="px-4 pt-4 pb-3 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <OreCastMark size={30} />
            <div>
              <div
                className="font-bold leading-tight"
                style={{ fontSize: '13.5px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}
              >
                OreCast<span style={{ color: 'var(--amber-light)' }}>-Mn</span>
              </div>
              <div
                className="leading-tight mt-px"
                style={{ fontSize: '9px', color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase' }}
              >
                MOIL · Mn Intelligence
              </div>
            </div>
          </div>

          {/* Coordinate strip */}
          <div
            className="mt-3 px-2 py-1.5 flex items-center justify-between font-coord"
            style={{
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
            }}
          >
            <span>21.58°N</span>
            <span style={{ color: 'var(--border-strong)' }}>·</span>
            <span>79.55°E</span>
            <span style={{ color: 'var(--border-strong)' }}>·</span>
            <span style={{ color: 'var(--amber)', fontWeight: 600 }}>Mn</span>
          </div>
        </div>

        {/* System status */}
        <div
          className="px-3 py-1.5 flex items-center gap-2 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0 status-online animate-pulse-status"
          />
          <span className="section-title" style={{ letterSpacing: '0.08em' }}>System Online</span>
          <span className="ml-auto font-coord" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 overflow-y-auto">
          <NavGroupLabel label="Operations" />
          <div className="space-y-px mb-2">
            {ops.map(item => <NavItem key={item.to} {...item} />)}
          </div>

          <div className="divider-h mx-1 my-2" />

          <NavGroupLabel label="Intelligence" />
          <div className="space-y-px">
            {intel.map(item => <NavItem key={item.to} {...item} />)}
          </div>
        </nav>

        {/* Footer */}
        <div
          className="px-4 py-2.5 flex-shrink-0"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div style={{ fontSize: '10px' }}>
            <div style={{ color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '-0.01em' }}>
              SIH 2026 · PS-SIH26009
            </div>
            <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
              Manganese Ore India Ltd.
            </div>
            <div className="font-coord" style={{ marginTop: '3px' }}>
              Balaghat (MP) · Bhandara (MH)
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content area ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[220px]">
        {/* Top bar */}
        <header
          className="h-10 flex items-center px-4 gap-3 flex-shrink-0"
          style={{
            background: 'var(--surface-0)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          {/* Mobile toggle */}
          <button
            className="lg:hidden transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          {/* Breadcrumb */}
          <div className="flex-1 min-w-0 flex items-center gap-1.5">
            <span
              className="font-coord"
              style={{ fontSize: '10px', color: 'var(--text-muted)' }}
            >
              {activeGroup}
            </span>
            <ChevronRight size={10} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <span
              className="font-semibold truncate"
              style={{ fontSize: '12.5px', color: 'var(--text-primary)', letterSpacing: '-0.015em' }}
            >
              {currentPage}
            </span>
            {region !== 'All' && (
              <span
                className="hidden md:inline-flex items-center px-1.5 py-px rounded-sm"
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  background: 'rgba(184,122,8,0.12)',
                  color: 'var(--amber-light)',
                  border: '1px solid rgba(184,122,8,0.24)',
                  letterSpacing: '0.02em',
                }}
              >
                {region}
              </span>
            )}
            {scenario !== 'Normal' && (
              <span
                className="hidden lg:inline-flex items-center px-1.5 py-px rounded-sm"
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  background: 'rgba(47,168,224,0.1)',
                  color: 'var(--chart-actual)',
                  border: '1px solid rgba(47,168,224,0.22)',
                  letterSpacing: '0.02em',
                }}
              >
                {scenario}
              </span>
            )}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-3">
            {/* Live indicator */}
            <div className="hidden sm:flex items-center gap-1.5">
              <Signal
                size={10}
                strokeWidth={2}
                style={{ color: 'var(--status-ok)' }}
              />
              <span
                className="section-title"
                style={{ letterSpacing: '0.08em', color: 'var(--text-muted)' }}
              >
                Live Data
              </span>
            </div>

            {/* Date */}
            <div
              className="hidden md:block font-coord"
              style={{ fontSize: '10px', color: 'var(--text-muted)' }}
            >
              {time.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
            </div>

            {/* Alerts */}
            <button
              className="relative p-0.5 rounded-sm transition-colors hover:bg-[var(--surface-3)]"
              style={{ color: 'var(--text-muted)' }}
              title="Alerts"
            >
              <Bell size={13} strokeWidth={1.65} />
              <span
                className="absolute -top-px -right-px w-1.5 h-1.5 rounded-full"
                style={{ background: 'var(--status-critical)' }}
              />
            </button>
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-5 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}