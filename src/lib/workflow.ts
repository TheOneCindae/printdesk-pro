import type { OrderStatus } from "./types";

export const STATUS_SEQUENCE: OrderStatus[] = [
  "QUOTE_CREATED",
  "CONFIRMED",
  "PRINT_QUEUE",
  "PRINTING",
  "PRINT_DONE",
  "QUALITY_CHECK",
  "READY_FOR_DELIVERY",
  "DELIVERED"
];

export const STATUS_DETAILS: Record<OrderStatus, { label: string; color: string; desc: string }> = {
  QUOTE_CREATED: { label: "Quote Created", color: "bg-blue-500/10 text-blue-400 border-blue-500/30", desc: "Order details entered, price estimated" },
  CONFIRMED: { label: "Confirmed", color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/30", desc: "Customer approved, queued for prep" },
  PRINT_QUEUE: { label: "Print Queue", color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30", desc: "Waiting for an available 3D printer" },
  PRINTING: { label: "Printing", color: "bg-orange-500/10 text-orange-400 border-orange-500/30 animate-pulse", desc: "Print job currently running on machine" },
  PRINT_DONE: { label: "Print Done", color: "bg-teal-500/10 text-teal-400 border-teal-500/30", desc: "Finished printing, cooling down" },
  QUALITY_CHECK: { label: "Quality Check", color: "bg-purple-500/10 text-purple-400 border-purple-500/30", desc: "Inspecting dimensions and surface quality" },
  READY_FOR_DELIVERY: { label: "Ready for Delivery", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", desc: "Quality passed, packed and ready" },
  DELIVERED: { label: "Delivered", color: "bg-green-500/10 text-green-400 border-green-500/30", desc: "Received by customer and closed" },
  CANCELLED: { label: "Cancelled", color: "bg-red-500/10 text-red-400 border-red-500/30", desc: "Order aborted" },
  FAILED: { label: "Failed", color: "bg-rose-500/10 text-rose-400 border-rose-500/30", desc: "Print job failed or inspection failed" }
};

export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  // If transition is to itself, it's always valid (no-op)
  if (from === to) return true;

  // DELIVERED and CANCELLED are terminal states
  if (from === "DELIVERED" || from === "CANCELLED") return false;

  // Any active status can be CANCELLED
  if (to === "CANCELLED") return true;

  switch (from) {
    case "QUOTE_CREATED":
      return to === "CONFIRMED";
    case "CONFIRMED":
      return to === "PRINT_QUEUE";
    case "PRINT_QUEUE":
      return to === "PRINTING";
    case "PRINTING":
      return to === "PRINT_DONE" || to === "FAILED";
    case "PRINT_DONE":
      return to === "QUALITY_CHECK";
    case "QUALITY_CHECK":
      return to === "READY_FOR_DELIVERY" || to === "FAILED";
    case "READY_FOR_DELIVERY":
      return to === "DELIVERED";
    case "FAILED":
      // A failed print can be put back in the print queue to retry
      return to === "PRINT_QUEUE";
    default:
      return false;
  }
}

export function getNextPossibleStatuses(current: OrderStatus): OrderStatus[] {
  const options: OrderStatus[] = [];
  
  // All possible states
  const allStatuses: OrderStatus[] = [
    "QUOTE_CREATED",
    "CONFIRMED",
    "PRINT_QUEUE",
    "PRINTING",
    "PRINT_DONE",
    "QUALITY_CHECK",
    "READY_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
    "FAILED"
  ];

  for (const s of allStatuses) {
    if (isValidTransition(current, s)) {
      options.push(s);
    }
  }

  return options;
}
