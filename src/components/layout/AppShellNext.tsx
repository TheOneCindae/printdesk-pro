"use client";

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  TrendingUp,
  Instagram,
  Calculator,
  Settings as SettingsIcon,
  Printer,
} from "lucide-react";
import { CURRENT_USER } from "@/lib/types";

const NAV = [
  { href: "/orders", label: "New Order", icon: LayoutDashboard },
  { href: "/queue", label: "Queue", icon: Printer },
  { href: "/dashboard", label: "Revenue", icon: TrendingUp },
  { href: "/instagram", label: "Captions", icon: Instagram },
  { href: "/pricing", label: "Pricing", icon: Calculator },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#090909] text-white">
      {/* Sidebar — floating */}
      <aside className="
        hidden md:flex flex-col items-center py-6
        fixed left-5 top-5 bottom-5
        w-20
        rounded-[28px]
        bg-[#111111]/80
        backdrop-blur-2xl
        border border-white/5
        z-50
      ">
        <div className="size-10 rounded-xl bg-emerald-400/10 grid place-items-center text-emerald-400 mb-8">
          <Printer className="size-5" />
        </div>

        <nav className="flex-1 flex flex-col items-center gap-4">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  "p-3.5 rounded-2xl transition-all",
                  active
                    ? "bg-[#1A1A1A] text-white shadow-sm"
                    : "text-zinc-500 hover:text-white hover:bg-[#1A1A1A]",
                ].join(" ")}
                title={item.label}
              >
                <Icon className="size-5" />
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto">
          <div className="size-9 rounded-full bg-[#1A1A1A] flex items-center justify-center text-xs font-medium text-white border border-white/5 hover:bg-[#222] transition-colors cursor-pointer">
            {CURRENT_USER?.email?.[0]?.toUpperCase() || "U"}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-0 md:ml-28 py-8">
        <div className="max-w-7xl mx-auto px-8 space-y-12">
          {children}
        </div>
      </main>
    </div>
  );
}
