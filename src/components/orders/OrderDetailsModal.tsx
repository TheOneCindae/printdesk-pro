import React, { useState, useEffect } from "react";
import { formatINR, calculatePrice } from "@/lib/pricing";
import { STATUS_DETAILS, isValidTransition } from "@/lib/workflow";
import { usePricingRates } from "@/hooks/usePricingRates";
import {
  X,
  Wrench,
  AlertOctagon,
  History,
  CheckCircle2
} from "lucide-react";
import type { Order, OrderStatus, OrderStatusHistory, OrderFailure } from "@/lib/types";

interface OrderDetailsModalProps {
  order: Order;
  onClose: () => void;
  updateOrder: (id: string, updates: Partial<Order>, historyNotes?: string) => Promise<void>;
  addFailure: (orderId: string, wasteGrams: number, reason: string) => Promise<void>;
  timelineHistory: Record<string, OrderStatusHistory[]>;
  orderFailures: Record<string, OrderFailure[]>;
}

const PRINTERS = [
  "Bambu Lab X1C",
  "Prusa MK4",
  "Creality K1 Max",
  "Formlabs Form 3+",
];

const PRIORITIES = ["low", "medium", "high", "critical"];

export function OrderDetailsModal({
  order,
  onClose,
  updateOrder,
  addFailure,
  timelineHistory,
  orderFailures,
}: OrderDetailsModalProps) {
  // Failure log form state
  const [failWaste, setFailWaste] = useState("");
  const [failReason, setFailReason] = useState("Bed Adhesion Failure");
  
  // Edit forms state
  const [editNotes, setEditNotes] = useState("");
  const [statusHistoryNote, setStatusHistoryNote] = useState("");

  const { rates } = usePricingRates();
  const [actualFilament, setActualFilament] = useState(order.actual_filament_used || order.filament_grams || 0);
  const [actualPrintHours, setActualPrintHours] = useState(order.print_time_hours || order.print_hours || 0);
  const [baseCostInput, setBaseCostInput] = useState(order.base_production_cost || 0);
  const [deliveryInput, setDeliveryInput] = useState(order.delivery_charge || 0);

  const [overrideSuggested, setOverrideSuggested] = useState(false);
  const [suggestedPriceInput, setSuggestedPriceInput] = useState(order.suggested_price || order.estimated_price || 0);
  const [finalPriceInput, setFinalPriceInput] = useState(order.final_price || order.final_sold_price || 0);
  const [finalPriceEdited, setFinalPriceEdited] = useState(false);

  const autoSuggestedPrice = Math.ceil(baseCostInput * (1 + rates.profit_margin_pct / 100));
  const suggestedPrice = overrideSuggested ? suggestedPriceInput : autoSuggestedPrice;
  const finalPrice = finalPriceEdited ? finalPriceInput : suggestedPrice;

  useEffect(() => {
    setSuggestedPriceInput(order.suggested_price || order.estimated_price || 0);
    setFinalPriceInput(order.final_price || order.final_sold_price || 0);
    setBaseCostInput(order.base_production_cost || 0);
    setActualFilament(order.actual_filament_used || order.filament_grams || 0);
    setActualPrintHours(order.print_time_hours || order.print_hours || 0);
    setDeliveryInput(order.delivery_charge || 0);
  }, [order.id, order.suggested_price, order.estimated_price, order.final_price, order.final_sold_price, order.base_production_cost, order.actual_filament_used, order.filament_grams, order.print_time_hours, order.print_hours, order.delivery_charge]);

  const handleAutoCalc = () => {
    const pricing = calculatePrice(
      {
        filament_grams: actualFilament,
        print_hours: actualPrintHours,
      },
      rates
    );
    setBaseCostInput(pricing.manufacturing_cost);
  };

  const handleStatusChange = async (nextStatus: OrderStatus, customNote?: string) => {
    if (!isValidTransition(order.status, nextStatus)) {
      alert(`Invalid workflow transition from ${order.status} to ${nextStatus}.`);
      return;
    }
    await updateOrder(order.id, { status: nextStatus }, customNote || `Moved to ${nextStatus}`);
  };

  const handleLogFailure = async (e: React.FormEvent) => {
    e.preventDefault();
    const grams = parseFloat(failWaste);
    if (isNaN(grams) || grams <= 0) {
      alert("Please enter a valid filament waste amount in grams.");
      return;
    }

    await addFailure(order.id, grams, failReason);
    setFailWaste("");
  };

  const handleSaveGeneralDetails = async (e: React.FormEvent) => {
    e.preventDefault();

    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);

    const name = formData.get("customer_name") as string;
    const phone = formData.get("customer_phone") as string;
    const address = formData.get("customer_address") as string;
    const pName = formData.get("product_name") as string;
    const pDesc = formData.get("product_description") as string;
    const delivery = parseFloat(formData.get("delivery_charge") as string) || 0;
    const priority = formData.get("priority") as any;
    const printer = formData.get("printer_assigned") as string;

    const actualFilament = parseFloat(formData.get("actual_filament_used") as string) || 0;
    const actualPrintHours = parseFloat(formData.get("print_time_hours") as string) || 0;
    const baseProductionCost = parseFloat(formData.get("base_production_cost") as string) || 0;

    const failureCost = Number(order.failure_cost);
    const actualProductionCost = baseProductionCost + failureCost + delivery;
    const actualProfit = finalPrice - actualProductionCost;
    const estimatedProfit = suggestedPrice - baseProductionCost;

    const updates: Partial<Order> = {
      customer_name: name,
      customer_phone: phone,
      customer_address: address,
      product_name: pName,
      product_description: pDesc,
      suggested_price: suggestedPrice,
      final_price: finalPrice,
      estimated_price: suggestedPrice,
      final_sold_price: finalPrice,
      delivery_charge: delivery,
      actual_filament_used: actualFilament,
      print_time_hours: actualPrintHours,
      base_production_cost: baseProductionCost,
      actual_production_cost: actualProductionCost,
      actual_profit: actualProfit,
      estimated_profit: estimatedProfit,
      priority,
      printer_assigned: printer === "Unassigned" ? undefined : printer,
    };

    await updateOrder(order.id, updates, editNotes.trim() || "General order details updated.");
    setEditNotes("");
    setFinalPriceEdited(false);
    setOverrideSuggested(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-zinc-900 border border-border/40 rounded-lg shadow-2xl overflow-hidden flex flex-col my-8">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/40 px-6 py-4 bg-zinc-950/40">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-foreground">
              ORDER TELEMETRY DETAILED VIEW:
            </span>
            <span className="font-mono text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">
              #{order.id}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground rounded hover:bg-muted/10"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border/40 overflow-y-auto max-h-[75vh]">
          
          {/* LEFT COLUMN: EDIT DETAILS FORM */}
          <div className="p-6 space-y-6">
            <h3 className="text-xs font-mono uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Wrench className="size-4" /> Edit Parameters & Configuration
            </h3>

            <form onSubmit={handleSaveGeneralDetails} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Customer Name</label>
                  <input
                    className="pd-input"
                    name="customer_name"
                    defaultValue={order.customer_name}
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Customer Phone</label>
                  <input
                    className="pd-input font-mono"
                    name="customer_phone"
                    defaultValue={order.customer_phone || ""}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Customer Address</label>
                <input
                  className="pd-input"
                  name="customer_address"
                  defaultValue={order.customer_address || ""}
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Product Name</label>
                <input
                  className="pd-input"
                  name="product_name"
                  defaultValue={order.product_name}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Priority</label>
                  <select
                    className="pd-input font-mono uppercase text-xs"
                    name="priority"
                    defaultValue={order.priority}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Assigned 3D Printer</label>
                  <select
                    className="pd-input font-mono text-xs"
                    name="printer_assigned"
                    defaultValue={order.printer_assigned || "Unassigned"}
                  >
                    <option value="Unassigned">Unassigned</option>
                    {PRINTERS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Suggested Price Field */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-mono text-muted-foreground mb-0">
                      Suggested Price (INR)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setOverrideSuggested(!overrideSuggested);
                        if (!overrideSuggested) {
                          setSuggestedPriceInput(autoSuggestedPrice);
                        }
                      }}
                      className="text-[9px] font-mono text-primary flex items-center gap-1 hover:underline select-none"
                    >
                      {overrideSuggested ? "🔓 Override" : "🔒 Auto"}
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    className="pd-input font-mono"
                    name="suggested_price"
                    value={overrideSuggested ? suggestedPriceInput : autoSuggestedPrice}
                    onChange={(e) => setSuggestedPriceInput(parseFloat(e.target.value) || 0)}
                    readOnly={!overrideSuggested}
                  />
                </div>

                {/* Final Selling Price Field */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-mono text-muted-foreground mb-0">
                      Final Selling Price (INR)
                    </label>
                    {finalPriceEdited && (
                      <button
                        type="button"
                        onClick={() => {
                          setFinalPriceEdited(false);
                          setFinalPriceInput(suggestedPrice);
                        }}
                        className="text-[9px] font-mono text-primary hover:underline select-none"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min="0"
                    className="pd-input font-mono"
                    name="final_price"
                    value={finalPriceEdited ? finalPriceInput : suggestedPrice}
                    onChange={(e) => {
                      setFinalPriceEdited(true);
                      setFinalPriceInput(parseFloat(e.target.value) || 0);
                    }}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Delivery Cost Field */}
                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Delivery Cost (INR)</label>
                  <input
                    type="number"
                    min="0"
                    className="pd-input font-mono"
                    name="delivery_charge"
                    value={deliveryInput}
                    onChange={(e) => setDeliveryInput(parseFloat(e.target.value) || 0)}
                  />
                </div>
                
                <div className="flex items-end text-[9px] text-muted-foreground font-mono pb-2.5">
                  <span>ℹ️ Suggested price updates live as manufacturing params edit.</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Actual Filament (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    className="pd-input font-mono"
                    name="actual_filament_used"
                    value={actualFilament}
                    onChange={(e) => setActualFilament(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Actual Print Hours (h)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    className="pd-input font-mono"
                    name="print_time_hours"
                    value={actualPrintHours}
                    onChange={(e) => setActualPrintHours(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block flex items-center justify-between">
                    <span>Base Prod. Cost (INR)</span>
                    <button
                      type="button"
                      onClick={handleAutoCalc}
                      className="text-[9px] hover:underline text-primary"
                    >
                      Auto-Calc
                    </button>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    className="pd-input font-mono"
                    name="base_production_cost"
                    value={baseCostInput}
                    onChange={(e) => setBaseCostInput(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono text-muted-foreground mb-1 block">Product Specs Description</label>
                <textarea
                  className="pd-input min-h-16 resize-y"
                  name="product_description"
                  defaultValue={order.product_description || ""}
                />
              </div>

              {/* Pricing Telemetry Indicators */}
              {(() => {
                const failureCost = Number(order.failure_cost || 0);
                const totalCost = baseCostInput + failureCost + deliveryInput;
                const profitEst = suggestedPrice - baseCostInput;
                const profitAct = finalPrice - totalCost;
                const profitDiff = profitAct - profitEst;
                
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
                      <span>Pricing Telemetry Ledger</span>
                      <span className={`font-bold px-1.5 py-0.5 rounded border border-current bg-zinc-900 ${titleColor}`}>
                        {statusLabel}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="text-muted-foreground block mb-0.5">Base Mfg Cost:</span>
                        <span className="font-semibold text-foreground">{formatINR(baseCostInput)}</span>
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
                        <span className="text-muted-foreground block mb-0.5">Fail Waste Cost:</span>
                        <span className="font-semibold text-rose-400">{formatINR(failureCost)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block mb-0.5">Total Actual Cost:</span>
                        <span className="font-semibold text-foreground">{formatINR(totalCost)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block mb-0.5">Profit Difference:</span>
                        <span className={`font-semibold ${profitDiff >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                          {profitDiff >= 0 ? "+" : ""}{formatINR(profitDiff)}
                        </span>
                      </div>
                    </div>

                    {profitAct < 0 && (
                      <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded p-2 text-[10px] flex items-center gap-1.5">
                        <span>⚠️</span>
                        <strong>Warning:</strong> Selling at a loss!
                      </div>
                    )}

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

              {/* Timeline change notes */}
              <div>
                <label className="text-[10px] font-mono text-muted-foreground mb-1 block">
                  Edit Audit Notes (Logged to history)
                </label>
                <input
                  className="pd-input"
                  placeholder="Explain what is changing and why..."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                />
              </div>

              <button className="w-full pd-btn pd-btn-primary font-mono text-xs py-2 flex items-center justify-center gap-1.5">
                Save general details & log audit
              </button>
            </form>

            {/* LOG FAILURE FORM */}
            <div className="border-t border-border/30 pt-6 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                <AlertOctagon className="size-4" /> Report Print Failure & Waste
              </h3>

              <form onSubmit={handleLogFailure} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="md:col-span-1">
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">
                    Waste Grams
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    className="pd-input font-mono"
                    placeholder="0.0"
                    value={failWaste}
                    onChange={(e) => setFailWaste(e.target.value)}
                    required
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">
                    Failure Reason
                  </label>
                  <select
                    className="pd-input text-xs font-mono"
                    value={failReason}
                    onChange={(e) => setFailReason(e.target.value)}
                  >
                    <option value="Bed Adhesion Failure">Bed Adhesion</option>
                    <option value="Filament Clog">Nozzle Clog</option>
                    <option value="Under-extrusion">Under-extrusion</option>
                    <option value="Supports Collapsed">Supports Collapsed</option>
                    <option value="Dimensional Accuracy Failed">Inspection Failed</option>
                    <option value="Operator Canceled">Manual Cancel</option>
                  </select>
                </div>

                <button className="md:col-span-1 pd-btn bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-mono text-xs py-2 h-[34px] flex items-center justify-center gap-1">
                  Log fail & queue retry
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN: WORKFLOW TIMELINE & REPRINT LOG */}
          <div className="p-6 space-y-6 bg-zinc-950/20">
            
            {/* Workflow Status progression control */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-foreground mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-400" /> Progression Control
              </h3>
              
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {Object.keys(STATUS_DETAILS).map((k) => {
                    const status = k as OrderStatus;
                    const details = STATUS_DETAILS[status];
                    const isCurrent = order.status === status;
                    const isValid = isValidTransition(order.status, status);

                    return (
                      <button
                        key={status}
                        disabled={!isValid && !isCurrent}
                        onClick={() =>
                          handleStatusChange(
                            status,
                            statusHistoryNote.trim() || undefined
                          )
                        }
                        className={`px-2.5 py-1 rounded border text-[10px] font-mono font-semibold transition-all ${
                          isCurrent
                            ? `${details.color} border-current ring-1 ring-current scale-105`
                            : isValid
                            ? "bg-zinc-950 border-border/20 text-foreground hover:border-foreground"
                            : "bg-zinc-950/30 border-border/5 text-muted-foreground/30 cursor-not-allowed opacity-30"
                        }`}
                        title={details.desc}
                      >
                        {details.label}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="text-[10px] font-mono text-muted-foreground mb-1 block">
                    Status Transition Note (Optional)
                  </label>
                  <input
                    className="pd-input"
                    placeholder="Explain transition (e.g. 'Quality check passed')"
                    value={statusHistoryNote}
                    onChange={(e) => setStatusHistoryNote(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Timeline status history list */}
            <div className="border-t border-border/30 pt-6 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <History className="size-4 text-primary" /> Transition Audit Trail
              </h3>

              <div className="space-y-3 pl-2 border-l border-border/20 max-h-40 overflow-y-auto pr-2">
                {!(timelineHistory[order.id] || []).length ? (
                  <div className="text-xs text-muted-foreground font-mono italic">
                    No audit logs available for this order.
                  </div>
                ) : (
                  (timelineHistory[order.id] || []).map((history) => (
                    <div key={history.id} className="relative pl-4 space-y-1">
                      <span className="absolute -left-1 top-1.5 size-2 rounded-full bg-primary" />
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="font-bold text-foreground uppercase text-primary">
                          {STATUS_DETAILS[history.status]?.label || history.status}
                        </span>
                        <span className="text-muted-foreground">
                          {new Date(history.timestamp).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="text-xs text-foreground/80 font-mono">
                        {history.notes}
                      </div>
                      <div className="text-[9px] text-muted-foreground font-mono">
                        Operator: {history.operator_name}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Failure history reprints list */}
            <div className="border-t border-border/30 pt-6 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <AlertOctagon className="size-4 text-rose-400" /> Reprint Logs ({ (orderFailures[order.id] || []).length })
              </h3>

              <div className="space-y-2 max-h-36 overflow-y-auto pr-2">
                {!(orderFailures[order.id] || []).length ? (
                  <div className="text-xs text-muted-foreground font-mono italic">
                    No failures recorded. 100% production efficiency.
                  </div>
                ) : (
                  (orderFailures[order.id] || []).map((fail) => (
                    <div
                      key={fail.id}
                      className="bg-rose-500/5 border border-rose-500/10 rounded p-3 text-[11px] font-mono flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-rose-400">
                          Reprint #{fail.reprint_number} - {fail.failure_reason || "Unknown failure"}
                        </div>
                        <div className="text-[9px] text-muted-foreground mt-0.5">
                          {new Date(fail.created_at).toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-rose-400 font-bold">-{fail.waste_grams}g</span>
                        <div className="text-[9px] text-muted-foreground uppercase">waste</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-border/40 px-6 py-4 flex justify-end bg-zinc-950/40">
          <button
            type="button"
            onClick={onClose}
            className="pd-btn pd-btn-ghost font-mono text-xs px-4"
          >
            Close Control Panel
          </button>
        </div>
      </div>
    </div>
  );
}
