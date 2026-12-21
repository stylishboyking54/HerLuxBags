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