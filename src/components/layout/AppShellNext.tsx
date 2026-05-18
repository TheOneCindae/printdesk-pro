'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  TrendingUp,
  Instagram,
  Calculator,
  Settings as SettingsIcon,
  Printer,
} from 'lucide-react'
import { CURRENT_USER } from '@/lib/types'

const NAV = [
  { href: '/orders', label: 'New Order', icon: LayoutDashboard },
  { href: '/queue', label: 'Queue', icon: Printer },
  { href: '/dashboard', label: 'Revenue', icon: TrendingUp },
  { href: '/instagram', label: 'Captions', icon: Instagram },
  { href: '/pricing', label: 'Pricing', icon: Calculator },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
] as const

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen flex">
      {/* Sidebar — desktop / tablet */}
      <aside className="hidden md:flex flex-col w-60 lg:w-64 shrink-0 bg-sidebar text-sidebar-foreground sticky top-0 h-screen">
        <div className="px-5 py-5 flex items-center gap-2.5 border-b border-white/5">
          <div className="size-9 rounded-lg bg-primary/15 grid place-items-center text-primary">
            <Printer className="size-5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">PrintDesk</div>
            <div className="text-[11px] text-sidebar-muted font-mono">CHENNAI · 3D OPS</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors',
                  active
                    ? 'bg-white/5 text-white border-l-2 border-sidebar-active pl-[10px]'
                    : 'text-sidebar-muted hover:text-sidebar-foreground hover:bg-white/5',
                ].join(' ')}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="px-4 py-4 border-t border-white/5">
          <div className="text-xs text-sidebar-muted mb-2">Logged in as</div>
          <div className="text-sm font-medium truncate">{CURRENT_USER?.email || 'User'}</div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  )
}
