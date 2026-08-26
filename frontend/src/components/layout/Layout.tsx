import { Outlet, NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  MapPin,
  TrendingUp,
  CloudRain,
  Settings,
  Cpu,
  FlaskConical,
  BarChart3,
  Bell,
  Menu,
  X,
  Activity,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const NAV = [
  { to: '/command-center', label: 'Command Center', icon: LayoutDashboard },
  { to: '/reserve', label: 'Reserve Intelligence', icon: MapPin },
  { to: '/production', label: 'Production Intelligence', icon: TrendingUp },
  { to: '/risk-weather', label: 'Risk & Weather', icon: CloudRain },
  { to: '/operations', label: 'Operations', icon: Settings },
  { to: '/ai-action', label: 'AI Action Center', icon: Cpu },
  { to: '/simulator', label: 'What-if Simulator', icon: FlaskConical },
  { to: '/models', label: 'Model Intelligence', icon: BarChart3 },
]

function NavItem({ to, label, icon: Icon }: { to: string; label: string; icon: typeof LayoutDashboard }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
          isActive
            ? 'text-foreground bg-[#2a3142] border-l-2 border-amber-500 pl-[10px]'
            : 'text-[#8b95a8] hover:text-foreground hover:bg-[#252b38]'
        )
      }
    >
      <Icon size={16} />
      <span>{label}</span>
    </NavLink>
  )
}

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const currentPage = NAV.find(n => location.pathname.startsWith(n.to))?.label ?? 'MOIL'

  return (
    <div className="flex h-screen bg-[#151820] overflow-hidden">
      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-64 bg-[#1a1d24] border-r border-[#2a3142] flex flex-col z-50 transition-transform duration-200',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="px-4 py-5 border-b border-[#2a3142]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-amber-500 rounded flex items-center justify-center flex-shrink-0">
              <Activity size={16} className="text-black" />
            </div>
            <div>
              <div className="text-sm font-bold text-foreground tracking-wide">MOIL</div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-widest leading-tight">
                Mine Intelligence
              </div>
            </div>
          </div>
        </div>

        {/* Status bar */}
        <div className="px-4 py-2.5 border-b border-[#2a3142] flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse-slow" />
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest">System Online</span>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
            Operations
          </div>
          {NAV.slice(0, 5).map(item => (
            <NavItem key={item.to} {...item} />
          ))}
          <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mt-3 mb-1">
            Intelligence
          </div>
          {NAV.slice(5).map(item => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#2a3142]">
          <div className="text-[10px] text-muted-foreground">
            <div className="font-medium text-foreground/60">SIH 2026 — Project MOIL</div>
            <div className="mt-0.5">Manganese Ore India Ltd.</div>
            <div>Balaghat · Bhandara Operations</div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top bar */}
        <header className="h-12 bg-[#1a1d24] border-b border-[#2a3142] flex items-center px-4 gap-3 flex-shrink-0">
          <button
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="flex-1 min-w-0">
            <span className="text-sm font-semibold text-foreground truncate">{currentPage}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live indicator */}
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="uppercase tracking-widest">Live</span>
            </div>

            {/* Alerts */}
            <button className="relative text-muted-foreground hover:text-foreground transition-colors">
              <Bell size={16} />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* Time */}
            <div className="hidden md:block text-[11px] font-mono text-muted-foreground">
              {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
