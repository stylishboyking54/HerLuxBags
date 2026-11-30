-- Migration: create orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_profiles(id) on delete set null,
  total_amount numeric(12,2) not null check (total_amount >= 0),
  status varchar not null default 'pending',
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
create index on public.orders (created_at);
