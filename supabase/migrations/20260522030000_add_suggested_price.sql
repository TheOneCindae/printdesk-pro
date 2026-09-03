-- Add suggested_price to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS suggested_price NUMERIC NOT NULL DEFAULT 0;
