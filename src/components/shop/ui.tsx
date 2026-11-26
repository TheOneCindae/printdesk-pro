"use client";

import { Flame, Pause, Play, Square, Thermometer, Wifi, WifiOff } from "lucide-react";
import { useState } from "react";
import { STATUS_LABEL, STATUS_TONE, hrs, type Printer, type Run } from "@/lib/batsy";
import { useShopAction } from "@/hooks/useShop";

export function Pill({ status, className = "" }: { status: string; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS_TONE[status] || "bg-zinc-800 text-zinc-300"} ${className}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-[28px] bg-[#111111] border border-white/5 p-6 ${className}`}>{children}</div>;
}

export function CardTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <h3 className="font-semibold text-white">{children}</h3>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub, tone = "" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-[24px] bg-[#111111] border border-white/5 p-5">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className={`text-2xl font-semibold mt-1.5 font-mono tracking-tight ${tone || "text-white"}`}>{value}</div>
      {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
    </div>
  );
}

export function Empty({ icon, title, sub }: { icon?: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 border-2 border-dashed border-white/5 rounded-[24px] text-zinc-500 text-center px-6">
      {icon && <div className="mb-3 opacity-60">{icon}</div>}
      <p className="text-sm text-zinc-300">{title}</p>
      {sub && <p className="text-xs mt-1">{sub}</p>}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <div className={`animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-400 ${className}`} />;
}

export function Loading() {
  return <div className="flex items-center justify-center h-48"><Spinner /></div>;
}

export function Bar({ pct, tone = "bg-emerald-400" }: { pct: number | null | undefined; tone?: string }) {
  return (
    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
      <div className={`h-full ${tone} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} />
    </div>
  );
}

/** The printer, live: what it's doing, temperatures, and (admin) pause / resume / stop with a reason. */
export function PrinterCard({ printer, running, admin }: { printer: Printer | null | undefined; running?: Run | null; admin: boolean }) {
  const act = useShopAction("queue");
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const p = printer;
  const state = !p ? "No printer" : !p.connected ? "Offline" : p.paused ? "Paused" : p.printing ? "Printing" : p.done ? "Finished" : "Idle";
  const tone = !p?.connected ? "text-zinc-500" : p.printing ? "text-emerald-300" : p.paused ? "text-amber-300" : "text-zinc-300";
  return (
    <Card className="relative overflow-hidden">
      <CardTitle right={<span className={`flex items-center gap-1.5 text-xs ${tone}`}>{p?.connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}{state}</span>}>
        Ender-5 Pro
      </CardTitle>
      {p?.printing || p?.paused ? (
        <>
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm text-zinc-300 truncate">{p.job}</div>
              <div className="text-xs text-zinc-500 mt-1">{p.remaining_s ? `${hrs(p.remaining_s / 3600)} left` : "Working out the time…"}</div>
            </div>
            <div className="text-4xl font-semibold font-mono text-white">{Math.round(p.progress || 0)}%</div>
          </div>
          <div className="mt-4"><Bar pct={p.progress} tone={p.paused ? "bg-amber-400" : "bg-emerald-400"} /></div>
        </>
      ) : (
        <div className="text-sm text-zinc-400">{p?.connected ? (p.done ? "Done: take it off once the bed is cool." : "Ready for the next job.") : "Switch it on and plug in the USB cable on the workstation."}</div>
      )}
      {p?.connected && (
        <div className="flex gap-5 mt-5 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5"><Flame className="size-3.5" />Nozzle <b className="font-mono text-zinc-200">{Math.round(p.hotend || 0)}°</b>{p.hotend_target ? <span className="text-zinc-600">/{Math.round(p.hotend_target)}°</span> : null}</span>
          <span className="flex items-center gap-1.5"><Thermometer className="size-3.5" />Bed <b className="font-mono text-zinc-200">{Math.round(p.bed || 0)}°</b>{p.bed_target ? <span className="text-zinc-600">/{Math.round(p.bed_target)}°</span> : null}</span>
        </div>
      )}
      {admin && (p?.printing || p?.paused) && (
        <div className="flex gap-2 mt-5">
          {p.paused ? (
            <button className="pd-btn pd-btn-ghost" onClick={() => act.mutate({ action: "resume" })}><Play className="size-4" />Resume</button>
          ) : (
            <button className="pd-btn pd-btn-ghost" onClick={() => act.mutate({ action: "pause" })}><Pause className="size-4" />Pause</button>
          )}
          <button className="pd-btn pd-btn-ghost text-red-300 border-red-500/30" onClick={() => setAsking(true)}><Square className="size-4" />Stop</button>
        </div>
      )}
      {asking && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm p-6 flex flex-col justify-center gap-3">
          <div className="text-sm text-white font-medium">Stop {p?.job}?</div>
          <div className="text-xs text-zinc-400">Batsy works out the filament and time it used up to this point and books it as a loss. The job goes back to the queue for a reprint.</div>
          <div className="flex flex-wrap gap-1.5">
            {["Spaghetti / detached", "Bed adhesion", "Layer shift", "Filament ran out", "Clog / under-extrusion", "Wrong settings", "Customer changed mind"].map((r) => (
              <button key={r} onClick={() => setReason(r)} className={`text-[11px] rounded-full px-2.5 py-1 border ${reason === r ? "border-emerald-400 text-emerald-300" : "border-white/10 text-zinc-400"}`}>{r}</button>
            ))}
          </div>
          <input className="pd-input" placeholder="Or say why…" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2 justify-end">
            <button className="pd-btn pd-btn-ghost" onClick={() => setAsking(false)}>Keep printing</button>
            <button className="pd-btn pd-btn-danger" onClick={() => { act.mutate({ action: "stop", reason }); setAsking(false); setReason(""); }}>Stop the print</button>
          </div>
        </div>
      )}
      {running && !p?.printing && !p?.paused && <div className="text-xs text-zinc-500 mt-3">Recording the last run…</div>}
    </Card>
  );
}
