-- Reis iPhones: estrutura principal do banco de dados
-- Valores monetários são sempre inteiros em centavos (BRL).

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'customer');
create type public.product_condition as enum ('new', 'used');
create type public.conservation_grade as enum ('excellent', 'very_good', 'good');
create type public.order_status as enum (
  'pending',          -- reserva criada, aguardando pagamento presencial
  'confirmed',        -- pagamento recebido
  'ready_for_pickup', -- separado, pronto para retirada
  'shipped',          -- saiu para entrega
  'delivered',        -- entregue / retirado
  'canceled'
);
create type public.payment_status as enum ('pending', 'approved', 'rejected', 'refunded', 'canceled');
create type public.payment_method as enum ('pix_in_store', 'card_in_store', 'cash_in_store', 'mercadopago');
create type public.fulfillment_method as enum ('pickup', 'delivery');
create type public.discount_type as enum ('percent', 'fixed');

-- ---------------------------------------------------------------------------
-- Funções utilitárias
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfis e papéis
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone ~ '^[0-9]{10,13}$'),
  cpf text check (cpf ~ '^[0-9]{11}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  insert into public.user_roles (user_id, role) values (new.id, 'customer');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text check (char_length(description) <= 300),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  model text not null check (char_length(model) between 2 and 80),
  description text not null default '' check (char_length(description) <= 5000),
  specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  art_style text not null default 'standard' check (art_style in ('standard', 'pro', 'air')),
  is_featured boolean not null default false,
  is_new_release boolean not null default false,
  is_on_sale boolean not null default false,
  status text not null default 'draft' check (status in ('active', 'draft')),
  sales_count integer not null default 0 check (sales_count >= 0),
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 170),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index products_sales_idx on public.products (sales_count desc);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique check (char_length(sku) between 3 and 64),
  color_name text not null check (char_length(color_name) between 2 and 40),
  color_hex text not null default '#d1d5db' check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  storage_gb integer not null check (storage_gb > 0),
  condition public.product_condition not null,
  conservation public.conservation_grade,
  battery_health integer check (battery_health between 0 and 100),
  price_cents integer not null check (price_cents > 0),
  promo_price_cents integer check (promo_price_cents > 0),
  stock integer not null default 0 check (stock >= 0),
  warranty_months integer not null default 0 check (warranty_months between 0 and 60),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_below_price check (promo_price_cents is null or promo_price_cents < price_cents),
  constraint used_has_conservation check (
    (condition = 'used' and conservation is not null)
    or (condition = 'new' and conservation is null and battery_health is null)
  ),
  constraint variant_unique unique nulls not distinct (product_id, color_name, storage_gb, condition, conservation)
);
create index variants_product_idx on public.product_variants (product_id);
create index variants_stock_idx on public.product_variants (stock) where is_active;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_name text,
  url text not null check (url ~ '^https?://'),
  storage_path text,
  alt text not null default '' check (char_length(alt) <= 160),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Endereços e carrinho
-- ---------------------------------------------------------------------------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Casa' check (char_length(label) <= 30),
  recipient text not null check (char_length(recipient) between 2 and 120),
  cep text not null check (cep ~ '^[0-9]{8}$'),
  street text not null check (char_length(street) between 2 and 160),
  number text not null check (char_length(number) between 1 and 20),
  complement text check (char_length(complement) <= 80),
  district text not null check (char_length(district) between 2 and 80),
  city text not null check (char_length(city) between 2 and 80),
  state char(2) not null check (state ~ '^[A-Z]{2}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 10),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

-- ---------------------------------------------------------------------------
-- Cupons
-- ---------------------------------------------------------------------------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  description text check (char_length(description) <= 200),
  discount_type public.discount_type not null,
  discount_value integer not null check (discount_value > 0),
  min_subtotal_cents integer not null default 0 check (min_subtotal_cents >= 0),
  max_uses integer check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint percent_range check (discount_type <> 'percent' or discount_value between 1 and 90),
  constraint valid_window check (starts_at is null or ends_at is null or starts_at < ends_at)
);

-- ---------------------------------------------------------------------------
-- Pedidos e pagamentos
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001) unique,
  user_id uuid references auth.users (id) on delete set null,
  status public.order_status not null default 'pending',
  fulfillment_method public.fulfillment_method not null,
  payment_method public.payment_method not null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint total_matches check (total_cents = subtotal_cents - discount_cents + shipping_cents),
  constraint delivery_has_address check (fulfillment_method = 'pickup' or shipping_address is not null)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);

create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  variant_label text not null,
  sku text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity > 0),
  total_cents integer not null check (total_cents >= 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_history_order_idx on public.order_status_history (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null check (provider in ('in_store', 'mercadopago')),
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount_cents integer not null check (amount_cents >= 0),
  provider_payment_id text unique,
  -- Apenas metadados não sensíveis. Dados de cartão NUNCA são armazenados.
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Avaliações e newsletter
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text check (char_length(title) <= 80),
  comment text not null check (char_length(comment) between 10 and 1000),
  author_name text not null check (char_length(author_name) between 2 and 60),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_idx on public.reviews (product_id, created_at desc);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  created_at timestamptz not null default now()
);
