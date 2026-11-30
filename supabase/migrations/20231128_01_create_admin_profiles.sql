-- Migration: create admin_profiles
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  email varchar not null unique,
  name varchar not null,
  role varchar not null default 'admin',
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);
