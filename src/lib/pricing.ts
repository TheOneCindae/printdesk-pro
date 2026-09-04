export interface PricingRates {
  id?: string;
  filament_cost_per_gram: number;
  machine_rate_per_hour: number;
  electricity_rate_per_hour: number;
  maintenance_pct: number;
  risk_pct: number;
  labour_pct: number;
  design_pct: number;
  packaging_flat: number;
  profit_margin_pct: number;
}

export interface PricingInput {
  filament_grams: number;
  print_hours: number;
}

export interface PricingBreakdown {
  filament_cost: number;
  machine_cost: number;
  electricity_cost: number;
  subtotal: number;
  production_cost: number; // Strictly filament + machine + electricity
  buffer_amount: number;
  packaging: number;
  manufacturing_cost: number;
  final_price: number;
}

export function calculatePrice(input: PricingInput, rates: PricingRates): PricingBreakdown {
  const filament_cost = input.filament_grams * rates.filament_cost_per_gram;
  const machine_cost = input.print_hours * rates.machine_rate_per_hour;
  const electricity_cost = input.print_hours * rates.electricity_rate_per_hour;
  const subtotal = filament_cost + machine_cost + electricity_cost;

  const buffers = rates.maintenance_pct + rates.risk_pct + rates.labour_pct + rates.design_pct;

  const buffer_amount = subtotal * (buffers / 100);
  const manufacturing_cost = subtotal + buffer_amount + rates.packaging_flat;
  const final_price = Math.ceil(manufacturing_cost * (1 + rates.profit_margin_pct / 100));

  return {
    filament_cost,
    machine_cost,
    electricity_cost,
    subtotal,
    production_cost: subtotal,
    buffer_amount,
    packaging: rates.packaging_flat,
    manufacturing_cost,
    final_price,
  };
}

export function calculateActualCostAndProfit(params: {
  base_production_cost: number;
  failure_waste_grams: number;
  filament_cost_per_gram: number;
  delivery_charge: number;
  final_sold_price: number;
}): {
  failure_cost: number;
  actual_production_cost: number;
  actual_profit: number;
} {
  const failure_cost = params.failure_waste_grams * params.filament_cost_per_gram;
  const actual_production_cost = params.base_production_cost + failure_cost + params.delivery_charge;
  const actual_profit = params.final_sold_price - actual_production_cost;

  return {
    failure_cost,
    actual_production_cost,
    actual_profit,
  };
}

export const DEFAULT_RATES: PricingRates = {
  filament_cost_per_gram: 2.5,
  machine_rate_per_hour: 30,
  electricity_rate_per_hour: 8,
  maintenance_pct: 5,
  risk_pct: 5,
  labour_pct: 10,
  design_pct: 5,
  packaging_flat: 50,
  profit_margin_pct: 30,
};

export function formatINR(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}
