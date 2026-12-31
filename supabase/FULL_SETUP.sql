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
  'Maamobi, Accra',
  '+233 55 758 2114',
  'concierge@herluxbags.com',
  'GHS',
  jsonb_build_object(
    'whatsappNumber', '233557582114',
    'boutiqueHours', 'Every day, 10am – 7pm',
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

-- 14. Atomic Checkout Reservations & Variant Cleanup

-- Migration: atomic checkout with stock reservations, idempotency, and expiry
--
-- HerLuxBags takes purchase requests, not card payments: the storefront
-- advertises, the customer fills in their details, and the sale is closed on
-- WhatsApp. That makes stock honesty the whole job — a shopper who taps
-- "Order on WhatsApp" for a bag that is already gone costs the shop a
-- conversation and costs the customer the purchase.
--
-- Closes the Tier-1 gaps inside one transaction:
--   1. Checkout reserved nothing, so two shoppers could both claim the last
--      unit and only the second was turned away — at confirm time, after
--      they had already tried to pay.
--   2. orders and order_items were two separate writes with a compensating
--      delete; a failed rollback left an item-less pending order that
--      confirmed as a no-op and moved no stock.
--   3. Nothing expired, so abandoned requests piled up forever.
--   4. A double-click or a retried fetch created a duplicate order.
--
-- Model: products.stock_quantity stays the admin's physical on-hand count and
-- products.reserved_quantity counts units committed to live requests. What a
-- shopper sees as availability is the difference. Confirming an order converts
-- its hold into a real deduction; cancelling, releasing, or expiring undoes it.
--
-- reserved_quantity is deliberately NOT constrained to stay <= stock_quantity:
-- the admin sets stock, and lowering it below outstanding holds must succeed
-- rather than be refused. Availability therefore clamps at zero in reads, and
-- the shortfall shows up as stock the shop still owes on confirmed orders.

alter table public.products
  add column if not exists reserved_quantity int not null default 0
    check (reserved_quantity >= 0);

alter table public.orders
  add column if not exists reservation_active boolean not null default false,
  add column if not exists reservation_expires_at timestamptz,
  add column if not exists reservation_released_at timestamptz,
  add column if not exists idempotency_key varchar(120),
  add column if not exists lead_source varchar(60);

comment on column public.products.reserved_quantity is
  'Units committed to pending requests that have not been confirmed yet.';
comment on column public.orders.idempotency_key is
  'Client-generated token per submission. A retry returns the order it already created.';

create index if not exists idx_orders_reservation_live
  on public.orders (reservation_expires_at)
  where reservation_active = true;

create unique index if not exists idx_orders_idempotency_key
  on public.orders (idempotency_key)
  where idempotency_key is not null;

-- Backfill: orders already pending when this migration runs hold nothing, so
-- they confirm through the direct-deduction path in confirm_herlux_order below.

-- ── Read helper ─────────────────────────────────────────────────────────────

create or replace function public.herlux_available_quantity(p_product_id uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select greatest(0, coalesce(p.stock_quantity, 0) - coalesce(p.reserved_quantity, 0))
  from public.products p
  where p.id = p_product_id;
$$;

create or replace function public.herlux_order_payload(p_order_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'orderId', o.id,
    'orderReference', o.order_reference,
    'status', o.status,
    'paymentStatus', o.payment_status,
    'subtotal', o.subtotal_amount,
    'deliveryFee', o.delivery_fee,
    'totalAmount', o.total_amount,
    'reservationActive', o.reservation_active,
    'reservationExpiresAt', o.reservation_expires_at,
    'reservationReleasedAt', o.reservation_released_at,
    'createdAt', o.created_at,
    'whatsappMessage', o.whatsapp_message,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_id', oi.product_id,
        'product_name', oi.product_name,
        'sku', oi.sku,
        'selected_color', oi.selected_color,
        'selected_size', oi.selected_size,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price,
        'total_price', oi.total_price
      ))
      from public.order_items oi
      where oi.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.id = p_order_id;
$$;

-- ── Checkout: reserve, create order, create items — one transaction ─────────

create or replace function public.place_herlux_order(
  p_payload jsonb,
  p_ttl_minutes int default 720
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_items jsonb;
  v_key text;
  v_existing uuid;
  v_ids uuid[];
  v_found uuid[] := '{}';
  v_product record;
  v_need int;
  v_available int;
  v_order uuid;
  v_reference text;
  v_subtotal numeric(12, 2) := 0;
  v_inserted int := 0;
  v_ttl int;
begin
  v_items := coalesce(p_payload -> 'items', '[]'::jsonb);
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'Your shopping bag is empty.' using errcode = '22023';
  end if;

  v_ttl := coalesce(p_ttl_minutes, 720);
  if v_ttl < 5 or v_ttl > 10080 then
    v_ttl := 720;
  end if;

  -- Replay guard: the same submission (double-click, dropped connection,
  -- retried fetch) returns the order it already created instead of a twin.
  v_key := nullif(trim(coalesce(p_payload ->> 'idempotencyKey', '')), '');
  if v_key is not null then
    select id into v_existing
    from public.orders
    where idempotency_key = v_key
    limit 1;

    if v_existing is not null then
      return public.herlux_order_payload(v_existing);
    end if;
  end if;

  select array_agg(distinct (line ->> 'product_id')::uuid)
    into v_ids
  from jsonb_array_elements(v_items) line;

  -- Rows are locked in id order so two carts holding the same two bags cannot
  -- deadlock against each other by locking them in opposite orders.
  for v_product in
    select p.id, p.name, p.sku, p.price, p.stock_quantity, p.reserved_quantity
    from public.products p
    where p.id = any (v_ids)
      and p.published = true
    order by p.id
    for update
  loop
    select coalesce(sum((line ->> 'quantity')::int), 0)
      into v_need
    from jsonb_array_elements(v_items) line
    where (line ->> 'product_id')::uuid = v_product.id;

    v_available := v_product.stock_quantity - v_product.reserved_quantity;

    if v_available < v_need then
      if v_available <= 0 then
        raise exception '"%" is currently sold out.', v_product.name
          using errcode = 'P0002';
      end if;
      raise exception 'Only % unit(s) of "%" left in stock.', v_available, v_product.name
        using errcode = 'P0002';
    end if;

    update public.products
      set reserved_quantity = reserved_quantity + v_need,
          updated_at = now()
    where id = v_product.id;

    v_found := array_append(v_found, v_product.id);
    -- Prices come from the row we just locked, never from the request body.
    v_subtotal := v_subtotal + v_product.price * v_need;
  end loop;

  if cardinality(v_found) <> cardinality(v_ids) then
    raise exception 'One or more products in your bag are no longer available.'
      using errcode = 'P0002';
  end if;

  v_reference := 'HLB-' || to_char(now(), 'YYYYMMDD') || '-' ||
    upper(substr(md5(random()::text || clock_timestamp()::text || coalesce(v_key, '')), 1, 6));

  insert into public.orders (
    order_reference,
    customer_name,
    whatsapp_number,
    delivery_address,
    city,
    region,
    delivery_method,
    delivery_instructions,
    subtotal_amount,
    delivery_fee,
    total_amount,
    status,
    payment_status,
    whatsapp_message,
    lead_source,
    reservation_active,
    reservation_expires_at,
    idempotency_key
  ) values (
    v_reference,
    left(trim(coalesce(p_payload ->> 'customerName', '')), 120),
    left(trim(coalesce(p_payload ->> 'whatsapp', '')), 32),
    trim(coalesce(p_payload ->> 'address', '')),
    left(trim(coalesce(p_payload ->> 'city', '')), 80),
    left(trim(coalesce(p_payload ->> 'region', '')), 80),
    left(trim(coalesce(p_payload ->> 'deliveryMethod', '')), 40),
    nullif(left(trim(coalesce(p_payload ->> 'instructions', '')), 500), ''),
    v_subtotal,
    0,                       -- no delivery fee in-app; negotiated on WhatsApp
    v_subtotal,
    'pending',
    'unpaid',
    coalesce(p_payload ->> 'whatsappMessage', ''),
    nullif(left(trim(coalesce(p_payload ->> 'leadSource', '')), 60), ''),
    true,
    now() + make_interval(mins => v_ttl),
    v_key
  ) returning id into v_order;

  insert into public.order_items (
    order_id, product_id, product_name, sku,
    selected_color, selected_size, quantity, unit_price
  )
  select v_order,
         (line ->> 'product_id')::uuid,
         p.name,
         p.sku,
         nullif(left(trim(coalesce(line ->> 'selectedColor', '')), 60), ''),
         nullif(left(trim(coalesce(line ->> 'selectedSize', '')), 60), ''),
         (line ->> 'quantity')::int,
         p.price
  from jsonb_array_elements(v_items) line
  join public.products p on p.id = (line ->> 'product_id')::uuid
  where (line ->> 'quantity')::int between 1 and 50;

  get diagnostics v_inserted = row_count;
  if v_inserted <> jsonb_array_length(v_items) then
    raise exception 'A line in your bag was rejected. Please review the quantities and try again.'
      using errcode = '22023';
  end if;

  return public.herlux_order_payload(v_order);
exception
  when unique_violation then
    -- Concurrent replay of the same submission: the other transaction won the
    -- idempotency_key slot. Its rows are committed by now, so hand back that
    -- order. Anything else (a reference collision) is re-raised.
    if v_key is not null then
      select id into v_existing
      from public.orders
      where idempotency_key = v_key
      limit 1;

      if v_existing is not null then
        return public.herlux_order_payload(v_existing);
      end if;
    end if;
    raise;
end;
$$;

-- ── Releasing holds ─────────────────────────────────────────────────────────

-- Called opportunistically at checkout and whenever the admin opens the orders
-- view, so an abandoned request stops holding stock without needing a scheduler.
create or replace function public.release_expired_herlux_reservations(
  p_limit int default 200
) returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
begin
  select array_agg(id)
    into v_ids
  from (
    select o.id
    from public.orders o
    where o.reservation_active
      and o.reservation_expires_at is not null
      and o.reservation_expires_at <= now()
      and o.status not in ('cancelled', 'delivered')
    order by o.reservation_expires_at
    limit greatest(coalesce(p_limit, 200), 1)
    for update
  ) due;

  if v_ids is null or cardinality(v_ids) = 0 then
    return 0;
  end if;

  update public.products p
     set reserved_quantity = greatest(0, p.reserved_quantity - held.qty),
         updated_at = now()
    from (
      select oi.product_id, sum(oi.quantity)::int as qty
      from public.order_items oi
      where oi.order_id = any (v_ids)
      group by oi.product_id
    ) held
   where p.id = held.product_id;

  -- The lead itself is kept: contact details are worth more than the hold, and
  -- the shop can still confirm the sale against live stock.
  update public.orders
     set reservation_active = false,
         reservation_released_at = now(),
         updated_at = now()
   where id = any (v_ids);

  return cardinality(v_ids);
end;
$$;

-- Admin escape hatch: free the stock for one request without cancelling it.
create or replace function public.release_herlux_reservation(
  p_order_id uuid,
  p_admin_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if not v_order.reservation_active then
    return jsonb_build_object(
      'order_id', p_order_id,
      'reservation_released', false,
      'reason', 'no_active_reservation'
    );
  end if;

  for v_item in
    select oi.product_id, sum(oi.quantity)::int as qty
    from public.order_items oi
    where oi.order_id = p_order_id
    group by oi.product_id
    order by oi.product_id
  loop
    update public.products
       set reserved_quantity = greatest(0, reserved_quantity - v_item.qty),
           updated_at = now()
     where id = v_item.product_id;
  end loop;

  update public.orders
     set reservation_active = false,
         reservation_released_at = now(),
         admin_id = coalesce(p_admin_id, admin_id),
         updated_at = now()
   where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'reservation_released', true
  );
end;
$$;

-- ── Lifecycle: confirm converts a hold into a sale ──────────────────────────

create or replace function public.confirm_herlux_order(
  p_order_id uuid,
  p_admin_id uuid default null,
  p_target_status text default 'confirmed',
  p_payment_status text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_product record;
  v_lines int := 0;
begin
  if p_target_status is null or p_target_status not in
    ('pending', 'confirmed', 'processing', 'ready_for_delivery', 'shipped', 'delivered') then
    raise exception 'Invalid target status' using errcode = '22023';
  end if;

  if p_payment_status is not null and p_payment_status not in
    ('unpaid', 'paid', 'refunded') then
    raise exception 'Invalid payment status' using errcode = '22023';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Cancelled orders cannot be confirmed';
  end if;

  -- An order with no lines used to confirm silently and move no stock, which
  -- is exactly the orphan the old checkout rollback could leave behind.
  select count(*) into v_lines
  from public.order_items
  where order_id = p_order_id;

  if v_lines = 0 then
    raise exception 'This request has no items, so it cannot be confirmed. Cancel it instead.';
  end if;

  if not v_order.stock_deducted then
    for v_item in
      select oi.product_id, oi.product_name, sum(oi.quantity)::int as qty
      from public.order_items oi
      where oi.order_id = p_order_id
      group by oi.product_id, oi.product_name
      order by oi.product_id
    loop
      select id, name, stock_quantity, reserved_quantity
        into v_product
      from public.products
      where id = v_item.product_id
      for update;

      if not found then
        raise exception 'Product "%" no longer exists', v_item.product_name;
      end if;

      if v_order.reservation_active then
        -- Units were already held at checkout: convert the hold into the sale
        -- instead of charging the shelf twice.
        update public.products
           set stock_quantity = greatest(0, stock_quantity - v_item.qty),
               reserved_quantity = greatest(0, reserved_quantity - v_item.qty),
               updated_at = now()
         where id = v_product.id;
      else
        -- No live hold (never reserved, or the hold expired): the shelf has to
        -- cover it now, so refuse when it cannot.
        if v_product.stock_quantity < v_item.qty then
          raise exception 'Insufficient stock for "%". Available: %, needed: %',
            v_product.name, v_product.stock_quantity, v_item.qty;
        end if;

        update public.products
           set stock_quantity = stock_quantity - v_item.qty,
               updated_at = now()
         where id = v_product.id;
      end if;

      insert into public.inventory_movements (
        product_id, quantity, movement_type, reason
      ) values (
        v_product.id,
        -v_item.qty,
        'sale',
        'Confirmed order ' || coalesce(v_order.order_reference, v_order.id::text)
      );
    end loop;
  end if;

  update public.orders
     set status = p_target_status,
         payment_status = coalesce(p_payment_status, payment_status),
         admin_id = coalesce(p_admin_id, admin_id),
         stock_deducted = true,
         stock_deducted_at = coalesce(stock_deducted_at, now()),
         reservation_active = false,
         reservation_released_at = case
           when v_order.reservation_active then now()
           else reservation_released_at
         end,
         updated_at = now()
   where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'status', p_target_status,
    'stock_deducted', true,
    'had_reservation', v_order.reservation_active
  );
end;
$$;

create or replace function public.cancel_herlux_order(
  p_order_id uuid,
  p_admin_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if v_order.status = 'cancelled' then
    return jsonb_build_object(
      'order_id', p_order_id,
      'status', 'cancelled',
      'stock_restored', false
    );
  end if;

  if v_order.stock_deducted then
    for v_item in
      select oi.product_id, sum(oi.quantity)::int as qty
      from public.order_items oi
      where oi.order_id = p_order_id
      group by oi.product_id
      order by oi.product_id
    loop
      update public.products
         set stock_quantity = stock_quantity + v_item.qty,
             updated_at = now()
       where id = v_item.product_id;

      insert into public.inventory_movements (
        product_id, quantity, movement_type, reason
      ) values (
        v_item.product_id,
        v_item.qty,
        'return',
        'Cancelled order ' || coalesce(v_order.order_reference, v_order.id::text)
      );
    end loop;
  elsif v_order.reservation_active then
    -- Never confirmed, so nothing left the shelf: only the hold comes back.
    for v_item in
      select oi.product_id, sum(oi.quantity)::int as qty
      from public.order_items oi
      where oi.order_id = p_order_id
      group by oi.product_id
      order by oi.product_id
    loop
      update public.products
         set reserved_quantity = greatest(0, reserved_quantity - v_item.qty),
             updated_at = now()
       where id = v_item.product_id;
    end loop;
  end if;

  update public.orders
     set status = 'cancelled',
         admin_id = coalesce(p_admin_id, admin_id),
         stock_deducted = false,
         stock_restored_at = case
           when v_order.stock_deducted then now()
           else stock_restored_at
         end,
         reservation_active = false,
         reservation_released_at = case
           when v_order.reservation_active then now()
           else reservation_released_at
         end,
         updated_at = now()
   where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'status', 'cancelled',
    'stock_restored', v_order.stock_deducted,
    'reservation_released', v_order.reservation_active
  );
end;
$$;

-- ── Lock the surface down ───────────────────────────────────────────────────
-- storefront-client.ts and storefront-server.ts are the only entry points that
-- should reach these; a leaked browser bundle must not be able to place or
-- release orders on its own authority.

revoke execute on function public.herlux_available_quantity(uuid) from public;
revoke execute on function public.herlux_order_payload(uuid) from public;
revoke execute on function public.place_herlux_order(jsonb, int) from public;
revoke execute on function public.release_expired_herlux_reservations(int) from public;
revoke execute on function public.release_herlux_reservation(uuid, uuid) from public;
revoke execute on function public.confirm_herlux_order(uuid, uuid, text, text) from public;
revoke execute on function public.cancel_herlux_order(uuid, uuid) from public;

grant execute on function public.herlux_available_quantity(uuid) to service_role;
grant execute on function public.herlux_order_payload(uuid) to service_role;
grant execute on function public.place_herlux_order(jsonb, int) to service_role;
grant execute on function public.release_expired_herlux_reservations(int) to service_role;
grant execute on function public.release_herlux_reservation(uuid, uuid) to service_role;
grant execute on function public.confirm_herlux_order(uuid, uuid, text, text) to service_role;
grant execute on function public.cancel_herlux_order(uuid, uuid) to service_role;
-- Migration: retire the unused product_variants table
--
-- product_variants came from the first schema pass, which planned a per-variant
-- stock model the storefront never adopted. HerLuxBags sells by piece: the
-- admin sets one price and one on-hand count per product, and colour and size
-- travel on the order line as descriptive text
-- (order_items.selected_color / selected_size), snapshotted at request time.
--
-- Nothing in the application reads or writes product_variants. The only traces
-- are a nullable variant_id foreign key on order_items and inventory_movements,
-- which no code path populates, and the RLS policies around them.
--
-- A half-present table is worse than either choice: it invites the next
-- contributor to assume stock is tracked per variant, when a "Low stock" badge,
-- the availability check in catalog.ts, and place_herlux_order all work on the
-- per-product counters. If a real variant model is ever wanted, it should be
-- designed against that machinery rather than revived alongside it.
--
-- OPT-IN AND DESTRUCTIVE: run this only if variants stay out of scope. It drops
-- the table and the two dangling columns. No application data lives in them —
-- but confirm with a read before running, in case rows were inserted by hand in
-- the Supabase table editor:
--
--   select count(*) from public.product_variants;
--   select count(*) from public.order_items where variant_id is not null;
--   select count(*) from public.inventory_movements where variant_id is not null;
--
-- All three should be zero.

-- Constraints first: the table cannot be dropped while these reference it.
alter table public.order_items
  drop constraint if exists order_items_variant_id_fkey;

alter table public.inventory_movements
  drop constraint if exists inventory_movements_variant_id_fkey;

drop index if exists public.idx_inventory_movements_variant_id;
drop index if exists public.idx_product_variants_product_id;

-- Dropping the table also drops its row-level-security policies.
drop table if exists public.product_variants;

alter table public.order_items drop column if exists variant_id;
alter table public.inventory_movements drop column if exists variant_id;
