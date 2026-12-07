-- Reis iPhones: Row Level Security e Storage
-- Regra geral: o navegador usa a chave anon + sessão do usuário. Tudo o que é
-- sensível (criar pedidos, confirmar pagamentos) roda no servidor com service_role.

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Perfis --------------------------------------------------------------------
create policy "perfil: dono ou admin lê" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "perfil: dono atualiza" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Papéis: somente leitura. Promover administradores é feito no SQL Editor.
create policy "papéis: dono ou admin lê" on public.user_roles
  for select using (user_id = auth.uid() or public.is_admin());

-- Catálogo (leitura pública do que está ativo; escrita só admin) ------------
create policy "categorias: leitura pública" on public.categories
  for select using (true);
create policy "categorias: admin escreve" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "produtos: leitura pública dos ativos" on public.products
  for select using (status = 'active' or public.is_admin());
create policy "produtos: admin escreve" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

create policy "variações: leitura pública dos ativos" on public.product_variants
  for select using (
    public.is_admin()
    or (is_active and exists (
      select 1 from public.products p where p.id = product_id and p.status = 'active'))
  );
create policy "variações: admin escreve" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());

create policy "imagens: leitura pública" on public.product_images
  for select using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.status = 'active')
  );
create policy "imagens: admin escreve" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

-- Endereços e carrinho (somente o dono) -------------------------------------
create policy "endereços: dono" on public.addresses
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "carrinho: dono" on public.carts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "itens do carrinho: dono" on public.cart_items
  for all using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- Cupons (somente admin; validação pública passa pelo servidor) --------------
create policy "cupons: admin" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

-- Pedidos: cliente só lê os próprios; ninguém escreve direto pelo navegador --
create policy "pedidos: dono ou admin lê" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

create policy "itens do pedido: dono ou admin lê" on public.order_items
  for select using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "histórico: dono ou admin lê" on public.order_status_history
  for select using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "pagamentos: dono ou admin lê" on public.payments
  for select using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- Avaliações ------------------------------------------------------------------
create policy "avaliações: leitura pública das publicadas" on public.reviews
  for select using (is_published or user_id = auth.uid() or public.is_admin());
create policy "avaliações: comprador cria a sua" on public.reviews
  for insert with check (user_id = auth.uid() and public.has_purchased(product_id));
create policy "avaliações: dono edita a sua" on public.reviews
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "avaliações: dono ou admin exclui" on public.reviews
  for delete using (user_id = auth.uid() or public.is_admin());

-- Newsletter: inscrição pública, leitura só admin ----------------------------
create policy "newsletter: qualquer um se inscreve" on public.newsletter_subscribers
  for insert with check (true);
create policy "newsletter: admin lê" on public.newsletter_subscribers
  for select using (public.is_admin());

-- Proteção extra de colunas: clientes nunca alteram estes campos -------------
revoke update on public.reviews from anon, authenticated;
grant update (rating, title, comment) on public.reviews to authenticated;
revoke insert, update, delete on public.orders, public.order_items, public.order_status_history, public.payments from anon, authenticated;
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, cpf) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: imagens de produtos (leitura pública, escrita só admin)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "imagens de produto: leitura pública" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "imagens de produto: admin envia" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy "imagens de produto: admin atualiza" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());
create policy "imagens de produto: admin exclui" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());
