"use client";

import { useOrders } from "@/hooks/useOrders";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  TrendingUp,
  DollarSign,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  Package,
  Activity,
  Flame,
} from "lucide-react";
import { formatINR } from "@/lib/pricing";
import { STATUS_DETAILS } from "@/lib/workflow";
import type { Order, OrderStatus } from "@/lib/types";

export function DashboardPage() {
  const { orders, orderFailures, loading } = useOrders();

  // 1. Queue counts
  const activeOrders = orders.filter(
    (o) =>
      o.status !== "DELIVERED" &&
      o.status !== "CANCELLED" &&
      o.status !== "FAILED"
  );
  const printingOrders = orders.filter((o) => o.status === "PRINTING");
  const failedOrders = orders.filter((o) => o.status === "FAILED");
  const completedOrders = orders.filter((o) => o.status === "DELIVERED");

  // 2. Financial Metrics (Estimated vs Actual)
  let estRevenue = 0;
  let actRevenue = 0;
  let estCost = 0;
  let actCost = 0;
  let estProfit = 0;
  let actProfit = 0;

  orders.forEach((o) => {
    // We aggregate all orders for estimates
    estRevenue += Number(o.estimated_price || o.final_price || 0);
    estCost += Number(o.base_production_cost || 0);
    estProfit += Number(o.estimated_profit || 0);

    // Actual metrics are locked/accumulated for confirmed/completed orders
    if (o.status !== "QUOTE_CREATED" && o.status !== "CANCELLED") {
      actRevenue += Number(o.final_sold_price || o.final_price || 0);
      actCost += Number(o.actual_production_cost || 0);
      actProfit += Number(o.actual_profit || 0);
    }
  });

  // Profit margins
  const estMargin = estRevenue > 0 ? (estProfit / estRevenue) * 100 : 0;
  const actMargin = actRevenue > 0 ? (actProfit / actRevenue) * 100 : 0;

  // 3. Filament Metrics (Success vs Waste)
  let totalEstFilament = 0;
  let totalActFilament = 0;
  let totalWastedFilament = 0;

  orders.forEach((o) => {
    totalEstFilament += Number(o.estimated_filament_grams || o.filament_grams || 0);
    if (o.status !== "QUOTE_CREATED" && o.status !== "CANCELLED") {
      totalActFilament += Number(o.actual_filament_used || o.filament_grams || 0);
      totalWastedFilament += Number(o.failure_waste_grams || 0);
    }
  });

  const successfulFilament = Math.max(0, totalActFilament - totalWastedFilament);
  const wasteRate = totalActFilament > 0 ? (totalWastedFilament / totalActFilament) * 100 : 0;

  // 4. Printer status mapping
  const knownPrinters = [
    { name: "Bambu Lab X1C", type: "FDM" },
    { name: "Prusa MK4", type: "FDM" },
    { name: "Creality K1 Max", type: "FDM" },
    { name: "Formlabs Form 3+", type: "SLA" },
  ];

  const printerStatus = knownPrinters.map((printer) => {
    const activeJob = printingOrders.find(
      (o) => o.printer_assigned === printer.name
    );
    return {
      ...printer,
      status: activeJob ? "PRINTING" : "IDLE",
      job: activeJob || null,
    };
  });

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          <span className="text-sm font-mono text-muted-foreground">LOADING ERP METRICS...</span>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Production Control Panel"
        subtitle="Live telemetry, queue statistics, and profitability tracking."
      />

      <div className="space-y-6">
        {/* STATS OVERVIEW CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Active Queue */}
          <div className="pd-card p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <Layers className="size-20 text-primary" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Active Queue
              </span>
              <Activity className="size-4 text-primary" />
            </div>
            <div className="mt-4">
              <span className="font-mono text-3xl font-bold text-foreground">
                {activeOrders.length}
              </span>
              <div className="mt-1 text-xs text-muted-foreground">
                {printingOrders.length} in production • {failedOrders.length} failed prints
              </div>
            </div>
          </div>

          {/* Currently Printing */}
          <div className="pd-card p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <Printer className="size-20 text-orange-500" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Active Printers
              </span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
              </span>
            </div>
            <div className="mt-4">
              <span className="font-mono text-3xl font-bold text-orange-400">
                {printingOrders.length}
              </span>
              <div className="mt-1 text-xs text-muted-foreground">
                Running jobs across {printerStatus.filter(p => p.status === "PRINTING").length} machines
              </div>
            </div>
          </div>

          {/* Print Failures */}
          <div className="pd-card p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <Flame className="size-20 text-rose-500" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Wasted Filament
              </span>
              <AlertTriangle className="size-4 text-rose-400" />
            </div>
            <div className="mt-4">
              <span className="font-mono text-3xl font-bold text-rose-400">
                {totalWastedFilament.toFixed(0)}g
              </span>
              <div className="mt-1 text-xs text-muted-foreground">
                Failure waste rate: {wasteRate.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Completed Orders */}
          <div className="pd-card p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <Package className="size-20 text-emerald-500" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Delivered Jobs
              </span>
              <CheckCircle2 className="size-4 text-emerald-400" />
            </div>
            <div className="mt-4">
              <span className="font-mono text-3xl font-bold text-emerald-400">
                {completedOrders.length}
              </span>
              <div className="mt-1 text-xs text-muted-foreground">
                Successfully shipped items
              </div>
            </div>
          </div>
        </div>

        {/* ANALYTICS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Financial Telemetry (Estimated vs Actual) */}
          <div className="pd-card p-6 lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between border-b border-border/40 pb-4">
              <h3 className="text-sm font-mono uppercase tracking-wider text-foreground flex items-center gap-2">
                <DollarSign className="size-4 text-primary" /> Financial Metrics (Est. vs Actual)
              </h3>
              <span className="text-xs font-mono text-muted-foreground">
                Active & Shipped orders included
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Revenue Card */}
              <div className="p-4 rounded-lg bg-zinc-950/40 border border-border/20 space-y-3">
                <span className="text-[11px] font-mono uppercase text-muted-foreground">Revenue</span>
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted-foreground">Estimated:</span>
                    <span className="font-mono text-sm">{formatINR(estRevenue)}</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-border/10 pt-1">
                    <span className="text-xs text-foreground font-semibold">Actual Sold:</span>
                    <span className="font-mono text-lg font-bold text-emerald-400">{formatINR(actRevenue)}</span>
                  </div>
                </div>
              </div>

              {/* Manufacturing Costs Card */}
              <div className="p-4 rounded-lg bg-zinc-950/40 border border-border/20 space-y-3">
                <span className="text-[11px] font-mono uppercase text-muted-foreground">Production Cost</span>
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted-foreground">Base Est:</span>
                    <span className="font-mono text-sm">{formatINR(estCost)}</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-border/10 pt-1">
                    <span className="text-xs text-foreground font-semibold">Actual Total:</span>
                    <span className="font-mono text-lg font-bold text-rose-400">{formatINR(actCost)}</span>
                  </div>
                </div>
              </div>

              {/* Net Profit Card */}
              <div className="p-4 rounded-lg bg-zinc-950/40 border border-border/20 space-y-3">
                <span className="text-[11px] font-mono uppercase text-muted-foreground">Net Profit</span>
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted-foreground">Est Profit:</span>
                    <span className="font-mono text-sm">{formatINR(estProfit)} <span className="text-[10px] text-muted-foreground">({estMargin.toFixed(0)}%)</span></span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-border/10 pt-1">
                    <span className="text-xs text-foreground font-semibold">Actual Net:</span>
                    <span className="font-mono text-lg font-bold text-primary">{formatINR(actProfit)} <span className="text-xs text-primary font-normal">({actMargin.toFixed(0)}%)</span></span>
                  </div>
                </div>
              </div>
            </div>

            {/* Micro comparison bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-muted-foreground">Profitability Efficiency (Margin Comparison)</span>
                <span className="text-primary font-bold">{actMargin > estMargin ? "+" : ""}{(actMargin - estMargin).toFixed(1)}% diff</span>
              </div>
              <div className="h-2 rounded bg-zinc-950 border border-border/20 overflow-hidden flex">
                <div
                  className="bg-muted-foreground/30 h-full"
                  style={{ width: `${estMargin}%` }}
                  title={`Est Margin: ${estMargin.toFixed(1)}%`}
                />
                <div
                  className="bg-primary h-full transition-all"
                  style={{ width: `${actMargin}%` }}
                  title={`Actual Margin: ${actMargin.toFixed(1)}%`}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                <span>0%</span>
                <span>Est Margin: {estMargin.toFixed(1)}%</span>
                <span>Actual Margin: {actMargin.toFixed(1)}%</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* Filament Efficiency Gauge */}
          <div className="pd-card p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border/40 pb-4">
              <h3 className="text-sm font-mono uppercase tracking-wider text-foreground flex items-center gap-2">
                <Flame className="size-4 text-orange-500" /> Filament Utilization
              </h3>
            </div>

            <div className="flex flex-col items-center justify-center py-4 space-y-4">
              {/* Semi circle / bar chart representation */}
              <div className="relative size-32 flex items-center justify-center">
                {/* SVG circular track */}
                <svg className="size-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    className="stroke-zinc-900 fill-none"
                    strokeWidth="12"
                  />
                  {totalActFilament > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r="54"
                      className="stroke-primary fill-none transition-all"
                      strokeWidth="12"
                      strokeDasharray={339.3}
                      strokeDashoffset={339.3 - (339.3 * (100 - wasteRate)) / 100}
                    />
                  )}
                </svg>
                <div className="absolute text-center">
                  <span className="font-mono text-2xl font-bold">
                    {(100 - wasteRate).toFixed(0)}%
                  </span>
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Success Rate
                  </div>
                </div>
              </div>

              {/* Filament legend details */}
              <div className="w-full space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-full bg-primary" /> Success Filament:
                  </span>
                  <span>{successfulFilament.toFixed(0)}g</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-full bg-rose-500" /> Failed/Wasted:
                  </span>
                  <span className="text-rose-400">{totalWastedFilament.toFixed(0)}g</span>
                </div>
                <div className="flex items-center justify-between border-t border-border/10 pt-2 text-foreground font-semibold">
                  <span>Total Extruded:</span>
                  <span>{totalActFilament.toFixed(0)}g</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PRINTER UTILIZATION BOARD */}
        <div className="space-y-4">
          <h3 className="text-sm font-mono uppercase tracking-wider text-foreground flex items-center gap-2">
            <Printer className="size-4 text-primary" /> Machine Telemetry
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {printerStatus.map((printer) => {
              const isPrinting = printer.status === "PRINTING";
              return (
                <div
                  key={printer.name}
                  className={`pd-card p-5 relative overflow-hidden transition-all ${
                    isPrinting
                      ? "border-orange-500/40 bg-orange-950/5"
                      : "border-border/40 hover:border-border/80"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-mono text-sm font-bold text-foreground">
                        {printer.name}
                      </h4>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {printer.type} Machine
                      </span>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase border ${
                        isPrinting
                          ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                          : "bg-zinc-900 text-muted-foreground border-border/20"
                      }`}
                    >
                      {printer.status}
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    {isPrinting && printer.job ? (
                      <div className="space-y-2">
                        <div className="text-[11px] font-mono space-y-1">
                          <div className="text-muted-foreground uppercase text-[9px]">
                            Current Job
                          </div>
                          <div className="text-foreground truncate font-semibold">
                            {printer.job.product_name}
                          </div>
                          <div className="text-muted-foreground text-[10px]">
                            Customer: {printer.job.customer_name}
                          </div>
                        </div>

                        {/* Print progress visual */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] font-mono text-muted-foreground">
                            <span>Time: {printer.job.print_time_hours}h</span>
                            <span>Filament: {printer.job.actual_filament_used}g</span>
                          </div>
                          <div className="h-1.5 rounded bg-zinc-950 overflow-hidden">
                            <div className="h-full bg-orange-500 animate-pulse w-3/4" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-[76px] flex items-center justify-center border border-dashed border-border/20 rounded bg-zinc-950/20">
                        <span className="text-[10px] font-mono text-muted-foreground">
                          STANDBY / READY
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ACTIVE PRODUCTION QUEUE */}
        <div className="space-y-4">
          <h3 className="text-sm font-mono uppercase tracking-wider text-foreground flex items-center gap-2">
            <Clock className="size-4 text-primary" /> Active Production Queue
          </h3>

          <div className="pd-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-muted/10 border-b border-border/40 text-muted-foreground uppercase text-[10px]">
                  <tr>
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Product Name</th>
                    <th className="p-4">Priority</th>
                    <th className="p-4">Printer</th>
                    <th className="p-4">Est. Print Time</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {activeOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-muted-foreground">
                        No active print orders in queue.
                      </td>
                    </tr>
                  ) : (
                    activeOrders.map((order) => {
                      const statusDetails = STATUS_DETAILS[order.status] || {
                        label: order.status,
                        color: "bg-zinc-800 text-muted-foreground",
                      };
                      return (
                        <tr
                          key={order.id}
                          className="hover:bg-muted/5 transition-colors"
                        >
                          <td className="p-4 font-bold text-foreground">
                            #{order.id.slice(0, 8)}
                          </td>
                          <td className="p-4">{order.customer_name}</td>
                          <td className="p-4 font-semibold text-foreground">
                            {order.product_name}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                order.priority === "critical"
                                  ? "bg-red-500/10 text-red-400 border-red-500/20"
                                  : order.priority === "high"
                                  ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                                  : order.priority === "medium"
                                  ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                                  : "bg-zinc-900 text-muted-foreground border-border/20"
                              }`}
                            >
                              {order.priority.toUpperCase()}
                            </span>
                          </td>
                          <td className="p-4">
                            {order.printer_assigned || (
                              <span className="text-muted-foreground text-[10px]">UNASSIGNED</span>
                            )}
                          </td>
                          <td className="p-4">{order.print_time_hours} hrs</td>
                          <td className="p-4">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusDetails.color}`}
                            >
                              {statusDetails.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
