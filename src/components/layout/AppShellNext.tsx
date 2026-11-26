"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Brain,
  Calculator,
  FileBox,
  Instagram,
  ListOrdered,
  Printer,
  Settings as SettingsIcon,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { useMe } from "@/hooks/useShop";
import { Spinner } from "@/components/shop/ui";

const NAV = [
  { href: "/", label: "Overview", icon: Activity, admin: false },
  { href: "/orders", label: "Orders & quotes", icon: FileBox, admin: false },
  { href: "/queue", label: "Print queue", icon: ListOrdered, admin: false },
  { href: "/brain", label: "Ask Batsy", icon: Brain, admin: false },
  { href: "/dashboard", label: "Money", icon: TrendingUp, admin: true },
  { href: "/pricing", label: "Pricing", icon: Calculator, admin: true },
  { href: "/instagram", label: "Captions", icon: Instagram, admin: false },
  { href: "/settings", label: "Settings", icon: SettingsIcon, admin: true },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { me, isAdmin, error, loading } = useMe();
  const nav = NAV.filter((n) => !n.admin || isAdmin);
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  if (loading) {
    return <div className="min-h-screen bg-[#090909] grid place-items-center"><Spinner /></div>;
  }
  if (error || !me) {
    const offline = !error || error.status === 502 || error.status === 504;
    return (
      <div className="min-h-screen bg-[#090909] text-white grid place-items-center px-6">
        <div className="max-w-md text-center space-y-4">
          <div className="size-12 mx-auto rounded-2xl bg-amber-400/10 text-amber-300 grid place-items-center"><ShieldAlert className="size-6" /></div>
          <h1 className="text-2xl font-semibold">{offline ? "Batsy isn't answering" : "Not on the team yet"}</h1>
          <p className="text-sm text-zinc-400">{error?.message || "Start Batsy on the workstation."}</p>
          {error?.login && (
            <p className="text-xs text-zinc-500">Your Tailscale login: <span className="font-mono text-zinc-300">{error.login}</span></p>
          )}
          <button className="pd-btn pd-btn-ghost" onClick={() => location.reload()}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white">
      <aside className="hidden md:flex flex-col items-center py-6 fixed left-5 top-5 bottom-5 w-20 rounded-[28px] bg-[#111111]/80 backdrop-blur-2xl border border-white/5 z-50">
        <Link href="/" className="size-10 rounded-xl bg-emerald-400/10 grid place-items-center text-emerald-400 mb-8" title="PrintDesk">
          <Printer className="size-5" />
        </Link>
        <nav className="flex-1 flex flex-col items-center gap-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} title={item.label}
                className={["p-3.5 rounded-2xl transition-all", active(item.href) ? "bg-[#1A1A1A] text-white shadow-sm" : "text-zinc-500 hover:text-white hover:bg-[#1A1A1A]"].join(" ")}>
                <Icon className="size-5" />
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-1.5" title={`${me.name} · ${me.role}${me.device ? ` · ${me.device}` : ""}`}>
          <div className="size-9 rounded-full bg-[#1A1A1A] flex items-center justify-center text-xs font-medium border border-white/5">
            {me.name?.[0]?.toUpperCase() || "?"}
          </div>
          <span className={`text-[10px] ${isAdmin ? "text-emerald-400" : "text-zinc-500"}`}>{me.role}</span>
        </div>
      </aside>

      {/* phones: the same pages along the bottom */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-50 flex justify-around rounded-[22px] bg-[#111111]/90 backdrop-blur-2xl border border-white/5 py-2">
        {nav.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={`p-2.5 rounded-xl ${active(item.href) ? "bg-[#1A1A1A] text-white" : "text-zinc-500"}`} aria-label={item.label}>
              <Icon className="size-5" />
            </Link>
          );
        })}
      </nav>

      <main className="ml-0 md:ml-28 py-8 pb-28 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">{children}</div>
      </main>
    </div>
  );
}
