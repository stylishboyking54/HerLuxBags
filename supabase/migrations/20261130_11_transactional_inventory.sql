-- Migration: transactional order confirmation, stock deduction, and cancellation restoration

alter table public.orders
  add column if not exists stock_deducted boolean not null default false,
  add column if not exists stock_deducted_at timestamp with time zone,
  add column if not exists stock_restored_at timestamp with time zone;

-- Atomic order confirmation & stock deduction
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
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Cancelled orders cannot be confirmed';
  end if;

  -- Deduct stock only once when transitioning from non-deducted state
  if not v_order.stock_deducted then
    for v_item in
      select oi.product_id, oi.product_name, sum(oi.quantity)::int as qty
      from public.order_items oi
      where oi.order_id = p_order_id
      group by oi.product_id, oi.product_name
      order by oi.product_id
    loop
      select id, name, stock_quantity into v_product
      from public.products
      where id = v_item.product_id
      for update;

      if not found then
        raise exception 'Product "%" no longer exists', v_item.product_name;
      end if;

      if v_product.stock_quantity < v_item.qty then
        raise exception 'Insufficient stock for "%". Available: %, needed: %',
          v_product.name, v_product.stock_quantity, v_item.qty;
      end if;

      update public.products
      set stock_quantity = stock_quantity - v_item.qty,
          updated_at = now()
      where id = v_product.id;

      insert into public.inventory_movements (
        product_id,
        quantity,
        movement_type,
        reason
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
      updated_at = now()
  where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'status', p_target_status,
    'stock_deducted', true
  );
end;
$$;

-- Atomic order cancellation & stock restoration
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
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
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
        product_id,
        quantity,
        movement_type,
        reason
      ) values (
        v_item.product_id,
        v_item.qty,
        'return',
        'Cancelled order ' || coalesce(v_order.order_reference, v_order.id::text)
      );
    end loop;
  end if;

  update public.orders
  set status = 'cancelled',
      admin_id = coalesce(p_admin_id, admin_id),
      stock_deducted = false,
      stock_restored_at = case when v_order.stock_deducted then now() else stock_restored_at end,
      updated_at = now()
  where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'status', 'cancelled',
    'stock_restored', v_order.stock_deducted
  );
end;
$$;
