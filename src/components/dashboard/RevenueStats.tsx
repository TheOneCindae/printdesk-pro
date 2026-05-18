"use client";

import { motion } from "framer-motion";
import type { Order } from "@/lib/types";
import { useRevenueMetrics } from "@/hooks/useRevenueMetrics";
import { formatINR } from "@/lib/pricing";

export function RevenueStats({ orders }: { orders: Order[] }) {
  const { totalIncome, totalManufacturingCost, totalProfit, orderCount } =
    useRevenueMetrics(orders);

  const profitMargin = totalIncome > 0 ? (totalProfit / totalIncome) * 100 : 0;

  const stats = [
    {
      label: "Total Income",
      value: formatINR(totalIncome),
      subtext: `${orderCount} orders`,
    },
    {
      label: "Manufacturing",
      value: formatINR(totalManufacturingCost),
      subtext: "Material & Labor",
    },
    {
      label: "Total Profit",
      value: formatINR(totalProfit),
      subtext: `${profitMargin.toFixed(1)}% margin`,
    },
    {
      label: "Avg. Per Order",
      value: formatINR(orderCount > 0 ? totalProfit / orderCount : 0),
      subtext: "Profit per order",
    },
  ];

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
      {stats.map((s) => (
        <motion.div
          key={s.label}
          whileHover={{ y: -2 }}
          className="
          rounded-[28px]
          bg-[#111111]
          hover:bg-[#151515]
          transition-colors
          p-6
          "
        >
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
            {s.label}
          </p>
    
          <h2 className="mt-3 text-4xl font-bold tracking-tight text-white">
            {s.value}
          </h2>
    
          <p className="mt-2 text-sm text-zinc-500">
            {s.subtext}
          </p>
        </motion.div>
      ))}
    </div>
  );
}
