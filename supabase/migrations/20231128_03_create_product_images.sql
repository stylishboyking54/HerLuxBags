-- Migration: create product_images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url varchar not null,
  alt_text varchar,
  sort_order int not null default 0,
  created_at timestamp with time zone not null default now()
);
create index on public.product_images (product_id);
