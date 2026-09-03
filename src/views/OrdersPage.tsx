"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { AddOrderForm } from "@/components/orders/AddOrderForm";
import { OrderDetailsModal } from "@/components/orders/OrderDetailsModal";
import { useOrders } from "@/hooks/useOrders";
import { formatINR } from "@/lib/pricing";
import { STATUS_DETAILS, getNextPossibleStatuses, isValidTransition } from "@/lib/workflow";
import {
  Search,
  ChevronDown,
  Trash2,
  Eye,
  ShieldAlert,
  ArrowUpDown,
} from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";

const PRINTERS = [
  "Bambu Lab X1C",
  "Prusa MK4",
  "Creality K1 Max",
  "Formlabs Form 3+",
];

const PRIORITIES = ["low", "medium", "high", "critical"];

export function OrdersPage() {
  const {
    orders,
    timelineHistory,
    orderFailures,
    loading,
    updateOrder,
    remove,
    addFailure,
    schemaFallbackMode,
  } = useOrders();

  // Search & Filtering States
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [printerFilter, setPrinterFilter] = useState<string>("ALL");
  
  // Sorting States
  const [sortBy, setSortBy] = useState<"created_at" | "final_sold_price">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Selected Order for Details/Edit Modal
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Filters calculation
  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    const matchesPriority = priorityFilter === "ALL" || o.priority === priorityFilter;
    const matchesPrinter =
      printerFilter === "ALL" ||
      (printerFilter === "UNASSIGNED" ? !o.printer_assigned : o.printer_assigned === printerFilter);

    return matchesSearch && matchesStatus && matchesPriority && matchesPrinter;
  });

  // Sort calculations
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    let factor = sortOrder === "asc" ? 1 : -1;
    if (sortBy === "created_at") {
      return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * factor;
    } else {
      return (Number(a.final_sold_price) - Number(b.final_sold_price)) * factor;
    }
  });

  const toggleSort = (field: "created_at" | "final_sold_price") => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    if (!isValidTransition(order.status, nextStatus)) {
      alert(`Invalid workflow transition from ${order.status} to ${nextStatus}.`);
      return;
    }
    await updateOrder(order.id, { status: nextStatus }, `Moved to ${nextStatus}`);
  };

  // Find selected order reactively from state
  const selectedOrder = selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null;

  return (
    <AppShell>
      <PageHeader
        title="Manufacturing Queue & Orders"
        subtitle="Manage active production queue, track profitability and logs."
      />

      <div className="space-y-6">
        {/* ADD ORDER COLLAPSIBLE FORM */}
        <AddOrderForm />

        {/* SEARCH, FILTER & SORT BAR */}
        <div className="pd-card p-4 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                className="pd-input pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by customer name, product, or order ID..."
              />
            </div>

            {/* Filter buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-zinc-950 border border-border/20 rounded-md px-2 py-1">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">Status:</span>
                <select
                  className="bg-transparent font-mono text-xs text-foreground focus:outline-none border-none cursor-pointer pr-1"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  {Object.keys(STATUS_DETAILS).map((k) => (
                    <option key={k} value={k}>
                      {STATUS_DETAILS[k as OrderStatus]?.label || k}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority Filter */}
              <div className="flex items-center gap-1.5 bg-zinc-950 border border-border/20 rounded-md px-2 py-1">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">Priority:</span>
                <select
                  className="bg-transparent font-mono text-xs text-foreground focus:outline-none border-none cursor-pointer pr-1"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                >
                  <option value="ALL">All Priorities</option>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              {/* Printer Filter */}
              <div className="flex items-center gap-1.5 bg-zinc-950 border border-border/20 rounded-md px-2 py-1">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">Printer:</span>
                <select
                  className="bg-transparent font-mono text-xs text-foreground focus:outline-none border-none cursor-pointer pr-1"
                  value={printerFilter}
                  onChange={(e) => setPrinterFilter(e.target.value)}
                >
                  <option value="ALL">All Printers</option>
                  <option value="UNASSIGNED">Unassigned</option>
                  {PRINTERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Fallback Warning banner */}
          {schemaFallbackMode && (
            <div className="bg-yellow-500/10 text-yellow-500 text-xs rounded border border-yellow-500/20 px-3 py-2 flex items-center gap-2">
              <ShieldAlert className="size-4 shrink-0" />
              <span>
                <strong>ERP Local Sync Notice:</strong> Database migrations have not been applied. All fields are being serialized inside the standard <code>notes</code> column to preserve functionality. Run the migration SQL in your Supabase editor to unlock relational schemas.
              </span>
            </div>
          )}
        </div>

        {/* ORDERS LIST TABLE */}
        <div className="pd-card overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 gap-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              <span className="text-[11px] font-mono text-muted-foreground">FETCHING DATABASE ROWS...</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-muted/15 border-b border-border/40 text-muted-foreground uppercase text-[10px]">
                  <tr>
                    <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => toggleSort("created_at")}>
                      <div className="flex items-center gap-1">
                        Order ID & Date <ArrowUpDown className="size-3" />
                      </div>
                    </th>
                    <th className="p-4">Customer Details</th>
                    <th className="p-4">Product Specs</th>
                    <th className="p-4">3D Printer</th>
                    <th className="p-4">Priority</th>
                    <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => toggleSort("final_sold_price")}>
                      <div className="flex items-center gap-1">
                        Financials <ArrowUpDown className="size-3" />
                      </div>
                    </th>
                    <th className="p-4">Status & Next</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/10">
                  {sortedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-muted-foreground">
                        No orders match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    sortedOrders.map((order) => {
                      const statusDetails = STATUS_DETAILS[order.status] || {
                        label: order.status,
                        color: "bg-zinc-800 text-muted-foreground",
                      };

                      const nextStates = getNextPossibleStatuses(order.status);

                      return (
                        <tr
                          key={order.id}
                          className="hover:bg-muted/5 transition-colors group"
                        >
                          {/* ID & Date */}
                          <td className="p-4">
                            <span className="font-bold text-foreground">
                              #{order.id.slice(0, 8)}
                            </span>
                            <div className="text-[10px] text-muted-foreground mt-1">
                              {new Date(order.created_at).toLocaleDateString("en-IN")}
                            </div>
                          </td>

                          {/* Customer */}
                          <td className="p-4">
                            <div className="font-semibold text-foreground">
                              {order.customer_name}
                            </div>
                            {order.customer_phone && (
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                📞 {order.customer_phone}
                              </div>
                            )}
                          </td>

                          {/* Product */}
                          <td className="p-4 max-w-[200px]">
                            <div className="font-semibold text-foreground truncate">
                              {order.product_name}
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                              {order.product_description || "No specs added."}
                            </div>
                          </td>

                          {/* Printer - Quick Edit Inline */}
                          <td className="p-4">
                            <select
                              className="bg-transparent focus:bg-zinc-950 font-mono text-xs text-foreground focus:outline-none border-none cursor-pointer p-0 select-none"
                              value={order.printer_assigned || "Unassigned"}
                              onChange={(e) =>
                                updateOrder(order.id, {
                                  printer_assigned: e.target.value === "Unassigned" ? undefined : e.target.value,
                                })
                              }
                            >
                              <option value="Unassigned">Unassigned</option>
                              {PRINTERS.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Priority - Quick Edit Inline */}
                          <td className="p-4">
                            <select
                              className={`bg-transparent focus:bg-zinc-950 font-mono text-[10px] font-semibold uppercase border-none focus:outline-none cursor-pointer p-0 ${
                                order.priority === "critical"
                                  ? "text-red-400 font-bold"
                                  : order.priority === "high"
                                  ? "text-orange-400"
                                  : order.priority === "medium"
                                  ? "text-yellow-400"
                                  : "text-muted-foreground"
                              }`}
                              value={order.priority}
                              onChange={(e) => updateOrder(order.id, { priority: e.target.value as any })}
                            >
                              {PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                  {p.toUpperCase()}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Financials (Sold vs Profit) */}
                          <td className="p-4">
                            <div className="font-bold text-foreground">
                              {formatINR(order.final_price ?? order.final_sold_price ?? 0)}
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-0.5 flex flex-col gap-0.5">
                              <div>
                                Suggested: {formatINR(order.suggested_price ?? order.estimated_price ?? 0)}
                              </div>
                              <div>
                                Profit:{" "}
                                <span className={order.actual_profit > 0 ? "text-primary" : "text-rose-400 font-semibold"}>
                                  {formatINR(order.actual_profit)}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Status & Next Sequence */}
                          <td className="p-4">
                            <div className="flex flex-col gap-1 items-start">
                              <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusDetails.color}`}>
                                {statusDetails.label}
                              </span>

                              {nextStates.length > 0 && (
                                <div className="flex items-center gap-1 mt-1">
                                  <span className="text-[9px] text-muted-foreground">Next:</span>
                                  {nextStates.slice(0, 2).map((s) => (
                                    <button
                                      key={s}
                                      onClick={() => handleStatusChange(order, s)}
                                      className="text-[9px] hover:underline text-primary"
                                    >
                                      {STATUS_DETAILS[s]?.label.split(" ")[0]}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setSelectedOrderId(order.id)}
                                className="p-1 rounded hover:bg-muted/10 text-muted-foreground hover:text-foreground"
                                title="View details & Timeline"
                              >
                                <Eye className="size-4" />
                              </button>
                              <button
                                onClick={() => remove(order.id)}
                                className="p-1 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-400"
                                title="Delete Order"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* REUSABLE DETAILS / EDIT MODAL */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          updateOrder={updateOrder}
          addFailure={addFailure}
          timelineHistory={timelineHistory}
          orderFailures={orderFailures}
        />
      )}
    </AppShell>
  );
}
