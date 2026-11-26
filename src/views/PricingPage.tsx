"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardTitle, Loading } from "@/components/shop/ui";
import { useShop, useShopAction } from "@/hooks/useShop";
import { api, inr, type Quote } from "@/lib/batsy";

type Rates = Record<string, number> & { materials: Record<string, number> };
const FIELDS: [string, string, string][] = [
  ["machine_rate_per_hour", "Machine wear", "₹/h"],
  ["printer_watts", "Printer draw (0 = flat rate)", "W"],
  ["kwh_price", "Electricity", "₹/kWh"],
  ["electricity_rate_per_hour", "Electricity, flat", "₹/h"],
  ["filament_cost_per_gram", "Filament, other materials", "₹/g"],
  ["maintenance_pct", "Maintenance buffer", "%"],
  ["risk_pct", "Risk / failure buffer", "%"],
  ["labour_pct", "Labour buffer", "%"],
  ["design_pct", "Design buffer", "%"],
  ["packaging_flat", "Packaging per order", "₹"],
  ["profit_margin_pct", "Profit margin", "%"],
  ["rush_pct", "Rush (due < 48 h)", "%"],
  ["design_rate_per_hour", "Your modelling time", "₹/h"],
  ["min_price", "Minimum order", "₹"],
  ["round_to", "Round prices up to", "₹"],
];

export function PricingPage() {
  const { data, isLoading } = useShop<{ rates: Rates; defaults: Rates }>("rates");
  const save = useShopAction("rates");
  const [form, setForm] = useState<Rates | null>(null);
  const [calc, setCalc] = useState({ grams: 150, hours: 6, material: "PLA", qty: 1 });
  const [out, setOut] = useState<Quote | null>(null);
  const [newMat, setNewMat] = useState("");

  useEffect(() => { if (data) setForm(data.rates); }, [data]);
  useEffect(() => {
    if (!form) return;
    const t = setTimeout(() => {
      api<Quote>("price", calc).then(setOut).catch(() => setOut(null));
    }, 250);
    return () => clearTimeout(t);
  }, [calc, data]); // the calculator prices with the SAVED list (what quotes use)

  if (isLoading || !form || !data) return <><PageHeader title="Pricing" /><Loading /></>;
  const dirty = JSON.stringify(form) !== JSON.stringify(data.rates);
  const power = form.printer_watts ? (form.printer_watts / 1000) * form.kwh_price : form.electricity_rate_per_hour;

  return (
    <>
      <PageHeader title="Pricing" subtitle="Batsy prices every quote from this list. Confirmed orders keep the price they were agreed at."
        actions={<>
          <button className="pd-btn pd-btn-ghost" onClick={() => setForm(data.rates)} disabled={!dirty}><RotateCcw className="size-4" />Undo</button>
          <button className="pd-btn pd-btn-primary" disabled={!dirty || save.isPending}
                  onClick={async () => { await save.mutateAsync({ rates: form }); toast.success("Price list saved"); }}><Save className="size-4" />Save</button>
        </>} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardTitle>Rates</CardTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FIELDS.map(([k, label, unit]) => (
              <div key={k}>
                <label className="pd-label">{label}</label>
                <div className="relative">
                  <input type="number" step="any" className="pd-input font-mono pr-16" value={form[k] ?? 0}
                         onChange={(e) => setForm({ ...form, [k]: Number(e.target.value) } as Rates)} />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-500">{unit}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-500 mt-4">Power works out to {inr(power)} per printing hour. A material's price per gram comes from its active spool (price ÷ weight) when you have one, else from below.</p>

          <h4 className="text-sm font-medium mt-8 mb-3">Filament by material (₹/g)</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(form.materials).map(([m, v]) => (
              <div key={m}>
                <label className="pd-label">{m}</label>
                <input type="number" step="0.05" className="pd-input font-mono" value={v}
                       onChange={(e) => setForm({ ...form, materials: { ...form.materials, [m]: Number(e.target.value) } } as Rates)} />
              </div>
            ))}
            <div>
              <label className="pd-label">Add material</label>
              <form onSubmit={(e) => { e.preventDefault(); const m = newMat.trim().toUpperCase(); if (m) { setForm({ ...form, materials: { ...form.materials, [m]: form.filament_cost_per_gram } } as Rates); setNewMat(""); } }}>
                <input className="pd-input" placeholder="e.g. PLA-CF" value={newMat} onChange={(e) => setNewMat(e.target.value)} />
              </form>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle>Try a price</CardTitle>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="pd-label">Grams each</label><input type="number" className="pd-input font-mono" value={calc.grams} onChange={(e) => setCalc({ ...calc, grams: Number(e.target.value) })} /></div>
            <div><label className="pd-label">Hours each</label><input type="number" step="0.1" className="pd-input font-mono" value={calc.hours} onChange={(e) => setCalc({ ...calc, hours: Number(e.target.value) })} /></div>
            <div><label className="pd-label">Material</label><select className="pd-input" value={calc.material} onChange={(e) => setCalc({ ...calc, material: e.target.value })}>{Object.keys(data.rates.materials).map((m) => <option key={m}>{m}</option>)}</select></div>
            <div><label className="pd-label">Copies</label><input type="number" min={1} className="pd-input font-mono" value={calc.qty} onChange={(e) => setCalc({ ...calc, qty: Math.max(1, Number(e.target.value)) })} /></div>
          </div>
          {out && out.lines[0] && (
            <div className="mt-5 space-y-1.5 text-sm">
              {([["Filament", out.lines[0].material], ["Machine", out.lines[0].machine], ["Power", out.lines[0].power], ["Buffers", out.lines[0].buffers], ["Packaging", out.packaging]] as [string, number][]).map(([k, v]) => (
                <div key={k} className="flex justify-between text-zinc-400"><span>{k}</span><span className="font-mono">{inr(v)}</span></div>
              ))}
              <div className="flex justify-between text-zinc-300 border-t border-white/5 pt-2"><span>Costs you</span><span className="font-mono">{inr(out.manufacturing)}</span></div>
              <div className="flex justify-between items-end pt-2"><span className="text-zinc-400">Charge</span><span className="text-3xl font-semibold font-mono">{inr(out.price)}</span></div>
              <div className="flex justify-between text-emerald-300 text-xs"><span>Profit</span><span className="font-mono">{inr(out.profit)}</span></div>
              {dirty && <p className="text-[11px] text-amber-300 pt-2">Save to try your changes here.</p>}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
