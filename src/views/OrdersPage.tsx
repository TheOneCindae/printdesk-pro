"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FileBox, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, Empty, Loading, Pill } from "@/components/shop/ui";
import { useShop, useShopAction } from "@/hooks/useShop";
import { ago, inr, type Order } from "@/lib/batsy";

const TABS = [
  { key: "", label: "All" },
  { key: "quote", label: "Quotes" },
  { key: "confirmed,printing", label: "In production" },
  { key: "ready", label: "Ready" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];
const KINDS = ["custom", "prototype", "functional", "miniature", "decor", "keychain", "lithophane", "repair"];

export function OrdersPage() {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState("");
  const [find, setFind] = useState("");
  const [open, setOpen] = useState(params.get("new") === "1");
  const { data, isLoading } = useShop<{ orders: Order[] }>(`orders${tab ? `?status=${tab}` : ""}`, 8000);
  const create = useShopAction<Record<string, unknown>, Order>("orders");
  const [f, setF] = useState({ name: "", phone: "", email: "", title: "", due: "", notes: "", kind: "custom" });

  const list = useMemo(() => {
    const s = find.trim().toLowerCase();
    return (data?.orders || []).filter((o) => !s || [o.code, o.title, o.customer?.name, o.customer?.phone].join(" ").toLowerCase().includes(s));
  }, [data, find]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.title.trim()) return;
    const o = await create.mutateAsync({ customer: { name: f.name, phone: f.phone, email: f.email }, title: f.title,
                                         due: f.due, notes: f.notes, kind: f.kind });
    router.push(`/orders/${o.id}`);
  };

  return (
    <>
      <PageHeader title="Orders" subtitle="Every quote and order. Open one to drop in models and let Batsy slice them."
        actions={<button className="pd-btn pd-btn-primary" onClick={() => setOpen(true)}><Plus className="size-4" />New quote</button>} />

      {open && (
        <Card>
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-3 flex items-center justify-between">
              <h3 className="font-semibold">New quote</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-zinc-500 hover:text-white"><X className="size-4" /></button>
            </div>
            <L label="Customer *"><input className="pd-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ananya R." autoFocus /></L>
            <L label="Phone"><input className="pd-input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98xxxxxxxx" /></L>
            <L label="Email"><input className="pd-input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></L>
            <L label="What is it *" wide><input className="pd-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Drone frame arms, 4 pcs" /></L>
            <L label="Type"><select className="pd-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></L>
            <L label="Due (rush under 48 h)"><input type="date" className="pd-input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></L>
            <L label="Notes" wide><input className="pd-input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Colour, finish, where it's used…" /></L>
            <div className="md:col-span-3 flex justify-end gap-2">
              <button type="button" className="pd-btn pd-btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="pd-btn pd-btn-primary" disabled={create.isPending || !f.name.trim() || !f.title.trim()}>
                {create.isPending ? "Creating…" : "Create & add models"}
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap ${tab === t.key ? "bg-white text-black" : "bg-[#111] text-zinc-400 hover:text-white"}`}>{t.label}</button>
          ))}
        </div>
        <div className="relative sm:ml-auto sm:w-72">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
          <input className="pd-input pl-9" placeholder="Code, customer, phone…" value={find} onChange={(e) => setFind(e.target.value)} />
        </div>
      </div>

      {isLoading ? <Loading /> : list.length === 0 ? (
        <Empty icon={<FileBox className="size-10" />} title="No orders here" sub="Start a quote, drop in the customer's STL." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((o) => {
            const done = o.jobs.reduce((t, j) => t + j.done_copies, 0);
            const all = o.jobs.reduce((t, j) => t + j.copies, 0);
            return (
              <Link key={o.id} href={`/orders/${o.id}`} className="rounded-[24px] bg-[#111111] border border-white/5 p-5 hover:border-white/15 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-zinc-500">{o.code}</span>
                  <Pill status={o.status} />
                </div>
                <div className="mt-2 text-white font-medium truncate">{o.title}</div>
                <div className="text-xs text-zinc-500 truncate">{o.customer?.name || "No customer"}{o.due ? ` · due ${o.due}` : ""}</div>
                <div className="flex items-end justify-between mt-4">
                  <div className="text-xs text-zinc-500">{o.parts.length} part{o.parts.length === 1 ? "" : "s"}{all ? ` · ${done}/${all} printed` : ""}<br />{ago(o.updated)}</div>
                  <div className="text-xl font-semibold font-mono">{inr(o.charge)}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

function L({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <div className={wide ? "md:col-span-2" : ""}><label className="pd-label">{label}</label>{children}</div>;
}
