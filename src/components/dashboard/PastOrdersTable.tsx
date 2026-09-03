import { Inbox } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatINR } from "@/lib/pricing";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice } from "@/lib/pricing";

export function PastOrdersTable({ orders }: { orders: Order[] }) {
  const { rates } = usePricingRates();

  if (!orders.length) {
    return (
      <div className="pd-card p-12 text-center">
        <div className="size-14 mx-auto rounded-full bg-muted grid place-items-center text-muted-foreground">
          <Inbox className="size-6" />
        </div>
        <div className="mt-4 font-medium">No completed orders yet</div>
        <div className="text-sm text-muted-foreground mt-1">Completed orders will appear here.</div>
      </div>
    );
  }

  return (
    <div className="pd-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] font-mono uppercase tracking-wider text-muted-foreground bg-muted/40">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3 text-right">Income</th>
              <th className="px-4 py-3 text-right">Mfg. Cost</th>
              <th className="px-4 py-3 text-right">Profit</th>
              <th className="px-4 py-3 text-right">Margin</th>
              <th className="px-4 py-3">Completed</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const pricing = calculatePrice(
                {
                  filament_grams: o.filament_grams || o.estimated_filament_grams || 0,
                  print_hours: o.print_hours || o.print_time_hours || 0,
                },
                rates,
              );
              const finalPrice = o.final_price ?? o.final_sold_price ?? 0;
              const actualCost = o.actual_production_cost ?? pricing.manufacturing_cost;
              const profit = o.actual_profit !== undefined ? o.actual_profit : (finalPrice - actualCost);
              const marginVal = finalPrice > 0 ? (profit / finalPrice) * 100 : 0;
              const margin = marginVal.toFixed(1);

              return (
                <tr key={o.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{o.customer_name}</td>
                  <td className="px-4 py-3 max-w-[200px] truncate text-muted-foreground">
                    <div className="truncate">{o.item_description || o.product_name}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">
                      {Number(o.filament_grams || o.estimated_filament_grams || 0)}g · {Number(o.print_hours || o.print_time_hours || 0)}h
                    </div>
                  </td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold ${profit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {formatINR(finalPrice)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                    {formatINR(actualCost)}
                  </td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold ${profit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {formatINR(profit)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    {(() => {
                      let pillClass = "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20";
                      if (profit < 0) {
                        pillClass = "bg-rose-500/10 text-rose-400 border border-rose-500/20";
                      } else if (marginVal < 15) {
                        pillClass = "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20";
                      } else {
                        pillClass = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
                      }
                      return (
                        <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded font-mono font-semibold ${pillClass}`}>
                          {margin}%
                        </span>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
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
