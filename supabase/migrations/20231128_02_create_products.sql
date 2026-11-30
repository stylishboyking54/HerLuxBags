-- Migration: create products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name varchar not null,
  description text,
  category varchar,
  price numeric(12,2) not null check (price >= 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  sku varchar not null unique,
  colors jsonb default '[]'::jsonb,
  sizes jsonb default '[]'::jsonb,
  published boolean not null default false,
  featured boolean not null default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
create index on public.products (published);
create index on public.products (category);
