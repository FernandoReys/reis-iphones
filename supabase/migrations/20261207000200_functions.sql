-- Reis iPhones: regras de negócio executadas no banco (transacionais)

-- ---------------------------------------------------------------------------
-- Cupons
-- ---------------------------------------------------------------------------
create or replace function public.evaluate_coupon(p_code text, p_subtotal_cents integer)
returns table (coupon_id uuid, code text, discount_cents integer, error text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.coupons%rowtype;
  v_discount integer;
begin
  select * into c from public.coupons where public.coupons.code = upper(trim(p_code));
  if not found or not c.is_active then
    return query select null::uuid, null::text, 0, 'Cupom inválido ou inativo.';
    return;
  end if;
  if c.starts_at is not null and now() < c.starts_at then
    return query select null::uuid, null::text, 0, 'Este cupom ainda não está válido.';
    return;
  end if;
  if c.ends_at is not null and now() > c.ends_at then
    return query select null::uuid, null::text, 0, 'Este cupom expirou.';
    return;
  end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then
    return query select null::uuid, null::text, 0, 'Este cupom atingiu o limite de usos.';
    return;
  end if;
  if p_subtotal_cents < c.min_subtotal_cents then
    return query select null::uuid, null::text, 0,
      format('Cupom válido para compras a partir de R$ %s.', to_char(c.min_subtotal_cents / 100.0, 'FM999G999G990D00'));
    return;
  end if;

  if c.discount_type = 'percent' then
    v_discount := floor(p_subtotal_cents * c.discount_value / 100.0);
  else
    v_discount := c.discount_value;
  end if;
  v_discount := least(v_discount, p_subtotal_cents);

  return query select c.id, c.code, v_discount, null::text;
end;
$$;

-- ---------------------------------------------------------------------------
-- Criação de pedido (reserva). Somente o servidor (service_role) executa.
-- Preços, estoque e cupom são recalculados aqui, com bloqueio de linha.
-- ---------------------------------------------------------------------------
create or replace function public.create_order(
  p_user_id uuid,
  p_items jsonb,
  p_coupon_code text,
  p_fulfillment public.fulfillment_method,
  p_payment_method public.payment_method,
  p_shipping_cents integer,
  p_customer jsonb,
  p_address jsonb,
  p_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item record;
  v_order_id uuid;
  v_order_number bigint;
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_coupon_id uuid;
  v_coupon_code text;
  v_coupon_error text;
  v_unit integer;
  v_total integer;
  v_lines integer;
  v_items jsonb;
begin
  if p_user_id is null then
    raise exception 'Usuário obrigatório' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Carrinho vazio' using errcode = 'P0001';
  end if;
  if p_shipping_cents < 0 or (p_fulfillment = 'pickup' and p_shipping_cents <> 0) then
    raise exception 'Frete inválido' using errcode = 'P0001';
  end if;
  if p_fulfillment = 'delivery' and p_address is null then
    raise exception 'Endereço obrigatório para entrega' using errcode = 'P0001';
  end if;

  -- Normaliza os itens (soma linhas repetidas da mesma variação).
  select jsonb_agg(jsonb_build_object('variant_id', s.variant_id, 'quantity', s.quantity)), count(*)
    into v_items, v_lines
    from (
      select (e ->> 'variant_id')::uuid as variant_id, sum((e ->> 'quantity')::int)::int as quantity
      from jsonb_array_elements(p_items) e
      group by 1
    ) s;

  if v_lines > 20 or exists (
    select 1 from jsonb_to_recordset(v_items) as t(variant_id uuid, quantity int)
    where t.quantity < 1 or t.quantity > 10
  ) then
    raise exception 'Quantidade inválida' using errcode = 'P0001';
  end if;

  -- Bloqueia as variações na ordem do id para evitar deadlocks.
  for v_item in
    select v.id, v.stock, v.is_active, v.price_cents, v.promo_price_cents, p.status, t.quantity
    from jsonb_to_recordset(v_items) as t(variant_id uuid, quantity int)
    join public.product_variants v on v.id = t.variant_id
    join public.products p on p.id = v.product_id
    order by v.id
    for update of v
  loop
    if not v_item.is_active or v_item.status <> 'active' then
      raise exception 'Produto indisponível' using errcode = 'P0002';
    end if;
    if v_item.stock < v_item.quantity then
      raise exception 'Estoque insuficiente' using errcode = 'P0003';
    end if;
    v_subtotal := v_subtotal + coalesce(v_item.promo_price_cents, v_item.price_cents) * v_item.quantity;
  end loop;

  if (select count(*) from jsonb_to_recordset(v_items) as t(variant_id uuid, quantity int) join public.product_variants v on v.id = t.variant_id) <> v_lines then
    raise exception 'Produto não encontrado' using errcode = 'P0002';
  end if;

  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    perform 1 from public.coupons where code = upper(trim(p_coupon_code)) for update;
    select e.coupon_id, e.code, e.discount_cents, e.error
      into v_coupon_id, v_coupon_code, v_discount, v_coupon_error
      from public.evaluate_coupon(p_coupon_code, v_subtotal) e;
    if v_coupon_error is not null then
      raise exception '%', v_coupon_error using errcode = 'P0004';
    end if;
    update public.coupons set used_count = used_count + 1 where id = v_coupon_id;
  end if;

  v_total := v_subtotal - v_discount + p_shipping_cents;

  insert into public.orders (
    user_id, status, fulfillment_method, payment_method, subtotal_cents, discount_cents,
    shipping_cents, total_cents, coupon_id, coupon_code, customer_name, customer_email,
    customer_phone, shipping_address, notes
  ) values (
    p_user_id, 'pending', p_fulfillment, p_payment_method, v_subtotal, v_discount,
    p_shipping_cents, v_total, v_coupon_id, v_coupon_code,
    p_customer ->> 'name', p_customer ->> 'email', p_customer ->> 'phone',
    case when p_fulfillment = 'delivery' then p_address else null end,
    nullif(trim(p_notes), '')
  )
  returning id, order_number into v_order_id, v_order_number;

  for v_item in
    select v.id, v.product_id, v.sku, v.color_name, v.storage_gb, v.condition, v.conservation,
           v.price_cents, v.promo_price_cents, p.name, t.quantity
    from jsonb_to_recordset(v_items) as t(variant_id uuid, quantity int)
    join public.product_variants v on v.id = t.variant_id
    join public.products p on p.id = v.product_id
  loop
    v_unit := coalesce(v_item.promo_price_cents, v_item.price_cents);
    insert into public.order_items (
      order_id, product_id, variant_id, product_name, variant_label, sku,
      unit_price_cents, quantity, total_cents
    ) values (
      v_order_id, v_item.product_id, v_item.id, v_item.name,
      concat_ws(' · ', v_item.color_name,
        case when v_item.storage_gb >= 1024 then (v_item.storage_gb / 1024)::text || ' TB' else v_item.storage_gb::text || ' GB' end,
        case when v_item.condition = 'new' then 'Novo' else 'Seminovo' end),
      v_item.sku, v_unit, v_item.quantity, v_unit * v_item.quantity
    );
    update public.product_variants set stock = stock - v_item.quantity where id = v_item.id;
    update public.products set sales_count = sales_count + v_item.quantity where id = v_item.product_id;
  end loop;

  insert into public.order_status_history (order_id, status, note, created_by)
  values (v_order_id, 'pending', 'Reserva criada pelo site.', p_user_id);

  insert into public.payments (order_id, provider, method, status, amount_cents)
  values (
    v_order_id,
    case when p_payment_method = 'mercadopago' then 'mercadopago' else 'in_store' end,
    p_payment_method, 'pending', v_total
  );

  return jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'total_cents', v_total);
end;
$$;

-- ---------------------------------------------------------------------------
-- Cancelamento (uso interno): devolve estoque, cupom e contagem de vendas.
-- ---------------------------------------------------------------------------
create or replace function public._restore_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item record;
  v_coupon uuid;
begin
  for v_item in
    select variant_id, product_id, quantity from public.order_items
    where order_id = p_order_id order by variant_id
  loop
    if v_item.variant_id is not null then
      update public.product_variants set stock = stock + v_item.quantity where id = v_item.variant_id;
    end if;
    if v_item.product_id is not null then
      update public.products set sales_count = greatest(sales_count - v_item.quantity, 0) where id = v_item.product_id;
    end if;
  end loop;
  select coupon_id into v_coupon from public.orders where id = p_order_id;
  if v_coupon is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = v_coupon;
  end if;
  update public.payments set status = 'canceled' where order_id = p_order_id and status = 'pending';
end;
$$;

-- ---------------------------------------------------------------------------
-- Administração de pedidos (verifica is_admin internamente)
-- ---------------------------------------------------------------------------
create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.order_status;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  select status into v_current from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido não encontrado' using errcode = 'P0002';
  end if;
  if v_current in ('canceled', 'delivered') then
    raise exception 'Pedido já finalizado' using errcode = 'P0001';
  end if;
  if v_current = p_status then
    return;
  end if;

  if p_status = 'canceled' then
    perform public._restore_order(p_order_id);
  end if;

  update public.orders set status = p_status where id = p_order_id;
  insert into public.order_status_history (order_id, status, note, created_by)
  values (p_order_id, p_status, nullif(trim(p_note), ''), auth.uid());
end;
$$;

create or replace function public.admin_register_in_store_payment(
  p_order_id uuid,
  p_method public.payment_method
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  if p_method = 'mercadopago' then
    raise exception 'Pagamentos online são confirmados apenas pelo webhook' using errcode = 'P0001';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido não encontrado' using errcode = 'P0002';
  end if;
  if v_order.status <> 'pending' then
    raise exception 'O pedido não está aguardando pagamento' using errcode = 'P0001';
  end if;

  update public.payments set status = 'canceled'
    where order_id = p_order_id and status = 'pending';
  insert into public.payments (order_id, provider, method, status, amount_cents)
    values (p_order_id, 'in_store', p_method, 'approved', v_order.total_cents);

  update public.orders set status = 'confirmed', payment_method = p_method where id = p_order_id;
  insert into public.order_status_history (order_id, status, note, created_by)
  values (p_order_id, 'confirmed', 'Pagamento presencial registrado.', auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Confirmação de pagamento online (Mercado Pago). Somente service_role.
-- Chamado pelo webhook depois de consultar o pagamento na API do provedor.
-- ---------------------------------------------------------------------------
create or replace function public.apply_online_payment(
  p_order_id uuid,
  p_provider_payment_id text,
  p_status public.payment_status,
  p_amount_cents integer,
  p_payload jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    return 'order_not_found';
  end if;

  insert into public.payments (order_id, provider, method, status, amount_cents, provider_payment_id, provider_payload)
  values (p_order_id, 'mercadopago', 'mercadopago', p_status, p_amount_cents, p_provider_payment_id, p_payload)
  on conflict (provider_payment_id) do update
    set status = excluded.status, amount_cents = excluded.amount_cents, provider_payload = excluded.provider_payload;

  if p_status = 'approved' then
    if p_amount_cents <> v_order.total_cents then
      insert into public.order_status_history (order_id, status, note)
      values (p_order_id, v_order.status, 'Pagamento aprovado com valor divergente: revisar manualmente.');
      return 'amount_mismatch';
    end if;
    if v_order.status = 'pending' then
      update public.payments set status = 'canceled'
        where order_id = p_order_id and status = 'pending' and provider_payment_id is null;
      update public.orders set status = 'confirmed' where id = p_order_id;
      insert into public.order_status_history (order_id, status, note)
      values (p_order_id, 'confirmed', 'Pagamento aprovado pelo Mercado Pago.');
    end if;
  end if;
  return 'ok';
end;
$$;

-- ---------------------------------------------------------------------------
-- Dashboard administrativo
-- ---------------------------------------------------------------------------
create or replace function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'revenue_cents', coalesce((select sum(total_cents) from public.orders
      where status in ('confirmed', 'ready_for_pickup', 'shipped', 'delivered')), 0),
    'revenue_month_cents', coalesce((select sum(total_cents) from public.orders
      where status in ('confirmed', 'ready_for_pickup', 'shipped', 'delivered')
      and created_at >= date_trunc('month', now())), 0),
    'sales_count', (select count(*) from public.orders
      where status in ('confirmed', 'ready_for_pickup', 'shipped', 'delivered')),
    'pending_count', (select count(*) from public.orders where status = 'pending'),
    'products_count', (select count(*) from public.products),
    'active_products_count', (select count(*) from public.products where status = 'active'),
    'low_stock', coalesce((select jsonb_agg(x) from (
      select v.id, v.sku, v.stock, p.id as product_id, p.name,
        concat_ws(' · ', v.color_name, v.storage_gb || ' GB',
          case when v.condition = 'new' then 'Novo' else 'Seminovo' end) as label
      from public.product_variants v join public.products p on p.id = v.product_id
      where v.is_active and v.stock <= 2
      order by v.stock, p.name limit 10) x), '[]'::jsonb),
    'top_products', coalesce((select jsonb_agg(x) from (
      select oi.product_id, max(oi.product_name) as name, sum(oi.quantity)::int as quantity,
        sum(oi.total_cents)::bigint as revenue_cents
      from public.order_items oi join public.orders o on o.id = oi.order_id
      where o.status in ('confirmed', 'ready_for_pickup', 'shipped', 'delivered')
      group by oi.product_id order by 3 desc limit 5) x), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Avaliações: só quem comprou e recebeu o produto pode avaliar.
-- ---------------------------------------------------------------------------
create or replace function public.has_purchased(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = p_product_id
      and o.user_id = auth.uid()
      and o.status in ('confirmed', 'ready_for_pickup', 'shipped', 'delivered')
  );
$$;

-- ---------------------------------------------------------------------------
-- Permissões de execução
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.has_purchased(uuid) to authenticated;
grant execute on function public.admin_update_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.admin_register_in_store_payment(uuid, public.payment_method) to authenticated;
grant execute on function public.admin_dashboard() to authenticated;

grant execute on function public.create_order(uuid, jsonb, text, public.fulfillment_method, public.payment_method, integer, jsonb, jsonb, text) to service_role;
grant execute on function public.apply_online_payment(uuid, text, public.payment_status, integer, jsonb) to service_role;
grant execute on function public.evaluate_coupon(text, integer) to service_role;

alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
