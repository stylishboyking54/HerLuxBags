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