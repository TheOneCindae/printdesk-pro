-- DreamForge 3D Print - Complete Database Schema

-- Create Orders Table
CREATE TABLE public.orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    customer_address TEXT,
    product_name TEXT NOT NULL DEFAULT 'Custom Print',
    product_description TEXT,
    stl_file TEXT,
    preview_image TEXT,
    estimated_price NUMERIC DEFAULT 0 NOT NULL,
    final_sold_price NUMERIC DEFAULT 0 NOT NULL,
    suggested_price NUMERIC DEFAULT 0 NOT NULL,
    estimated_filament_grams NUMERIC DEFAULT 0 NOT NULL,
    actual_filament_used NUMERIC DEFAULT 0 NOT NULL,
    print_time_hours NUMERIC DEFAULT 0 NOT NULL,
    filament_cost_per_gram NUMERIC DEFAULT 0 NOT NULL,
    failure_waste_grams NUMERIC DEFAULT 0 NOT NULL,
    failure_cost NUMERIC DEFAULT 0 NOT NULL,
    delivery_charge NUMERIC DEFAULT 0 NOT NULL,
    base_production_cost NUMERIC DEFAULT 0 NOT NULL,
    actual_production_cost NUMERIC DEFAULT 0 NOT NULL,
    estimated_profit NUMERIC DEFAULT 0 NOT NULL,
    actual_profit NUMERIC DEFAULT 0 NOT NULL,
    printer_assigned TEXT,
    priority TEXT DEFAULT 'medium' NOT NULL, -- 'low', 'medium', 'high', 'critical'
    status TEXT DEFAULT 'QUOTE_CREATED' NOT NULL,
    -- Legacy columns
    item_description TEXT,
    type TEXT DEFAULT 'General' NOT NULL,
    due_date DATE,
    notes TEXT,
    filament_grams NUMERIC DEFAULT 0 NOT NULL,
    print_hours NUMERIC DEFAULT 0 NOT NULL,
    final_price NUMERIC DEFAULT 0 NOT NULL,
    production_cost NUMERIC DEFAULT 0 NOT NULL,
    quoted_price NUMERIC DEFAULT 0 NOT NULL,
    failed_prints JSONB DEFAULT '[]'::jsonb NOT NULL
);

-- Set up Row Level Security (RLS) for Orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);

-- Create Pricing Rates Table
CREATE TABLE public.pricing_rates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    filament_cost_per_gram NUMERIC DEFAULT 2.0 NOT NULL,
    machine_rate_per_hour NUMERIC DEFAULT 15.0 NOT NULL,
    electricity_rate_per_hour NUMERIC DEFAULT 5.0 NOT NULL,
    maintenance_pct NUMERIC DEFAULT 10.0 NOT NULL,
    risk_pct NUMERIC DEFAULT 5.0 NOT NULL,
    labour_pct NUMERIC DEFAULT 20.0 NOT NULL,
    design_pct NUMERIC DEFAULT 0.0 NOT NULL,
    packaging_flat NUMERIC DEFAULT 50.0 NOT NULL,
    profit_margin_pct NUMERIC DEFAULT 30.0 NOT NULL
);

-- Set up Row Level Security (RLS) for Pricing Rates
ALTER TABLE public.pricing_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for pricing_rates" ON public.pricing_rates FOR ALL USING (true) WITH CHECK (true);

-- Create order_status_history table
CREATE TABLE public.order_status_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    notes TEXT,
    operator_name TEXT NOT NULL DEFAULT 'Studio Operator',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for order_status_history" ON public.order_status_history FOR ALL USING (true) WITH CHECK (true);

-- Create order_failures table
CREATE TABLE public.order_failures (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    waste_grams NUMERIC NOT NULL DEFAULT 0,
    failure_reason TEXT,
    reprint_number INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.order_failures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for order_failures" ON public.order_failures FOR ALL USING (true) WITH CHECK (true);

-- Team/Workspace Management Tables
CREATE TABLE public.teams (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for teams" ON public.teams FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.team_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    user_email TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'member', -- 'owner', 'admin', 'member'
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(team_id, user_id)
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for team_members" ON public.team_members FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.team_invitations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    invited_by UUID NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    accepted_at TIMESTAMP WITH TIME ZONE,
    accepted_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for team_invitations" ON public.team_invitations FOR ALL USING (true) WITH CHECK (true);

-- Function to handle `updated_at` automatically
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_orders_modtime
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_pricing_rates_modtime
BEFORE UPDATE ON public.pricing_rates
FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_teams_modtime
BEFORE UPDATE ON public.teams
FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_team_invitations_modtime
BEFORE UPDATE ON public.team_invitations
FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- Curated 3D models and their planned social-media posts
CREATE TABLE public.trending_models (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,
    external_id TEXT NOT NULL,
    title TEXT NOT NULL,
    creator TEXT,
    model_url TEXT NOT NULL UNIQUE,
    image_url TEXT,
    likes_count INTEGER DEFAULT 0,
    downloads_count INTEGER DEFAULT 0,
    posted_to_ig BOOLEAN DEFAULT false,
    scraped_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    topic TEXT
);

CREATE INDEX idx_trending_models_posted ON public.trending_models(posted_to_ig);
ALTER TABLE public.trending_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for trending_models" ON public.trending_models FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.social_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    caption TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    linked_models JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'draft' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access for social_posts" ON public.social_posts FOR ALL USING (true) WITH CHECK (true);
