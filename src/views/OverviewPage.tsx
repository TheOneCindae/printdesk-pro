"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Brain, FileBox, ListOrdered, Plus } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardTitle, Empty, Loading, Pill, PrinterCard, Stat } from "@/components/shop/ui";
import { useMe, useShop } from "@/hooks/useShop";
import { ago, grams, hrs, inr, type Overview } from "@/lib/batsy";

export function OverviewPage() {
  const { isAdmin } = useMe();
  const { data, isLoading } = useShop<Overview>("overview", 4000);
  const router = useRouter();
  const [q, setQ] = useState("");

  if (isLoading || !data) return <><PageHeader title="PrintDesk" subtitle="Run by Batsy." /><Loading /></>;
  const next = data.queue.filter((j) => j.status !== "printing").slice(0, 5);
  const m = data.month;
  const c = data.counts || {};

  return (
    <>
      <PageHeader
        title="PrintDesk"
        subtitle={data.today}
        actions={<Link href="/orders?new=1" className="pd-btn pd-btn-primary"><Plus className="size-4" />New quote</Link>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Quotes waiting" value={c.quote || 0} sub="not confirmed yet" />
        <Stat label="In production" value={(c.confirmed || 0) + (c.printing || 0)} sub={`${data.queue.length} jobs in the queue`} />
        <Stat label="Ready to deliver" value={c.ready || 0} tone={c.ready ? "text-amber-300" : ""} />
        {isAdmin && m ? (
          <Stat label="Profit, 30 days" value={inr(m.profit)} tone={m.profit < 0 ? "text-red-300" : "text-emerald-300"}
                sub={`${inr(m.revenue)} in · ${inr(m.failure_loss)} lost to failures`} />
        ) : (
          <Stat label="Queue time" value={hrs(data.queue.reduce((t, j) => t + j.left_hours, 0))} sub="printed back to back" />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-5">
          <PrinterCard printer={data.printer} running={data.running} admin={isAdmin} />
          <Card>
            <CardTitle right={<Brain className="size-4 text-emerald-400" />}>Ask Batsy</CardTitle>
            <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/brain?q=${encodeURIComponent(q)}`); }}>
              <input className="pd-input" value={q} onChange={(e) => setQ(e.target.value)}
                     placeholder={isAdmin ? "What should I print next?" : "When will PD-2611-004 be ready?"} />
            </form>
            <p className="text-xs text-zinc-500 mt-2">The local model answers what it can; Claude on the workstation takes the hard ones.</p>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardTitle right={<Link href="/queue" className="text-xs text-zinc-400 hover:text-white flex items-center gap-1">Queue <ArrowRight className="size-3" /></Link>}>
            Next up
          </CardTitle>
          {next.length === 0 ? (
            <Empty icon={<ListOrdered className="size-10" />} title="Nothing queued" sub="Confirmed quotes land here, sliced and ready." />
          ) : (
            <ol className="divide-y divide-white/5">
              {next.map((j, i) => (
                <li key={j.id} className="py-3 flex items-center gap-4">
                  <span className="text-xs font-mono text-zinc-600 w-5">{i + 1}</span>
                  {j.has_preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/batsy/part/preview?id=${j.part_id}`} alt="" className="size-11 rounded-xl object-cover bg-black" />
                  ) : <div className="size-11 rounded-xl bg-white/5 grid place-items-center"><FileBox className="size-4 text-zinc-600" /></div>}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-white truncate">{j.part} <span className="text-zinc-500">× {j.copies - j.done_copies}</span></div>
                    <div className="text-xs text-zinc-500 truncate">{j.order_code} · {j.customer || j.order_title}{j.due ? ` · due ${j.due}` : ""}</div>
                  </div>
                  <div className="text-right text-xs text-zinc-400 font-mono hidden sm:block">{hrs(j.left_hours)}<br />{grams(j.plate_grams)}/plate</div>
                  <Pill status={j.status} />
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle>What just happened</CardTitle>
        {data.events.length === 0 ? <p className="text-sm text-zinc-500">Nothing yet.</p> : (
          <ul className="space-y-2.5">
            {data.events.map((e) => (
              <li key={e.id} className="flex gap-3 text-sm">
                <span className="text-xs text-zinc-600 w-20 shrink-0 pt-0.5">{ago(e.t)}</span>
                <span className={e.kind.startsWith("run_failed") || e.kind.startsWith("run_cancelled") ? "text-red-300" : e.kind === "run_done" ? "text-emerald-300" : "text-zinc-300"}>{e.text}</span>
                <span className="ml-auto text-xs text-zinc-600 shrink-0">{e.who}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {isAdmin && data.spools && data.spools.length > 0 && (
        <Card>
          <CardTitle right={<Link href="/settings#spools" className="text-xs text-zinc-400 hover:text-white">Spools</Link>}>Filament</CardTitle>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {data.spools.slice(0, 4).map((s) => (
              <div key={s.id} className="rounded-2xl bg-white/[0.03] p-4">
                <div className="text-sm text-white">{s.material} {s.color}</div>
                <div className={`text-xs mt-1 font-mono ${s.left_g < 150 ? "text-amber-300" : "text-zinc-400"}`}>{Math.round(s.left_g)} g left{s.active ? " · active" : ""}</div>
                <div className="h-1 rounded-full bg-white/5 mt-2 overflow-hidden"><div className="h-full bg-emerald-400" style={{ width: `${Math.max(0, (100 * s.left_g) / (s.weight_g || 1))}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
