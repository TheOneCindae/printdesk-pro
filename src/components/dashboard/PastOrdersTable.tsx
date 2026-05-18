"use client";

import { Inbox } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatINR } from "@/lib/pricing";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice } from "@/lib/pricing";

export function PastOrdersTable({ orders }: { orders: Order[] }) {
  const { rates } = usePricingRates();

  if (!orders.length) {
    return (
      <div className="rounded-3xl border border-[#1F1F1F] bg-[#111111] p-12 text-center">
        <div className="size-14 mx-auto rounded-full bg-[#1A1A1A] grid place-items-center text-zinc-500">
          <Inbox className="size-6" />
        </div>
        <div className="mt-4 font-medium text-white">No completed orders yet</div>
        <div className="text-sm text-zinc-500 mt-1">Completed orders will appear here.</div>
      </div>
    );
  }

  return (
    <div className="
      rounded-[28px]
      bg-[#111111]
      overflow-hidden
    ">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-widest text-zinc-500 bg-[#151515]">
              <th className="px-6 py-4 font-medium">Customer</th>
              <th className="px-6 py-4 font-medium">Item</th>
              <th className="px-6 py-4 font-medium text-right">Income</th>
              <th className="px-6 py-4 font-medium text-right">Mfg. Cost</th>
              <th className="px-6 py-4 font-medium text-right">Profit</th>
              <th className="px-6 py-4 font-medium text-right">Margin</th>
              <th className="px-6 py-4 font-medium">Completed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1A1A]">
            {orders.map((o) => {
              const pricing = calculatePrice(
                {
                  filament_grams: o.filament_grams,
                  print_hours: o.print_hours,
                },
                rates,
              );
              const profit = o.final_price - pricing.manufacturing_cost;
              const margin = ((profit / o.final_price) * 100).toFixed(1);

              return (
                <tr key={o.id} className="
                  hover:bg-[#151515]
                  transition-colors
                ">
                  <td className="px-6 py-4 font-medium text-white">{o.customer_name}</td>
                  <td className="px-6 py-4 max-w-[200px] truncate">
                    <div className="truncate text-white">{o.item_description}</div>
                    <div className="text-xs text-zinc-500 mt-1">
                      {Number(o.filament_grams)}g · {Number(o.print_hours)}h
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-white">
                    {formatINR(Number(o.final_price))}
                  </td>
                  <td className="px-6 py-4 text-right text-zinc-500">
                    {formatINR(pricing.manufacturing_cost)}
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-emerald-400">
                    {formatINR(profit)}
                  </td>
                  <td className="px-6 py-4 text-right text-sm">
                    <span className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-emerald-400/10 text-emerald-400 font-medium">
                      {margin}%
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-zinc-500">
                    {new Date(o.updated_at).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
