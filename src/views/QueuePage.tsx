"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderCard } from "@/components/orders/OrderCard";
import { OrderDetailsModal } from "@/components/orders/OrderDetailsModal";
import { useOrders } from "@/hooks/useOrders";
import type { OrderStatus, Order } from "@/lib/types";
import {
  Layers,
  Clock,
  Activity,
  CheckSquare,
  AlertTriangle,
} from "lucide-react";

interface ColumnConfig {
  title: string;
  icon: any;
  color: string;
  statuses: OrderStatus[];
  emptyText: string;
}

const LANES: ColumnConfig[] = [
  {
    title: "Quotes & Intake",
    icon: Layers,
    color: "text-blue-400 border-blue-500/20 bg-blue-500/5",
    statuses: ["QUOTE_CREATED", "CONFIRMED"],
    emptyText: "No pending intake requests.",
  },
  {
    title: "Print Queue",
    icon: Clock,
    color: "text-yellow-400 border-yellow-500/20 bg-yellow-500/5",
    statuses: ["PRINT_QUEUE"],
    emptyText: "No jobs queued for printing.",
  },
  {
    title: "In Production",
    icon: Activity,
    color: "text-orange-400 border-orange-500/20 bg-orange-500/5",
    statuses: ["PRINTING", "PRINT_DONE"],
    emptyText: "No active printing jobs.",
  },
  {
    title: "QC & Ready",
    icon: CheckSquare,
    color: "text-purple-400 border-purple-500/20 bg-purple-500/5",
    statuses: ["QUALITY_CHECK", "READY_FOR_DELIVERY"],
    emptyText: "No items ready for dispatch.",
  },
  {
    title: "Failures & Alerts",
    icon: AlertTriangle,
    color: "text-rose-400 border-rose-500/20 bg-rose-500/5",
    statuses: ["FAILED", "CANCELLED"],
    emptyText: "Clear queue. No active failure alerts.",
  },
];

export function QueuePage() {
  const {
    orders,
    timelineHistory,
    orderFailures,
    loading,
    updateStatus,
    updateOrder,
    addFailure,
    flashIds,
  } = useOrders();

  // Selected Order for Details/Edit Modal
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  if (loading) {
    return (
      <AppShell>
        <PageHeader
          title="Manufacturing Queue"
          subtitle="Real-time Kanban pipeline for 3D print operations."
        />
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          <span className="text-sm font-mono text-muted-foreground">LOADING QUEUE LANES...</span>
        </div>
      </AppShell>
    );
  }

  // Group orders by lane
  const getOrdersForLane = (lane: ColumnConfig) => {
    return orders.filter((o) => lane.statuses.includes(o.status));
  };

  // Find selected order reactively
  const selectedOrder = selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null;

  return (
    <AppShell>
      <PageHeader
        title="Manufacturing Queue"
        subtitle="Real-time Kanban pipeline for 3D print operations."
      />

      {/* Horizontal scrollable kanban container */}
      <div className="overflow-x-auto pb-6">
        <div className="flex gap-4 min-w-[1200px] items-stretch h-[calc(100vh-220px)]">
          {LANES.map((lane) => {
            const laneOrders = getOrdersForLane(lane);
            const Icon = lane.icon;

            return (
              <div
                key={lane.title}
                className="flex-1 min-w-[240px] max-w-[320px] rounded-lg border border-border/30 bg-zinc-950/20 flex flex-col overflow-hidden"
              >
                {/* Column Header */}
                <div className={`p-3 border-b border-border/30 flex items-center justify-between bg-zinc-950/50`}>
                  <div className="flex items-center gap-2">
                    <Icon className={`size-4 ${lane.color.split(" ")[0]}`} />
                    <span className="font-mono text-xs font-bold text-foreground">
                      {lane.title.toUpperCase()}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] bg-zinc-900 text-muted-foreground border border-border/20 px-1.5 py-0.5 rounded-full font-bold">
                    {laneOrders.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 p-3 overflow-y-auto space-y-3 scrollbar-thin bg-zinc-950/10">
                  {laneOrders.length === 0 ? (
                    <div className="h-40 border border-dashed border-border/10 rounded flex flex-col items-center justify-center text-center p-4">
                      <span className="text-[10px] font-mono text-muted-foreground/50 uppercase">
                        {lane.emptyText}
                      </span>
                    </div>
                  ) : (
                    laneOrders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        flash={flashIds.has(order.id)}
                        onUpdateStatus={updateStatus}
                        onOpenDetails={(o) => setSelectedOrderId(o.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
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
