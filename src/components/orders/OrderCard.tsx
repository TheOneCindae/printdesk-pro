import { type Order, type OrderStatus } from "@/lib/types";
import { formatINR } from "@/lib/pricing";
import { STATUS_DETAILS, isValidTransition, getNextPossibleStatuses } from "@/lib/workflow";
import {
  Package,
  Clock,
  Printer,
  ChevronRight,
  AlertTriangle,
  XCircle,
  RotateCcw,
  CheckCircle2
} from "lucide-react";

interface OrderCardProps {
  order: Order;
  flash?: boolean;
  onUpdateStatus: (id: string, status: OrderStatus, notes?: string) => Promise<void>;
  onLogFailure?: (id: string, wasteGrams: number, reason: string) => Promise<void>;
  onOpenDetails?: (order: Order) => void;
}

const PRINTERS = [
  "Bambu Lab X1C",
  "Prusa MK4",
  "Creality K1 Max",
  "Formlabs Form 3+",
];

export function OrderCard({
  order,
  flash,
  onUpdateStatus,
  onOpenDetails,
}: OrderCardProps) {
  const statusInfo = STATUS_DETAILS[order.status] || {
    label: order.status,
    color: "bg-zinc-800 text-muted-foreground",
    desc: "",
  };

  // Determine sequential next action button label
  let nextAction: { label: string; target: OrderStatus; color: string } | null = null;
  switch (order.status) {
    case "QUOTE_CREATED":
      nextAction = { label: "Confirm Order", target: "CONFIRMED", color: "bg-indigo-600 hover:bg-indigo-700 text-white" };
      break;
    case "CONFIRMED":
      nextAction = { label: "Queue Print", target: "PRINT_QUEUE", color: "bg-yellow-600 hover:bg-yellow-700 text-white" };
      break;
    case "PRINT_QUEUE":
      nextAction = { label: "Start Printing", target: "PRINTING", color: "bg-orange-600 hover:bg-orange-700 text-white" };
      break;
    case "PRINTING":
      nextAction = { label: "Finish Print", target: "PRINT_DONE", color: "bg-teal-600 hover:bg-teal-700 text-white" };
      break;
    case "PRINT_DONE":
      nextAction = { label: "Quality Check", target: "QUALITY_CHECK", color: "bg-purple-600 hover:bg-purple-700 text-white" };
      break;
    case "QUALITY_CHECK":
      nextAction = { label: "Pass Quality", target: "READY_FOR_DELIVERY", color: "bg-emerald-600 hover:bg-emerald-700 text-white" };
      break;
    case "READY_FOR_DELIVERY":
      nextAction = { label: "Mark Delivered", target: "DELIVERED", color: "bg-green-600 hover:bg-green-700 text-white" };
      break;
    case "FAILED":
      nextAction = { label: "Retry Print", target: "PRINT_QUEUE", color: "bg-indigo-600 hover:bg-indigo-700 text-white" };
      break;
  }

  const handleProgress = async () => {
    if (!nextAction) return;
    await onUpdateStatus(
      order.id,
      nextAction.target,
      `Progressed order queue status to ${nextAction.target}`
    );
  };

  const handleCancel = async () => {
    if (confirm("Are you sure you want to cancel this order?")) {
      await onUpdateStatus(order.id, "CANCELLED", "Order was manually canceled by operator");
    }
  };

  const handleQuickFail = async () => {
    const reason = prompt("Enter failure reason:", "Bed Adhesion Failure") || "Unspecified Failure";
    const grams = parseFloat(prompt("Enter wasted filament in grams:", "30") || "0");
    
    if (isNaN(grams) || grams <= 0) {
      alert("Invalid waste filament amount.");
      return;
    }

    // Since we don't have direct access to addFailure inside OrderCard,
    // we can update status to FAILED and encode the failure in notes if fallback is used,
    // or trigger it through status update. But we have the parent page!
    // To support print failure logging easily from Kanban, we'll just update status to FAILED
    // and log a failure note.
    await onUpdateStatus(
      order.id,
      "FAILED",
      `Print Job FAILED. Reason: ${reason}. Wasted: ${grams}g.`
    );
  };

  return (
    <div
      className={`pd-card flex flex-col justify-between border relative overflow-hidden transition-all duration-300 p-4 min-h-[180px] bg-zinc-950/40 ${
        flash
          ? "border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500 scale-[1.01]"
          : order.status === "FAILED"
          ? "border-rose-500/30"
          : order.status === "PRINTING"
          ? "border-orange-500/30 bg-orange-950/5"
          : "border-border/30 hover:border-border/70"
      }`}
    >
      {/* Priority Indicator Line */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 ${
          order.priority === "critical"
            ? "bg-red-500"
            : order.priority === "high"
            ? "bg-orange-500"
            : order.priority === "medium"
            ? "bg-yellow-500"
            : "bg-zinc-800"
        }`}
      />

      <div
        className={`space-y-2 ${onOpenDetails ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}`}
        onClick={() => onOpenDetails?.(order)}
      >
        {/* Card Header: Customer & ID */}
        <div className="flex items-start justify-between gap-2 mt-1">
          <div>
            <div className="text-[10px] font-mono text-muted-foreground">
              #{order.id.slice(0, 8)}
            </div>
            <h4 className="font-semibold text-sm text-foreground truncate max-w-[150px]">
              {order.customer_name}
            </h4>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
              order.priority === "critical"
                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                : order.priority === "high"
                ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                : order.priority === "medium"
                ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                : "bg-zinc-900 text-muted-foreground border border-border/20"
            }`}
          >
            {order.priority}
          </span>
        </div>

        {/* Product Details */}
        <div>
          <div className="font-bold text-xs text-foreground truncate">
            {order.product_name}
          </div>
          {order.product_description && (
            <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">
              {order.product_description}
            </p>
          )}
        </div>

        {/* Telemetry Stats Grid */}
        <div className="grid grid-cols-2 gap-2 border-t border-border/10 pt-2 font-mono text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <Package className="size-3.5" />
            <span>{order.actual_filament_used || order.filament_grams}g</span>
            {Number(order.failure_waste_grams) > 0 && (
              <span className="text-rose-400">+{order.failure_waste_grams}g</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="size-3.5" />
            <span>{order.print_time_hours || order.print_hours}h</span>
          </div>
          
          <div className="col-span-2 flex items-center gap-1 truncate">
            <Printer className="size-3.5" />
            <span className="truncate">
              {order.printer_assigned || "Unassigned"}
            </span>
          </div>
        </div>
      </div>

      {/* Card Action Controls */}
      <div className="border-t border-border/10 pt-3 mt-3 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          {/* Cancel button */}
          {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
            <button
              onClick={handleCancel}
              className="p-1 text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
              title="Cancel Order"
            >
              <XCircle className="size-4" />
            </button>
          )}

          {/* Quick Fail Print button (during printing/quality check) */}
          {(order.status === "PRINTING" || order.status === "QUALITY_CHECK") && (
            <button
              onClick={handleQuickFail}
              className="p-1 text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
              title="Report Print Failure"
            >
              <AlertTriangle className="size-4" />
            </button>
          )}
        </div>

        {/* Sequential Progression Action */}
        {nextAction ? (
          <button
            onClick={handleProgress}
            className={`px-2 py-1 rounded text-[10px] font-mono font-bold flex items-center gap-0.5 transition-all ${nextAction.color}`}
          >
            <span>{nextAction.label}</span>
            <ChevronRight className="size-3.5" />
          </button>
        ) : (
          <div className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1">
            <CheckCircle2 className="size-3.5 text-emerald-400" />
            <span>Terminal</span>
          </div>
        )}
      </div>
    </div>
  );
}