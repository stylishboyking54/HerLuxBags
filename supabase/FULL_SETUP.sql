-- HerLuxBags Full Idempotent Supabase Schema Setup
-- Run this in Supabase Dashboard -> SQL Editor if you have not pushed migrations via CLI.

create extension if not exists pgcrypto;

-- 1. Admin Profiles
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  email varchar not null unique,
  name varchar not null,
  role varchar not null default 'admin',
  auth_user_id uuid unique,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- 2. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name varchar not null,
  slug varchar unique,
  subtitle varchar,
  description text,
  category varchar,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  sku varchar not null unique,
  colors jsonb default '[]'::jsonb,
  sizes jsonb default '[]'::jsonb,
  badge varchar,
  material varchar,
  dimensions varchar,
  hardware varchar,
  is_new_arrival boolean not null default false,
  published boolean not null default false,
  featured boolean not null default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
create index if not exists idx_products_published on public.products (published);
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_slug on public.products (slug);

-- 3. Product Images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url varchar not null,
  alt_text varchar,
  sort_order int not null default 0,
  created_at timestamp with time zone not null default now()
);
create index if not exists idx_product_images_product_id on public.product_images (product_id);

-- 4. Product Variants
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku varchar not null unique,
  color varchar,
  size varchar,
  price numeric(12,2) not null check (price >= 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
create index if not exists idx_product_variants_product_id on public.product_variants (product_id);

-- 5. Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_profiles(id) on delete set null,
  order_reference varchar unique,
  customer_name varchar,
  whatsapp_number varchar,
  delivery_address text,
  city varchar,
  region varchar,
  delivery_method varchar,
  delivery_instructions text,
  subtotal_amount numeric(12,2) not null default 0 check (subtotal_amount >= 0),
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  status varchar not null default 'pending',
  payment_status varchar not null default 'unpaid',
  whatsapp_message text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
create index if not exists idx_orders_created_at on public.orders (created_at);
create index if not exists idx_orders_reference on public.orders (order_reference);
create index if not exists idx_orders_status on public.orders (status);

-- 6. Order Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  variant_id uuid references public.product_variants(id),
  product_name varchar not null,
  sku varchar not null,
  selected_color varchar,
  selected_size varchar,
  quantity int not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  total_price numeric(12,2) generated always as (quantity * unit_price) stored,
  created_at timestamp with time zone not null default now()
);
create index if not exists idx_order_items_order_id on public.order_items (order_id);

-- 7. Inventory Movements
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  quantity int not null,
  movement_type varchar not null,
  reason text,
  created_at timestamp with time zone not null default now()
);
create index if not exists idx_inventory_movements_product_id on public.inventory_movements (product_id);
create index if not exists idx_inventory_movements_variant_id on public.inventory_movements (variant_id);

-- 8. Business Settings
create table if not exists public.business_settings (
  id uuid primary key default gen_random_uuid(),
  site_name varchar not null,
  tagline varchar,
  address varchar,
  phone varchar,
  email varchar,
  currency varchar not null default 'GHS',
  meta jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- 9. Row Level Security
alter table public.admin_profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.business_settings enable row level security;

create or replace function public.is_admin() returns boolean as $$
  select exists (
    select 1 from public.admin_profiles
    where is_active = true
      and (id = auth.uid() or auth_user_id = auth.uid())
  );
$$ language sql stable security definer;

drop policy if exists "admin full access on admin_profiles" on public.admin_profiles;
create policy "admin full access on admin_profiles" on public.admin_profiles for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on products" on public.products;
create policy "admin full access on products" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on product_images" on public.product_images;
create policy "admin full access on product_images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on product_variants" on public.product_variants;
create policy "admin full access on product_variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on orders" on public.orders;
create policy "admin full access on orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on order_items" on public.order_items;
create policy "admin full access on order_items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on inventory_movements" on public.inventory_movements;
create policy "admin full access on inventory_movements" on public.inventory_movements for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access on business_settings" on public.business_settings;
create policy "admin full access on business_settings" on public.business_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read published products" on public.products;
create policy "public read published products" on public.products for select using (published = true);

drop policy if exists "public read images of published products" on public.product_images;
create policy "public read images of published products" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_images.product_id and p.published = true)
);

drop policy if exists "public read variants of published products" on public.product_variants;
create policy "public read variants of published products" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_variants.product_id and p.published = true)
);

drop policy if exists "disable public select on orders" on public.orders;
create policy "disable public select on orders" on public.orders for select using (false);

drop policy if exists "disable public select on order_items" on public.order_items;
create policy "disable public select on order_items" on public.order_items for select using (false);

-- 10. Default Business Settings
insert into public.business_settings (site_name, tagline, address, phone, email, currency, meta)
select
  'HerLuxBags',
  'Accra • Ghana',
  'East Legon, Accra',
  '+233 00 000 0000',
  'concierge@herluxbags.com',
  'GHS',
  jsonb_build_object(
    'whatsappNumber', '233000000000',
    'boutiqueHours', 'Tue – Sat, 10am – 7pm',
    'standardDeliveryFee', 50,
    'expressDeliveryFee', 100,
    'freeDeliveryThreshold', 1500,
    'lowStockThreshold', 5
  )
where not exists (select 1 from public.business_settings);

-- 11. Storage bucket for product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');
