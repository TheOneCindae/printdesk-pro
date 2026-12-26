import { usePricingRates } from "@/hooks/usePricingRates";
import { orderActualCost } from "@/lib/pricing";
import type { Order } from "@/lib/types";

interface RevenueMetrics {
  totalIncome: number;
  totalManufacturingCost: number;
  totalProfit: number;
  orderCount: number;
}

export function useRevenueMetrics(orders: Order[]): RevenueMetrics {
  const { rates } = usePricingRates();

  let totalIncome = 0;
  let totalManufacturingCost = 0;

  orders.forEach((order) => {
    totalIncome += Number(order.quoted_price) || 0;
    totalManufacturingCost += orderActualCost(order, rates);
  });

  const totalProfit = totalIncome - totalManufacturingCost;

  return {
    totalIncome,
    totalManufacturingCost,
    totalProfit,
    orderCount: orders.length,
  };
}
