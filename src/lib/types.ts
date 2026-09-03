export type OrderStatus =
  | "QUOTE_CREATED"
  | "CONFIRMED"
  | "PRINT_QUEUE"
  | "PRINTING"
  | "PRINT_DONE"
  | "QUALITY_CHECK"
  | "READY_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED";

export interface Order {
  id: string;
  created_at: string;
  updated_at: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  product_name: string;
  product_description?: string;
  stl_file?: string;
  preview_image?: string;
  suggested_price: number;
  final_price: number;
  estimated_price: number;
  final_sold_price: number;
  estimated_filament_grams: number;
  actual_filament_used: number;
  print_time_hours: number;
  filament_cost_per_gram: number;
  failure_waste_grams: number;
  failure_cost: number;
  delivery_charge: number;
  base_production_cost: number;
  actual_production_cost: number;
  estimated_profit: number;
  actual_profit: number;
  printer_assigned?: string;
  priority: "low" | "medium" | "high" | "critical";
  status: OrderStatus;

  // Legacy fallback fields for backward compatibility
  item_description?: string;
  type?: string;
  due_date?: string | null;
  notes?: string | null;
  filament_grams?: number;
  print_hours?: number;

  // Future Compatibility Fields
  discount_amount?: number;
  discount_type?: "flat" | "percentage";
  coupon_code?: string;
  wholesale_tier?: string;
  negotiation_history?: Array<{
    price: number;
    date: string;
    note?: string;
  }>;
  is_repeat_customer?: boolean;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: OrderStatus;
  notes?: string;
  operator_name: string;
  timestamp: string;
}

export interface OrderFailure {
  id: string;
  order_id: string;
  waste_grams: number;
  failure_reason?: string;
  reprint_number: number;
  created_at: string;
}

export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

// Mocked current user (replace once auth is added)
export const CURRENT_USER: MockUser = {
  id: "mock-user-1",
  name: "Studio Operator",
  email: "operator@dreamforge.local",
  role: "owner",
};
