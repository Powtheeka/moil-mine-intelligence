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
  Hexagon,
  Signal,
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
          'flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[12.5px] transition-all duration-100',
          'border-l-2 ml-[-2px]',
          isActive
            ? 'text-[var(--text-primary)] bg-[var(--surface-3)] border-l-[var(--amber)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--surface-3)] border-l-transparent'
        )
      }
    >
      <Icon size={13} strokeWidth={1.75} />
      <span>{label}</span>
    </NavLink>
  )
}

// OreCast-Mn logomark SVG — manganese hexagonal crystal geometry
function OreCastMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Background */}
      <rect width="32" height="32" rx="6" fill="var(--surface-3)" />
      {/* Hexagonal manganese mineral geometry */}
      <polygon
        points="16,4 25,9 25,23 16,28 7,23 7,9"
        fill="none"
        stroke="var(--amber)"
        strokeWidth="1.25"
      />
      {/* Inner concentric hexagon — ore deposit layer */}
      <polygon
        points="16,9 21.5,12.25 21.5,19.75 16,23 10.5,19.75 10.5,12.25"
        fill="var(--amber-dim)"
        stroke="var(--amber)"
        strokeWidth="0.75"
        opacity="0.7"
      />
      {/* Central crystal node */}
      <circle cx="16" cy="16" r="2.5" fill="var(--amber)" />
      {/* Forecast signal — upward ray */}
      <line x1="16" y1="13" x2="16" y2="7" stroke="var(--amber-light)" strokeWidth="1" strokeDasharray="1.5 1.5" />
    </svg>
  )
}

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [time, setTime] = useState(new Date())
  const location = useLocation()
  const { region, scenario } = useDashboard()
  const currentPage = NAV.find(n => location.pathname.startsWith(n.to))?.label ?? 'OreCast-Mn'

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
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-[224px] flex flex-col z-50 transition-transform duration-200',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{
          background: 'var(--surface-0)',
          borderRight: '1px solid var(--border-subtle)',
        }}
      >
        {/* Brand identity */}
        <div
          className="px-4 pt-4 pb-3 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <OreCastMark size={34} />
            <div>
              <div
                className="font-bold leading-tight"
                style={{ fontSize: '14px', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
              >
                OreCast
                <span style={{ color: 'var(--amber-light)' }}>-Mn</span>
              </div>
              <div
                className="leading-tight"
                style={{ fontSize: '9.5px', color: 'var(--text-muted)', letterSpacing: '0.04em', marginTop: '1px' }}
              >
                Powered for MOIL · Mn Intelligence
              </div>
            </div>
          </div>

          {/* Coordinate strip */}
          <div
            className="mt-3 px-2 py-1.5 flex items-center justify-between font-coord"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
            }}
          >
            <span>21.58°N</span>
            <span style={{ color: 'var(--border-strong)' }}>·</span>
            <span>79.55°E</span>
            <span style={{ color: 'var(--border-strong)' }}>·</span>
            <span style={{ color: 'var(--amber)' }}>Mn</span>
          </div>
        </div>

        {/* System status bar */}
        <div
          className="px-4 py-2 flex items-center gap-2 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0 status-online animate-pulse-status"
          />
          <span className="section-title">System Online</span>
          <span className="ml-auto font-coord">
            {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-0">
          {/* Operations group */}
          <div className="px-2 py-1 mb-1 section-title">
            Operations
          </div>
          <div className="space-y-0.5 mb-4">
            {ops.map(item => <NavItem key={item.to} {...item} />)}
          </div>

          {/* Intelligence group */}
          <div
            className="px-2 py-1 mb-1 section-title"
            style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', marginTop: '6px' }}
          >
            Intelligence
          </div>
          <div className="space-y-0.5">
            {intel.map(item => <NavItem key={item.to} {...item} />)}
          </div>
        </nav>

        {/* Footer */}
        <div
          className="px-4 py-3 flex-shrink-0"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div className="space-y-1" style={{ fontSize: '10px' }}>
            <div style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>SIH 2026 · PS-SIH26009</div>
            <div style={{ color: 'var(--text-muted)' }}>Manganese Ore India Ltd.</div>
            <div className="font-coord" style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
              Balaghat (MP) · Bhandara (MH)
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content area ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[224px]">
        {/* Top bar */}
        <header
          className="h-11 flex items-center px-4 gap-3 flex-shrink-0"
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
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          {/* Breadcrumb */}
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <span
              className="font-semibold truncate"
              style={{ fontSize: '12.5px', color: 'var(--text-primary)' }}
            >
              {currentPage}
            </span>
            <span className="hidden sm:block font-coord">
              / OreCast-Mn
            </span>
            {region !== 'All' && (
              <span
                className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold"
                style={{ background: 'rgba(196,130,10,0.15)', color: 'var(--amber-light)', border: '1px solid rgba(196,130,10,0.3)' }}
              >
                {region}
              </span>
            )}
            {scenario !== 'Normal' && (
              <span
                className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold"
                style={{ background: 'rgba(56,189,248,0.12)', color: 'var(--chart-actual)', border: '1px solid rgba(56,189,248,0.3)' }}
              >
                {scenario}
              </span>
            )}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-4">
            {/* Live indicator */}
            <div className="hidden sm:flex items-center gap-1.5 section-title">
              <Signal size={10} style={{ color: 'var(--amber)' }} />
              <span>Live Data</span>
            </div>

            {/* Alerts */}
            <button
              className="relative"
              style={{ color: 'var(--text-muted)' }}
            >
              <Bell size={14} strokeWidth={1.75} />
              <span
                className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full"
                style={{ background: 'var(--status-critical)' }}
              />
            </button>

            {/* Date */}
            <div className="hidden md:block font-coord">
              {time.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
            </div>
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-5 animate-fade-in bg-ore-gradient">
          <Outlet />
        </main>
      </div>
    </div>
  )
}