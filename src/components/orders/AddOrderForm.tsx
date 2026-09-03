import { useState } from "react";
import { ChevronDown, Plus, Shield } from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import { CURRENT_USER } from "@/lib/types";

const PRINTERS = [
  "Bambu Lab X1C",
  "Prusa MK4",
  "Creality K1 Max",
  "Formlabs Form 3+",
  "Unassigned"
];

const PRIORITIES = ["low", "medium", "high", "critical"];

export function AddOrderForm() {
  const { create, schemaFallbackMode } = useOrders();
  const { rates } = usePricingRates();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_address: "",
    product_name: "",
    product_description: "",
    estimated_filament_grams: "",
    print_time_hours: "",
    priority: "medium",
    printer_assigned: "Bambu Lab X1C",
    manual_suggested_price: "",
    override_suggested_price: false,
    final_price: "",
    final_price_edited: false,
  });

  const grams = parseFloat(form.estimated_filament_grams) || 0;
  const hours = parseFloat(form.print_time_hours) || 0;
  const preview = calculatePrice(
    { filament_grams: grams, print_hours: hours },
    rates
  );

  const suggestedPrice = form.override_suggested_price
    ? parseFloat(form.manual_suggested_price) || 0
    : preview.final_price;

  const finalPrice = form.final_price_edited
    ? parseFloat(form.final_price) || 0
    : suggestedPrice;

  const set = <K extends keyof typeof form>(k: K, v: any) =>
    setForm((f) => ({ ...f, [k]: v }));

  const isSuggestedInvalid = form.override_suggested_price && (parseFloat(form.manual_suggested_price) < 0 || form.manual_suggested_price.trim() === "");
  const isFinalInvalid = form.final_price_edited && (parseFloat(form.final_price) < 0 || form.final_price.trim() === "");

  const errors = {
    customer_name: !form.customer_name.trim() ? "Required" : "",
    product_name: !form.product_name.trim() ? "Required" : "",
    estimated_filament_grams: grams < 0 ? "Must be ≥ 0" : "",
    print_time_hours: hours < 0 ? "Must be ≥ 0" : "",
    suggested_price: isSuggestedInvalid ? "Must be ≥ 0" : "",
    final_price: isFinalInvalid ? "Must be ≥ 0" : "",
  };
  
  const valid =
    form.customer_name.trim() &&
    form.product_name.trim() &&
    grams >= 0 &&
    hours >= 0 &&
    !isSuggestedInvalid &&
    !isFinalInvalid;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSubmitting(true);
    try {
      const baseProductionCost = preview.manufacturing_cost;
      const estimatedProfit = suggestedPrice - baseProductionCost;
      const actualProfit = finalPrice - baseProductionCost;

      await create({
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim() || undefined,
        customer_address: form.customer_address.trim() || undefined,
        product_name: form.product_name.trim(),
        product_description: form.product_description.trim() || undefined,
        estimated_filament_grams: grams,
        actual_filament_used: grams, // initial
        print_time_hours: hours,
        filament_cost_per_gram: rates.filament_cost_per_gram,
        
        // Costing
        base_production_cost: baseProductionCost,
        actual_production_cost: baseProductionCost,
        suggested_price: suggestedPrice,
        final_price: finalPrice,
        estimated_price: suggestedPrice,
        final_sold_price: finalPrice,
        estimated_profit: estimatedProfit,
        actual_profit: actualProfit, // initial equal to actual profit
        
        priority: form.priority as any,
        printer_assigned: form.printer_assigned === "Unassigned" ? undefined : form.printer_assigned,
        status: "QUOTE_CREATED",
      });

      setForm({
        customer_name: "",
        customer_phone: "",
        customer_address: "",
        product_name: "",
        product_description: "",
        estimated_filament_grams: "",
        print_time_hours: "",
        priority: "medium",
        printer_assigned: "Bambu Lab X1C",
        manual_suggested_price: "",
        override_suggested_price: false,
        final_price: "",
        final_price_edited: false,
      });
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pd-card border border-border/40 bg-zinc-950/20">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-md bg-primary/10 text-primary grid place-items-center">
            <Plus className="size-4 animate-pulse" />
          </div>
          <div className="text-left">
            <div className="text-sm font-semibold font-mono tracking-wide text-foreground">
              NEW ERP PRINT ORDER
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <span>Operator:</span>
              <span className="font-mono text-primary">{CURRENT_USER.name}</span>
              {schemaFallbackMode && (
                <span className="ml-2 px-1 rounded bg-yellow-500/10 text-yellow-500 text-[9px] border border-yellow-500/20 flex items-center gap-0.5">
                  <Shield className="size-2.5" /> Fallback Mode
                </span>
              )}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <form
          onSubmit={submit}
          className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border/30 pt-5 bg-zinc-950/40"
        >
          <Field label="Customer Name" error={errors.customer_name}>
            <input
              className="pd-input"
              value={form.customer_name}
              onChange={(e) => set("customer_name", e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              required
            />
          </Field>

          <Field label="Customer Phone">
            <input
              className="pd-input font-mono"
              value={form.customer_phone}
              onChange={(e) => set("customer_phone", e.target.value)}
              placeholder="e.g. +91 98765 43210"
            />
          </Field>

          <Field label="Customer Delivery Address" full>
            <input
              className="pd-input"
              value={form.customer_address}
              onChange={(e) => set("customer_address", e.target.value)}
              placeholder="Full address for shipping details..."
            />
          </Field>

          <Field label="Product Name" error={errors.product_name} full>
            <input
              className="pd-input"
              value={form.product_name}
              onChange={(e) => set("product_name", e.target.value)}
              placeholder="e.g. Mechanical Gear Box Assembler"
              required
            />
          </Field>

          <Field label="Est. Filament Weight (grams)" error={errors.estimated_filament_grams}>
            <input
              className="pd-input font-mono"
              type="number"
              min="0"
              step="0.1"
              value={form.estimated_filament_grams}
              onChange={(e) => set("estimated_filament_grams", e.target.value)}
              placeholder="0.0"
              required
            />
          </Field>

          <Field label="Est. Print Duration (hours)" error={errors.print_time_hours}>
            <input
              className="pd-input font-mono"
              type="number"
              min="0"
              step="0.1"
              value={form.print_time_hours}
              onChange={(e) => set("print_time_hours", e.target.value)}
              placeholder="0.0"
              required
            />
          </Field>

          <Field label="Priority Level">
            <select
              className="pd-input font-mono uppercase text-xs"
              value={form.priority}
              onChange={(e) => set("priority", e.target.value)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Assigned 3D Printer">
            <select
              className="pd-input font-mono text-xs"
              value={form.printer_assigned}
              onChange={(e) => set("printer_assigned", e.target.value)}
            >
              {PRINTERS.map((printer) => (
                <option key={printer} value={printer}>
                  {printer}
                </option>
              ))}
            </select>
          </Field>

          {/* Suggested Price Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="pd-label font-mono text-xs text-muted-foreground mb-0">
                Suggested Price (INR)
              </label>
              <button
                type="button"
                onClick={() => setForm(f => ({
                  ...f,
                  override_suggested_price: !f.override_suggested_price,
                  manual_suggested_price: f.manual_suggested_price || preview.final_price.toString()
                }))}
                className="text-[10px] font-mono text-primary flex items-center gap-1 hover:underline select-none"
              >
                {form.override_suggested_price ? "🔓 Override" : "🔒 Calculated (Edit)"}
              </button>
            </div>
            <input
              type="number"
              min="0"
              className="pd-input font-mono"
              value={form.override_suggested_price ? form.manual_suggested_price : preview.final_price}
              onChange={(e) => set("manual_suggested_price", e.target.value)}
              readOnly={!form.override_suggested_price}
              placeholder="0"
            />
            {errors.suggested_price && (
              <div className="text-xs text-rose-400 font-mono mt-1">⚠️ {errors.suggested_price}</div>
            )}
          </div>

          {/* Final Selling Price Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="pd-label font-mono text-xs text-muted-foreground mb-0">
                Final Selling Price (INR)
              </label>
              {form.final_price_edited && (
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, final_price_edited: false, final_price: "" }))}
                  className="text-[10px] font-mono text-primary hover:underline select-none"
                >
                  Reset to Suggested
                </button>
              )}
            </div>
            <input
              type="number"
              min="0"
              className="pd-input font-mono"
              value={form.final_price_edited ? form.final_price : suggestedPrice}
              onChange={(e) => setForm(f => ({ ...f, final_price_edited: true, final_price: e.target.value }))}
              placeholder="0"
              required
            />
            {errors.final_price && (
              <div className="text-xs text-rose-400 font-mono mt-1">⚠️ {errors.final_price}</div>
            )}
          </div>

          {/* Profit Loss Warning if selling at a loss */}
          {finalPrice < preview.manufacturing_cost && (
            <div className="md:col-span-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-md p-3 font-mono text-xs flex items-center gap-2">
              <span>⚠️</span>
              <strong>Warning:</strong> This order is being sold at a loss.
            </div>
          )}

          {/* Estimated Pricing breakdown ledger */}
          <Field label="Interactive ERP Pricing ledger" full>
            {(() => {
              const profitEst = suggestedPrice - preview.manufacturing_cost;
              const profitAct = finalPrice - preview.manufacturing_cost;
              const profitDiff = profitAct - profitEst;
              
              // Color indicator logic based on actual profit margin
              const marginPct = finalPrice > 0 ? (profitAct / finalPrice) * 100 : -100;
              let borderClass = "border-border/20";
              let bgClass = "bg-zinc-950/40";
              let titleColor = "text-muted-foreground";
              let statusLabel = "Neutral";
              
              if (profitAct < 0) {
                borderClass = "border-rose-500/30";
                bgClass = "bg-rose-950/10";
                titleColor = "text-rose-400";
                statusLabel = "LOSS";
              } else if (marginPct < 15) {
                borderClass = "border-yellow-500/30";
                bgClass = "bg-yellow-950/10";
                titleColor = "text-yellow-500";
                statusLabel = "LOW MARGIN";
              } else {
                borderClass = "border-emerald-500/30";
                bgClass = "bg-emerald-950/10";
                titleColor = "text-emerald-400";
                statusLabel = "PROFITABLE";
              }

              return (
                <div className={`border rounded p-4 font-mono text-xs space-y-3 transition-colors ${borderClass} ${bgClass}`}>
                  <div className="flex justify-between items-center text-[10px] text-muted-foreground uppercase border-b border-border/10 pb-1.5">
                    <span>Pricing Ledger Metrics</span>
                    <span className={`font-bold px-1.5 py-0.5 rounded border border-current bg-zinc-900 ${titleColor}`}>
                      {statusLabel}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <span className="text-muted-foreground block mb-0.5">Mfg. Cost:</span>
                      <span className="font-semibold text-foreground">{formatINR(preview.manufacturing_cost)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-0.5">Suggested Price:</span>
                      <span className="font-semibold text-foreground">{formatINR(suggestedPrice)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-0.5">Final Selling:</span>
                      <span className="font-semibold text-foreground">{formatINR(finalPrice)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-0.5">Profit Difference:</span>
                      <span className={`font-semibold ${profitDiff >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        {profitDiff >= 0 ? "+" : ""}{formatINR(profitDiff)}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-border/10 pt-2.5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-muted-foreground">Est. Profit (Suggested):</span>{" "}
                      <span className="font-bold text-foreground">{formatINR(profitEst)}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-muted-foreground font-semibold">Actual Net Profit:</span>{" "}
                      <span className={`font-bold ${titleColor}`}>{formatINR(profitAct)}</span>
                      {finalPrice > 0 && (
                        <span className={`text-xs ml-1.5 font-normal ${titleColor}`}>({marginPct.toFixed(0)}% margin)</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </Field>

          <Field label="Product Specifications / Operator Notes" full>
            <textarea
              className="pd-input min-h-20 resize-y"
              value={form.product_description}
              onChange={(e) => set("product_description", e.target.value)}
              placeholder="E.g., Infill: 20% Gyroid, Material: PLA Black, Nozzle: 0.4mm..."
            />
          </Field>

          <div className="md:col-span-2 flex flex-wrap items-center justify-end gap-2 border-t border-border/20 pt-4 mt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="pd-btn pd-btn-ghost font-mono text-xs"
            >
              Cancel
            </button>
            <button
              disabled={!valid || submitting}
              className="pd-btn pd-btn-primary disabled:opacity-60 font-mono text-xs flex items-center gap-1.5"
            >
              {submitting ? "Processing…" : "Initialize Order Queue"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Field({
  label,
  children,
  error,
  full,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label className="pd-label font-mono text-xs text-muted-foreground mb-1 block">
        {label}
      </label>
      {children}
      {error && (
        <div className="text-xs text-rose-400 font-mono mt-1 flex items-center gap-1">
          <span>⚠️</span> {error}
        </div>
      )}
    </div>
  );
}
