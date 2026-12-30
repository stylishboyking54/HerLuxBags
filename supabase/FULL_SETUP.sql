-- HerLuxBags Full Idempotent Supabase Schema Setup
--
-- This file is the idempotent ALTERNATIVE to supabase/migrations/, for the
-- Supabase SQL Editor when the CLI is not available. migrations/ is the
-- canonical source; everything the application calls lives there, and this
-- script reproduces only migrations 1-11.
--
-- Running this file alone leaves the store broken: /api/checkout returns 500
-- because place_herlux_order does not exist yet.
--
-- Fresh database, either path:
--
--   A. supabase db push                -- applies migrations 1-13 in order
--   B. this file in the SQL Editor,
--      then migrations/20261221_12_atomic_checkout_reservations.sql
--
-- Path B stops at 12 on purpose. Migration 13 drops product_variants and is
-- opt-in; see section 14 at the end of this file.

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
  '+233 55 758 2114',
  'concierge@herluxbags.com',
  'GHS',
  jsonb_build_object(
    'whatsappNumber', '233557582114',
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

-- 12. Transactional Order Confirmation & Inventory Restoration
alter table public.orders
  add column if not exists stock_deducted boolean not null default false,
  add column if not exists stock_deducted_at timestamp with time zone,
  add column if not exists stock_restored_at timestamp with time zone;

create or replace function public.confirm_herlux_order(
  p_order_id uuid,
  p_admin_id uuid default null,
  p_target_status text default 'confirmed',
  p_payment_status text default null
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_product record;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status = 'cancelled' then raise exception 'Cancelled orders cannot be confirmed'; end if;

  if not v_order.stock_deducted then
    for v_item in
      select oi.product_id, oi.product_name, sum(oi.quantity)::int as qty
      from public.order_items oi where oi.order_id = p_order_id
      group by oi.product_id, oi.product_name order by oi.product_id
    loop
      select id, name, stock_quantity into v_product
      from public.products where id = v_item.product_id for update;
      if not found then raise exception 'Product "%" no longer exists', v_item.product_name; end if;
      if v_product.stock_quantity < v_item.qty then
        raise exception 'Insufficient stock for "%". Available: %, needed: %',
          v_product.name, v_product.stock_quantity, v_item.qty;
      end if;
      update public.products set stock_quantity = stock_quantity - v_item.qty, updated_at = now() where id = v_product.id;
      insert into public.inventory_movements (product_id, quantity, movement_type, reason)
      values (v_product.id, -v_item.qty, 'sale', 'Confirmed order ' || coalesce(v_order.order_reference, v_order.id::text));
    end loop;
  end if;

  update public.orders
  set status = p_target_status,
      payment_status = coalesce(p_payment_status, payment_status),
      admin_id = coalesce(p_admin_id, admin_id),
      stock_deducted = true,
      stock_deducted_at = coalesce(stock_deducted_at, now()),
      updated_at = now()
  where id = p_order_id;

  return jsonb_build_object('order_id', p_order_id, 'status', p_target_status, 'stock_deducted', true);
end;
$$;

create or replace function public.cancel_herlux_order(
  p_order_id uuid,
  p_admin_id uuid default null
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status = 'cancelled' then
    return jsonb_build_object('order_id', p_order_id, 'status', 'cancelled', 'stock_restored', false);
  end if;

  if v_order.stock_deducted then
    for v_item in
      select oi.product_id, sum(oi.quantity)::int as qty
      from public.order_items oi where oi.order_id = p_order_id
      group by oi.product_id order by oi.product_id
    loop
      update public.products set stock_quantity = stock_quantity + v_item.qty, updated_at = now() where id = v_item.product_id;
      insert into public.inventory_movements (product_id, quantity, movement_type, reason)
      values (v_item.product_id, v_item.qty, 'return', 'Cancelled order ' || coalesce(v_order.order_reference, v_order.id::text));
    end loop;
  end if;

  update public.orders
  set status = 'cancelled',
      admin_id = coalesce(p_admin_id, admin_id),
      stock_deducted = false,
      stock_restored_at = case when v_order.stock_deducted then now() else stock_restored_at end,
      updated_at = now()
  where id = p_order_id;

  return jsonb_build_object('order_id', p_order_id, 'status', 'cancelled', 'stock_restored', v_order.stock_deducted);
end;
$$;

-- 13. Atomic checkout reservations — REQUIRED for /api/checkout to work
--
-- The storefront takes purchase requests, not card payments. Every request is
-- placed through place_herlux_order, which locks the product rows, holds the
-- units against products.reserved_quantity, and writes the order together with
-- its line items in a single transaction. Abandoned holds expire, and a
-- retried submission replays the order it already created instead of making a
-- twin.
--
-- Its authoritative definition is
--   supabase/migrations/20261221_12_atomic_checkout_reservations.sql
-- Apply that file after this script. It is deliberately not duplicated here:
-- 600+ lines of RPC bodies maintained in two places would drift, and the drift
-- would show up as stock that does not match between the dashboard and the
-- storefront.
--
-- Without migration 12 applied, checkout fails with a 500 — the RPC does not
-- exist, nor do the columns it writes:
--   products.reserved_quantity
--   orders.reservation_active, reservation_expires_at, reservation_released_at
--   orders.idempotency_key, orders.lead_source
-- The storefront also reads reserved_quantity, so availability shown to
-- shoppers is on-hand minus live holds and needs that column to exist.
--
-- Section 12 above defines confirm_herlux_order and cancel_herlux_order in
-- their pre-reservation form. Migration 12 replaces both with versions that
-- convert an existing hold into a sale rather than charging the shelf twice,
-- and that refuse to confirm a request with no line items. Running 12 last is
-- what makes the two halves agree.

-- 14. product_variants — opt-in retirement, NOT part of a wholesale run
--
-- product_variants (section 4) is unused: the app sells by piece, with one
-- admin-set price and one on-hand count per product, and colour/size travelling
-- on the order line as descriptive text.
--
-- Retiring it is destructive, so it lives on its own in
--   supabase/migrations/20261221_13_retire_product_variants.sql
-- and is intentionally excluded from this script: someone running this file
-- end to end should not drop a table by surprise. Leaving the table in place is
-- harmless — nothing reads it — so skipping 13 is always safe.

-- 13. Auto-create profile with role = 'user' on signup; require role = 'admin' for admin access
alter table public.admin_profiles
  alter column role set default 'user';

create or replace function public.is_admin() returns boolean as $$
  select exists (
    select 1 from public.admin_profiles
    where is_active = true
      and lower(role) = 'admin'
      and (id = auth.uid() or auth_user_id = auth.uid())
  );
$$ language sql stable security definer;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.admin_profiles (id, auth_user_id, email, name, role, is_active)
  values (
    new.id,
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'user',
    true
  )
  on conflict (email) do update
    set auth_user_id = excluded.auth_user_id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
