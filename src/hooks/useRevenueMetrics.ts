import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice } from "@/lib/pricing";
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
    totalIncome += order.final_price ?? order.final_sold_price ?? 0;

    // Calculate manufacturing cost for this order
    const pricing = calculatePrice(
      {
        filament_grams: order.filament_grams ?? order.estimated_filament_grams ?? 0,
        print_hours: order.print_hours ?? order.print_time_hours ?? 0,
      },
      rates,
    );
    totalManufacturingCost += pricing.manufacturing_cost;
  });

  const totalProfit = totalIncome - totalManufacturingCost;

  return {
    totalIncome,
    totalManufacturingCost,
    totalProfit,
    orderCount: orders.length,
  };
}
