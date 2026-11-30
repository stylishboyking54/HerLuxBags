-- Migration: create business_settings (single-row table)
create table if not exists public.business_settings (
  id uuid primary key default gen_random_uuid(),
  site_name varchar not null,
  tagline varchar,
  address varchar,
  phone varchar,
  email varchar,
  currency varchar not null default 'USD',
  meta jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
