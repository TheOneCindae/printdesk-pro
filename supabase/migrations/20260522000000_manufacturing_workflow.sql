-- Alter orders table to support the new manufacturing workflow and pricing model
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS customer_phone TEXT,
ADD COLUMN IF NOT EXISTS customer_address TEXT,
ADD COLUMN IF NOT EXISTS product_name TEXT NOT NULL DEFAULT 'Custom Print',
ADD COLUMN IF NOT EXISTS product_description TEXT,
ADD COLUMN IF NOT EXISTS stl_file TEXT,
ADD COLUMN IF NOT EXISTS preview_image TEXT,
ADD COLUMN IF NOT EXISTS estimated_price NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS final_sold_price NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS estimated_filament_grams NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS actual_filament_used NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS print_time_hours NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS filament_cost_per_gram NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS failure_waste_grams NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS failure_cost NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS base_production_cost NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS actual_production_cost NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS estimated_profit NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS actual_profit NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS printer_assigned TEXT,
ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'medium';

-- Change the status default and update status of existing records
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'QUOTE_CREATED';
UPDATE public.orders SET status = 'QUOTE_CREATED' WHERE status = 'pending';

-- Migrate existing order data if columns are newly created
UPDATE public.orders 
SET 
  product_name = COALESCE(item_description, product_name),
  product_description = COALESCE(notes, product_description),
  estimated_filament_grams = COALESCE(filament_grams, estimated_filament_grams),
  actual_filament_used = COALESCE(filament_grams, actual_filament_used),
  print_time_hours = COALESCE(print_hours, print_time_hours),
  final_sold_price = COALESCE(final_price, final_sold_price),
  estimated_price = COALESCE(final_price, estimated_price)
WHERE product_name = 'Custom Print' AND item_description IS NOT NULL;

-- Enable Realtime for orders
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;

-- Create order_status_history table
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  notes TEXT,
  operator_name TEXT NOT NULL DEFAULT 'Studio Operator',
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for order_status_history
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read status history" ON public.order_status_history FOR SELECT USING (true);
CREATE POLICY "public write status history" ON public.order_status_history FOR INSERT WITH CHECK (true);
CREATE POLICY "public update status history" ON public.order_status_history FOR UPDATE USING (true);
CREATE POLICY "public delete status history" ON public.order_status_history FOR DELETE USING (true);

-- Enable Realtime for status history
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_status_history;

-- Create order_failures table
CREATE TABLE IF NOT EXISTS public.order_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  waste_grams NUMERIC NOT NULL DEFAULT 0,
  failure_reason TEXT,
  reprint_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for order_failures
ALTER TABLE public.order_failures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read failures" ON public.order_failures FOR SELECT USING (true);
CREATE POLICY "public write failures" ON public.order_failures FOR INSERT WITH CHECK (true);
CREATE POLICY "public update failures" ON public.order_failures FOR UPDATE USING (true);
CREATE POLICY "public delete failures" ON public.order_failures FOR DELETE USING (true);

-- Enable Realtime for failures
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_failures;
