-- Migration: extend schema for storefront slugs, checkout orders, admin linkage, and storage

-- 1. Admin profile enhancements
alter table public.admin_profiles
  add column if not exists auth_user_id uuid unique,
  add column if not exists is_active boolean not null default true;

create or replace function public.is_admin() returns boolean as $$
  select exists (
    select 1 from public.admin_profiles
    where is_active = true
      and (id = auth.uid() or auth_user_id = auth.uid())
  );
$$ language sql stable security definer;

-- Prevent non-admin read/write on admin_profiles
drop policy if exists "admin full access on admin_profiles" on public.admin_profiles;
create policy "admin full access on admin_profiles"
  on public.admin_profiles
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Product storefront metadata columns
alter table public.products
  add column if not exists slug varchar unique,
  add column if not exists subtitle varchar,
  add column if not exists compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  add column if not exists badge varchar,
  add column if not exists material varchar,
  add column if not exists dimensions varchar,
  add column if not exists hardware varchar,
  add column if not exists is_new_arrival boolean not null default false;

create index if not exists idx_products_slug on public.products (slug);
create index if not exists idx_products_featured on public.products (featured) where published = true;

-- 3. Order checkout & delivery columns
alter table public.orders
  add column if not exists order_reference varchar unique,
  add column if not exists customer_name varchar,
  add column if not exists whatsapp_number varchar,
  add column if not exists delivery_address text,
  add column if not exists city varchar,
  add column if not exists region varchar,
  add column if not exists delivery_method varchar,
  add column if not exists delivery_instructions text,
  add column if not exists subtotal_amount numeric(12,2) not null default 0 check (subtotal_amount >= 0),
  add column if not exists delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  add column if not exists payment_status varchar not null default 'unpaid',
  add column if not exists whatsapp_message text;

create index if not exists idx_orders_reference on public.orders (order_reference);
create index if not exists idx_orders_status on public.orders (status);

-- 4. Order items variant snapshot columns
alter table public.order_items
  add column if not exists selected_color varchar,
  add column if not exists selected_size varchar;

-- 5. Business settings defaults for HerLuxBags (Ghana)
alter table public.business_settings
  alter column currency set default 'GHS';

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

-- 6. Storage bucket for product images (public read, admin-only write via API/service role)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');
