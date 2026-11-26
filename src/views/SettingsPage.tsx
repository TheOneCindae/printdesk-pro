"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardTitle } from "@/components/shop/ui";
import { useMe, useShop, useShopAction } from "@/hooks/useShop";
import { inr, type Spool } from "@/lib/batsy";

interface Staff { login: string; name: string; role: string; added: number }
interface Cust { id: number; name: string; phone?: string; email?: string; orders: number; spent: number | null }

export function SettingsPage() {
  const { me } = useMe();
  const { data: staff } = useShop<{ staff: Staff[] }>("staff");
  const { data: spools } = useShop<{ spools: Spool[] }>("spools");
  const { data: cust } = useShop<{ customers: Cust[] }>("customers");
  const st = useShopAction("staff");
  const sp = useShopAction("spools");
  const [s, setS] = useState({ login: "", name: "", role: "staff" });
  const [n, setN] = useState({ material: "PLA", color: "", brand: "", price: "", weight_g: "1000", active: true });

  return (
    <>
      <PageHeader title="Settings" subtitle={`Signed in by Tailscale as ${me?.login} (${me?.role}). Everything here lives in Batsy on the workstation.`} />

      <Card>
        <CardTitle>Team</CardTitle>
        <p className="text-xs text-zinc-500 mb-4">People are recognised by their Tailscale login: no passwords. Staff make quotes and orders and see the queue; admins also print, reorder, set prices and see the money. Someone not on the list sees their login on the "not on the team" page: add it here.</p>
        <form className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-5" onSubmit={(e) => { e.preventDefault(); if (s.login) { st.mutate(s); setS({ login: "", name: "", role: "staff" }); } }}>
          <input className="pd-input sm:col-span-2" placeholder="their-login@gmail.com (Tailscale)" value={s.login} onChange={(e) => setS({ ...s, login: e.target.value })} />
          <input className="pd-input" placeholder="Name" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} />
          <div className="flex gap-2">
            <select className="pd-input" value={s.role} onChange={(e) => setS({ ...s, role: e.target.value })}><option value="staff">staff</option><option value="admin">admin</option></select>
            <button className="pd-btn pd-btn-primary">Add</button>
          </div>
        </form>
        <ul className="divide-y divide-white/5">
          <li className="py-2.5 flex justify-between text-sm"><span>You (this workstation's Tailscale login, and the paired phone)</span><span className="text-emerald-400 text-xs">admin</span></li>
          {(staff?.staff || []).map((x) => (
            <li key={x.login} className="py-2.5 flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0"><div>{x.name}</div><div className="text-xs text-zinc-500 font-mono truncate">{x.login}</div></div>
              <div className="flex items-center gap-3">
                <span className={`text-xs ${x.role === "admin" ? "text-emerald-400" : "text-zinc-400"}`}>{x.role}</span>
                <button className="text-zinc-600 hover:text-red-300" onClick={() => confirm(`Remove ${x.name}?`) && st.mutate({ action: "remove", login: x.login })}><Trash2 className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <div id="spools" />
        <CardTitle>Filament spools</CardTitle>
        <p className="text-xs text-zinc-500 mb-4">The active spool of each material sets its real cost per gram, and every print takes its grams off it (failed ones too). Batsy warns when one runs low with jobs waiting.</p>
        <form className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-5" onSubmit={(e) => { e.preventDefault(); sp.mutate({ action: "add", ...n, price: Number(n.price) || 0, weight_g: Number(n.weight_g) || 1000 }); setN({ ...n, color: "", price: "" }); }}>
          <select className="pd-input" value={n.material} onChange={(e) => setN({ ...n, material: e.target.value })}>{["PLA", "PETG", "ABS", "ASA", "TPU"].map((m) => <option key={m}>{m}</option>)}</select>
          <input className="pd-input" placeholder="Colour" value={n.color} onChange={(e) => setN({ ...n, color: e.target.value })} />
          <input className="pd-input" placeholder="Brand" value={n.brand} onChange={(e) => setN({ ...n, brand: e.target.value })} />
          <input className="pd-input font-mono" placeholder="Price ₹" value={n.price} onChange={(e) => setN({ ...n, price: e.target.value })} />
          <input className="pd-input font-mono" placeholder="Grams" value={n.weight_g} onChange={(e) => setN({ ...n, weight_g: e.target.value })} />
          <button className="pd-btn pd-btn-primary">Add spool</button>
        </form>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(spools?.spools || []).map((x) => (
            <div key={x.id} className={`rounded-2xl p-4 border ${x.active ? "border-emerald-400/30 bg-emerald-400/[0.03]" : "border-white/5"}`}>
              <div className="flex justify-between text-sm"><span>{x.material} {x.color} <span className="text-zinc-500">{x.brand}</span></span>{x.active ? <span className="text-xs text-emerald-400">active</span> : null}</div>
              <div className="text-xs text-zinc-500 mt-1 font-mono">{Math.round(x.left_g)} / {Math.round(x.weight_g)} g · {inr(x.price)} · ₹{(x.price / (x.weight_g || 1)).toFixed(2)}/g</div>
              <div className="h-1 rounded-full bg-white/5 mt-2 overflow-hidden"><div className={`h-full ${x.left_g < 150 ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${Math.max(0, (100 * x.left_g) / (x.weight_g || 1))}%` }} /></div>
              <div className="flex gap-2 mt-3">
                {!x.active && <button className="text-xs text-zinc-300 hover:text-white" onClick={() => sp.mutate({ action: "activate", id: x.id })}>Load it</button>}
                <button className="text-xs text-zinc-500 hover:text-red-300 ml-auto" onClick={() => confirm("Finished with this spool?") && sp.mutate({ action: "finish", id: x.id })}>Finished</button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Customers</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-zinc-500 text-left"><th className="font-normal pb-2">Name</th><th className="font-normal">Phone</th><th className="font-normal text-right">Orders</th><th className="font-normal text-right">Spent</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {(cust?.customers || []).map((c) => (
                <tr key={c.id}><td className="py-2">{c.name}</td><td className="text-zinc-400">{c.phone}</td><td className="text-right font-mono">{c.orders}</td><td className="text-right font-mono">{inr(c.spent)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardTitle>Moving from the old PrintDesk</CardTitle>
        <p className="text-sm text-zinc-400">Your earlier orders and price list in Supabase can be copied into Batsy once, on the workstation:</p>
        <pre className="mt-3 text-xs bg-black rounded-xl p-4 overflow-x-auto font-mono text-zinc-300">batsy shop import-supabase --env ~/elco/printdesk-pro/.env</pre>
      </Card>
    </>
  );
}
