"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardTitle, Loading, Pill, Stat } from "@/components/shop/ui";
import { useShop, useShopAction } from "@/hooks/useShop";
import { ago, grams, hrs, inr, type Pnl, type Run } from "@/lib/batsy";

interface Reports { pnl: Pnl; daily: { day: string; revenue: number; cost: number; loss: number; hours: number }[]; failures: Run[] }
interface Expense { id: number; t: number; category: string; amount: number; note: string; who: string }
const PERIODS = [7, 30, 90, 365];
const CATS = ["filament", "parts & repairs", "electricity", "rent", "shipping", "packaging", "software", "marketing", "other"];

export function MoneyPage() {
  const [days, setDays] = useState(30);
  const { data, isLoading } = useShop<Reports>(`reports?days=${days}`, 30000);
  const { data: runs } = useShop<{ runs: Run[] }>("runs?limit=40", 30000);
  const { data: exp } = useShop<{ expenses: Expense[] }>("expenses");
  const addExp = useShopAction("expenses");
  const [e, setE] = useState({ category: "filament", amount: "", note: "" });

  return (
    <>
      <PageHeader title="Money" subtitle="Revenue counts when an order is delivered. Failures are what stopped prints really used."
        actions={<div className="flex gap-1">{PERIODS.map((d) => (
          <button key={d} onClick={() => setDays(d)} className={`px-3.5 py-1.5 rounded-full text-xs ${days === d ? "bg-white text-black" : "bg-[#111] text-zinc-400"}`}>{d === 365 ? "Year" : `${d} days`}</button>
        ))}</div>} />
      {isLoading || !data ? <Loading /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Revenue" value={inr(data.pnl.revenue)} sub={`${data.pnl.orders_delivered} orders delivered`} />
            <Stat label="Profit" value={inr(data.pnl.profit)} tone={data.pnl.profit < 0 ? "text-red-300" : "text-emerald-300"} sub="after printing, failures, expenses" />
            <Stat label="Lost to failures" value={inr(data.pnl.failure_loss)} tone={data.pnl.failure_loss ? "text-red-300" : ""}
                  sub={`${data.pnl.failed_runs} of ${data.pnl.runs} runs · ${Math.round(data.pnl.failure_rate * 100)}% · ${grams(data.pnl.grams_wasted)} wasted`} />
            <Stat label="Owed to you" value={inr(data.pnl.owed)} tone={data.pnl.owed ? "text-amber-300" : ""} sub="delivered, not fully paid" />
            <Stat label="Printing cost" value={inr(data.pnl.print_cost)} sub={`${grams(data.pnl.grams_used)} filament`} />
            <Stat label="Expenses" value={inr(data.pnl.expenses)} />
            <Stat label="Printer busy" value={`${Math.round(data.pnl.utilisation * 100)}%`} sub={`${hrs(data.pnl.print_hours)} printing`} />
            <Stat label="Margin" value={data.pnl.revenue ? `${Math.round((100 * data.pnl.profit) / data.pnl.revenue)}%` : "–"} />
          </div>

          <Card>
            <CardTitle>Day by day</CardTitle>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.daily} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#1f1f1f" />
                  <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(8)} tick={{ fill: "#71717a", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} contentStyle={{ background: "#111", border: "1px solid #222", borderRadius: 14, fontSize: 12 }}
                           formatter={(v: number, n: string) => [inr(v), n]} />
                  <Bar dataKey="revenue" name="Revenue" fill="#34D399" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cost" name="Printing cost" stackId="c" fill="#52525b" />
                  <Bar dataKey="loss" name="Failure loss" stackId="c" fill="#f87171" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardTitle>Every print</CardTitle>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-xs text-zinc-500 text-left"><th className="pb-2 font-normal">Job</th><th className="font-normal">Result</th><th className="font-normal text-right">Used</th><th className="font-normal text-right">Cost</th></tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {(runs?.runs || []).map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-2"><div className="truncate max-w-48">{r.code} {r.part}</div><div className="text-[11px] text-zinc-600">{ago(r.started)}{r.reason ? ` · ${r.reason}` : ""}</div></td>
                        <td><Pill status={r.outcome === "cancelled" ? "failed" : r.outcome} />{r.outcome !== "done" && r.outcome !== "printing" && <div className="text-[11px] text-zinc-600 mt-0.5">at {Math.round(r.progress || 0)}%</div>}</td>
                        <td className="text-right font-mono text-xs text-zinc-400">{grams(r.grams)}<br />{hrs(r.hours)}</td>
                        <td className={`text-right font-mono ${r.loss ? "text-red-300" : ""}`}>{r.loss ? `−${inr(r.loss)}` : inr(r.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!runs?.runs.length && <p className="text-sm text-zinc-500">No prints yet.</p>}
              </div>
            </Card>

            <Card>
              <CardTitle>Expenses</CardTitle>
              <form className="grid grid-cols-3 gap-2 mb-4" onSubmit={(ev) => { ev.preventDefault(); if (Number(e.amount)) { addExp.mutate({ ...e, amount: Number(e.amount) }); setE({ ...e, amount: "", note: "" }); } }}>
                <select className="pd-input" value={e.category} onChange={(ev) => setE({ ...e, category: ev.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
                <input className="pd-input font-mono" placeholder="₹" value={e.amount} onChange={(ev) => setE({ ...e, amount: ev.target.value })} />
                <button className="pd-btn pd-btn-primary">Add</button>
                <input className="pd-input col-span-3" placeholder="What for (e.g. 2 kg eSun PLA+ black)" value={e.note} onChange={(ev) => setE({ ...e, note: ev.target.value })} />
              </form>
              <ul className="divide-y divide-white/5 text-sm">
                {(exp?.expenses || []).slice(0, 15).map((x) => (
                  <li key={x.id} className="py-2 flex justify-between gap-3">
                    <div className="min-w-0"><div className="truncate">{x.note || x.category}</div><div className="text-[11px] text-zinc-600">{x.category} · {ago(x.t)}</div></div>
                    <div className="flex items-center gap-2"><span className="font-mono">{inr(x.amount)}</span>
                      <button className="text-zinc-600 hover:text-red-300 text-xs" onClick={() => addExp.mutate({ action: "delete", id: x.id })}>✕</button></div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
