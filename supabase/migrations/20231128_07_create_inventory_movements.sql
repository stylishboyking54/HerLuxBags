-- Migration: create inventory_movements
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  quantity int not null,
  movement_type varchar not null,
  reason text,
  created_at timestamp with time zone not null default now()
);
create index on public.inventory_movements (product_id);
create index on public.inventory_movements (variant_id);
