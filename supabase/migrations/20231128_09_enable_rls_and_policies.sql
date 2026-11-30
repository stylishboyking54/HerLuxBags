-- Migration: enable RLS and policies

-- Enable RLS on all tables
alter table public.admin_profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.business_settings enable row level security;

-- Helper function to check admin status
create or replace function public.is_admin() returns boolean as $$
  select exists (
    select 1 from public.admin_profiles
    where id = auth.uid()
  );
$$ language sql stable;

-- Admin full access policies (all tables)
-- Products
create policy "admin full access on products" on public.products for all using (public.is_admin()) with check (public.is_admin());
-- Product Images
create policy "admin full access on product_images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());
-- Product Variants
create policy "admin full access on product_variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
-- Orders
create policy "admin full access on orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());
-- Order Items
create policy "admin full access on order_items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());
-- Inventory Movements
create policy "admin full access on inventory_movements" on public.inventory_movements for all using (public.is_admin()) with check (public.is_admin());
-- Business Settings
create policy "admin full access on business_settings" on public.business_settings for all using (public.is_admin()) with check (public.is_admin());

-- Public read‑only policies for published products and related data
create policy "public read published products" on public.products for select using (published = true);
create policy "public read images of published products" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_images.product_id and p.published = true)
);
create policy "public read variants of published products" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_variants.product_id and p.published = true)
);

-- Disallow public selects on orders and order_items
create policy "disable public select on orders" on public.orders for select using (false);
create policy "disable public select on order_items" on public.order_items for select using (false);

-- (Optional) you can later add customer policies for orders
