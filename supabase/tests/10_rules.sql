-- Testes de regras de negócio e RLS. Falha (ERROR) se alguma verificação não passar.
\set ON_ERROR_STOP 1
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@teste.local', '{"full_name":"Admin Teste"}'),
  ('00000000-0000-0000-0000-00000000000b', 'cliente1@teste.local', '{"full_name":"Cliente Um"}'),
  ('00000000-0000-0000-0000-00000000000c', 'cliente2@teste.local', '{"full_name":"Cliente Dois"}');
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000a', 'admin');
insert into public.coupons (code, discount_type, discount_value, max_uses) values ('BEMVINDO5', 'percent', 5, 1);

create temp table t_ctx as
  select id as variant_id, stock, coalesce(promo_price_cents, price_cents) as unit
  from public.product_variants where stock >= 2 order by sku limit 1;
grant select on t_ctx to authenticated, service_role;

-- 1) Pedido criado pelo servidor recalcula preço, aplica cupom e baixa estoque
set local role service_role;
create temp table t_order as select public.create_order(
  '00000000-0000-0000-0000-00000000000b',
  jsonb_build_array(jsonb_build_object('variant_id', (select variant_id from t_ctx), 'quantity', 2)),
  'bemvindo5', 'pickup', 'pix_in_store', 0,
  '{"name":"Cliente Um","email":"cliente1@teste.local","phone":"11999999999"}', null, null) as r;
reset role;
grant select on t_order to authenticated;

do $$
declare o public.orders%rowtype; c record;
begin
  select * into c from t_ctx;
  select * into o from public.orders where id = ((select r from t_order) ->> 'order_id')::uuid;
  assert o.subtotal_cents = c.unit * 2, 'subtotal recalculado';
  assert o.discount_cents = floor(c.unit * 2 * 0.05), 'desconto do cupom';
  assert o.total_cents = o.subtotal_cents - o.discount_cents, 'total';
  assert (select stock from public.product_variants where id = c.variant_id) = c.stock - 2, 'estoque baixado';
  assert (select used_count from public.coupons where code = 'BEMVINDO5') = 1, 'uso do cupom';
end $$;

-- 2) Cupom esgotado e estoque insuficiente são rejeitados
set local role service_role;
do $$ begin
  perform public.create_order('00000000-0000-0000-0000-00000000000c',
    jsonb_build_array(jsonb_build_object('variant_id', (select variant_id from t_ctx), 'quantity', 1)),
    'BEMVINDO5', 'pickup', 'pix_in_store', 0, '{"name":"C","email":"c@t.local","phone":"11999999999"}', null, null);
  raise exception 'deveria falhar: cupom esgotado';
exception when sqlstate 'P0004' then null; end $$;
do $$ begin
  perform public.create_order('00000000-0000-0000-0000-00000000000c',
    jsonb_build_array(jsonb_build_object('variant_id', (select variant_id from t_ctx), 'quantity', 10)),
    null, 'pickup', 'pix_in_store', 0, '{"name":"C","email":"c@t.local","phone":"11999999999"}', null, null);
  raise exception 'deveria falhar: estoque';
exception when sqlstate 'P0003' then null; end $$;
do $$ begin
  perform public.create_order('00000000-0000-0000-0000-00000000000c',
    jsonb_build_array(jsonb_build_object('variant_id', (select variant_id from t_ctx), 'quantity', 1)),
    null, 'pickup', 'pix_in_store', 500, '{"name":"C","email":"c@t.local","phone":"11999999999"}', null, null);
  raise exception 'deveria falhar: frete em retirada';
exception when sqlstate 'P0001' then null; end $$;
reset role;

-- 3) RLS: cliente 2 não vê pedido do cliente 1; cliente não cria pedido nem altera preço
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  assert (select count(*) from public.orders) = 0, 'cliente 2 não vê pedidos alheios';
  assert (select count(*) from public.payments) = 0, 'cliente 2 não vê pagamentos alheios';
  assert (select count(*) from public.coupons) = 0, 'cliente não lista cupons';
end $$;
do $$ begin
  update public.product_variants set price_cents = 1 where id = (select variant_id from t_ctx);
  assert not found, 'cliente não altera preço';
end $$;
do $$ begin
  insert into public.orders (user_id, fulfillment_method, payment_method, subtotal_cents, total_cents, customer_name, customer_email, customer_phone)
  values (auth.uid(), 'pickup', 'pix_in_store', 1, 1, 'x', 'x@x.x', '11999999999');
  raise exception 'deveria falhar: insert direto em orders';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.create_order(auth.uid(), '[]', null, 'pickup', 'pix_in_store', 0, '{}', null, null);
  raise exception 'deveria falhar: create_order pelo navegador';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_update_order_status(((select r from t_order) ->> 'order_id')::uuid, 'canceled', null);
  raise exception 'deveria falhar: cliente não é admin';
exception when insufficient_privilege then null; end $$;

set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  assert (select count(*) from public.orders) = 1, 'cliente 1 vê o próprio pedido';
  assert (select count(*) from public.order_items) = 1, 'cliente 1 vê itens';
  assert not public.is_admin(), 'cliente não é admin';
end $$;

-- 4) Admin registra pagamento presencial e depois cancela: estoque volta
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$
declare v_id uuid := ((select r from t_order) ->> 'order_id')::uuid; c record;
begin
  select * into c from t_ctx;
  assert public.is_admin(), 'admin reconhecido';
  perform public.admin_register_in_store_payment(v_id, 'card_in_store');
  assert (select status from public.orders where id = v_id) = 'confirmed', 'pedido confirmado';
  assert (select count(*) from public.payments where order_id = v_id and status = 'approved') = 1, 'pagamento aprovado';
  assert (public.admin_dashboard() ->> 'sales_count')::int = 1, 'dashboard conta venda';
  perform public.admin_update_order_status(v_id, 'canceled', 'teste');
  assert (select stock from public.product_variants where id = c.variant_id) = c.stock, 'estoque devolvido';
  assert (select used_count from public.coupons where code = 'BEMVINDO5') = 0, 'cupom devolvido';
end $$;
reset role;

-- 5) Pagamento online com valor divergente não confirma o pedido
set local role service_role;
create temp table t_order2 as select public.create_order(
  '00000000-0000-0000-0000-00000000000c',
  jsonb_build_array(jsonb_build_object('variant_id', (select variant_id from t_ctx), 'quantity', 1)),
  null, 'pickup', 'mercadopago', 0, '{"name":"C","email":"c@t.local","phone":"11999999999"}', null, null) as r;
do $$
declare v_id uuid := ((select r from t_order2) ->> 'order_id')::uuid; v_total int := ((select r from t_order2) ->> 'total_cents')::int;
begin
  assert public.apply_online_payment(v_id, 'mp-1', 'approved', v_total - 100, '{}') = 'amount_mismatch', 'valor divergente';
  assert (select status from public.orders where id = v_id) = 'pending', 'continua pendente';
  assert public.apply_online_payment(v_id, 'mp-2', 'approved', v_total, '{}') = 'ok', 'aprovado';
  assert (select status from public.orders where id = v_id) = 'confirmed', 'confirmado pelo webhook';
end $$;
reset role;

rollback;
\echo 'OK: todos os testes de banco passaram'
