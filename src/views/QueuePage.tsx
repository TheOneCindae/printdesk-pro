"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowUpToLine, Box, GripVertical, ListOrdered, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardTitle, Empty, Loading, Pill, PrinterCard } from "@/components/shop/ui";
import { useMe, useShop, useShopAction } from "@/hooks/useShop";
import { ago, grams, hrs, inr, type Job, type Overview, type Run } from "@/lib/batsy";

export function QueuePage() {
  const { isAdmin } = useMe();
  const { data, isLoading } = useShop<Overview>("overview", 3000);
  const { data: fails } = useShop<{ failures: Run[] }>(isAdmin ? "failures?limit=8" : null, 15000);
  const act = useShopAction("queue");
  const [order, setOrder] = useState<Job[]>([]);
  const [drag, setDrag] = useState<number | null>(null);

  useEffect(() => { if (data && drag === null) setOrder(data.queue.filter((j) => j.status !== "printing")); }, [data, drag]);
  if (isLoading || !data) return <><PageHeader title="Print queue" /><Loading /></>;

  const printing = data.queue.find((j) => j.status === "printing");
  const busy = !!(data.printer?.printing || data.printer?.paused || data.running);
  const total = order.reduce((t, j) => t + j.left_hours, 0);

  const onDrop = () => {
    if (drag === null) return;
    setDrag(null);
    act.mutate({ action: "reorder", ids: order.map((j) => j.id) });
  };
  const moveOver = (id: number) => {
    if (drag === null || drag === id) return;
    setOrder((list) => {
      const from = list.findIndex((j) => j.id === drag);
      const to = list.findIndex((j) => j.id === id);
      const n = [...list];
      const [x] = n.splice(from, 1);
      n.splice(to, 0, x);
      return n;
    });
  };

  return (
    <>
      <PageHeader title="Print queue" subtitle={`${order.length} jobs · ${hrs(total)} of printing${isAdmin ? " · drag to change the order" : ""}`} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-5">
          <PrinterCard printer={data.printer} running={data.running} admin={isAdmin} />
          {printing && (
            <Card>
              <CardTitle>On the bed</CardTitle>
              <JobLine j={printing} />
            </Card>
          )}
          {isAdmin && fails && fails.failures.length > 0 && <Failures runs={fails.failures} />}
        </div>

        <div className="lg:col-span-2">
          {order.length === 0 ? (
            <Empty icon={<ListOrdered className="size-10" />} title="The queue is empty" sub="Confirm a quote and its parts come here, sliced with their settings." />
          ) : (
            <ol className="space-y-3">
              {order.map((j, i) => (
                <li key={j.id}
                    draggable={isAdmin}
                    onDragStart={() => setDrag(j.id)}
                    onDragOver={(e) => { e.preventDefault(); moveOver(j.id); }}
                    onDragEnd={onDrop}
                    className={`rounded-[24px] bg-[#111111] border p-4 flex gap-4 items-center transition-all ${drag === j.id ? "border-emerald-400/60 opacity-70" : j.status === "failed" ? "border-red-500/25" : "border-white/5"}`}>
                  {isAdmin && <GripVertical className="size-4 text-zinc-600 cursor-grab shrink-0" />}
                  <span className="text-xs font-mono text-zinc-600 w-5 shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0"><JobLine j={j} /></div>
                  {isAdmin && (
                    <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                      {j.status === "failed" ? (
                        <button className="pd-btn pd-btn-ghost text-xs" onClick={() => act.mutate({ action: "reprint", id: j.id })}><RotateCcw className="size-3.5" />Reprint</button>
                      ) : (
                        <button className="pd-btn pd-btn-primary text-xs" disabled={busy || j.status !== "ready" || act.isPending}
                                title={busy ? "The printer is busy" : j.status !== "ready" ? (j.note || "Not sliced yet") : "Is the bed clear?"}
                                onClick={() => confirm(`Print ${j.order_code} ${j.part} (${j.plate} on the plate, ${hrs(j.plate_hours)})?\n\nIs the bed clear?`) && act.mutate({ action: "print", id: j.id })}>
                          <Play className="size-3.5" />Print
                        </button>
                      )}
                      <div className="flex gap-1">
                        <IconBtn title="To the top" onClick={() => act.mutate({ action: "move", id: j.id, where: "top" })}><ArrowUpToLine className="size-3.5" /></IconBtn>
                        <IconBtn title="To the bottom" onClick={() => act.mutate({ action: "move", id: j.id, where: "bottom" })}><ArrowDownToLine className="size-3.5" /></IconBtn>
                        <IconBtn title="Take it out of the queue" onClick={() => confirm(`Remove ${j.part} from the queue?`) && act.mutate({ action: "cancel", id: j.id })}><X className="size-3.5" /></IconBtn>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </>
  );
}

function IconBtn({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="size-8 rounded-xl border border-white/10 text-zinc-400 hover:text-white grid place-items-center">{children}</button>;
}

function JobLine({ j }: { j: Job }) {
  const { isAdmin } = useMe();
  const set = useShopAction("queue");
  const o = j.options || {};
  return (
    <div className="flex gap-4 items-center">
      {j.has_preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/batsy/part/preview?id=${j.part_id}`} alt="" className="size-14 rounded-2xl object-cover bg-black shrink-0" />
      ) : <div className="size-14 rounded-2xl bg-white/5 grid place-items-center shrink-0"><Box className="size-5 text-zinc-600" /></div>}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/orders/${j.order_id}`} className="text-sm text-white hover:underline truncate">{j.part}</Link>
          <Pill status={j.status} />
          {j.due && <span className="text-[11px] text-amber-300/80">due {j.due}</span>}
        </div>
        <div className="text-xs text-zinc-500 truncate mt-0.5">{j.order_code} · {j.customer || j.order_title} · {o.material || "PLA"}{o.color ? ` ${o.color}` : ""}{o.layer_height ? ` · ${o.layer_height} mm` : ""}{o.infill != null ? ` · ${o.infill}%` : ""}</div>
        <div className="text-xs text-zinc-400 mt-1 font-mono flex flex-wrap gap-x-3">
          <span>{j.done_copies}/{j.copies} done</span>
          <span className="flex items-center gap-1">
            {isAdmin && j.status !== "printing" ? (
              <select className="bg-transparent text-zinc-300" value={j.per_plate} onChange={(e) => set.mutate({ action: "set", id: j.id, per_plate: Number(e.target.value) })}>
                {Array.from({ length: Math.min(j.copies, 12) }, (_, k) => k + 1).map((n) => <option key={n} value={n} className="bg-black">{n}</option>)}
              </select>
            ) : j.per_plate}/plate
          </span>
          <span>{hrs(j.plate_hours)}/plate</span>
          <span>{grams(j.plate_grams)}</span>
          <span className="text-zinc-600">{hrs(j.left_hours)} left{j.starts_in_h ? ` · starts in ~${hrs(j.starts_in_h)}` : ""}</span>
        </div>
        {j.note && <div className="text-[11px] text-amber-300 mt-1">{j.note}</div>}
      </div>
    </div>
  );
}

function Failures({ runs }: { runs: Run[] }) {
  const set = useShopAction("run", true);
  return (
    <Card>
      <CardTitle right={<Link href="/dashboard" className="text-xs text-zinc-400 hover:text-white">Money</Link>}>Stopped & failed</CardTitle>
      <ul className="space-y-3">
        {runs.map((r) => (
          <li key={r.id} className="text-sm">
            <div className="flex justify-between gap-2"><span className="truncate text-zinc-200">{r.code} {r.part}</span><span className="font-mono text-red-300">−{inr(r.loss)}</span></div>
            <div className="text-xs text-zinc-500">{r.outcome} at {Math.round(r.progress || 0)}% · {grams(r.grams)} · {hrs(r.hours)} · {ago(r.started)}</div>
            <input className="pd-input mt-1.5 !py-1.5 text-xs" defaultValue={r.reason || ""} placeholder="Why did it fail?"
                   onBlur={(e) => e.target.value !== (r.reason || "") && set.mutate({ id: r.id, reason: e.target.value })} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
