-- Fase 1: Esquema geoespacial nacional para AprovechaYa
-- Soporta cobertura en toda Argentina mediante PostGIS (coordenadas + radio en metros).

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- 1. Perfiles de usuario (datos públicos mínimos + reputación)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  reputation_points integer not null default 0 check (reputation_points >= 0),
  preferred_wallets text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Comercios / Supermercados (poblados dinámicamente vía OpenStreetMap o carga oficial)
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  osm_id text unique, -- Ej: "node/123456789" para deduplicar al importar desde Overpass API
  name text not null check (char_length(name) between 2 and 120),
  chain text, -- Ej: "Carrefour", "Día", "Coto", "ChangoMás", "Autoservicio"
  address text,
  city text,
  province text,
  location extensions.geography(Point, 4326) not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_stores_location_gist on public.stores using gist (location);
create index if not exists idx_stores_chain on public.stores (chain);

-- 3. Catálogo normalizado de productos esenciales
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 140),
  brand text,
  category text not null check (category in (
    'lacteos', 'panificados', 'carnes', 'verduleria',
    'almacen', 'bebidas', 'limpieza', 'perfumeria', 'otros'
  )),
  unit_type text not null check (unit_type in ('unidad', 'kg', 'litro', 'g', 'ml')),
  unit_quantity numeric(10, 3) not null default 1 check (unit_quantity > 0),
  barcode text unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category);

-- 4. Promociones bancarias / billeteras virtuales (Cuenta DNI, MODO, Mercado Pago, etc.)
create table if not exists public.bank_promos (
  id uuid primary key default gen_random_uuid(),
  wallet_name text not null, -- Ej: "Cuenta DNI", "MODO", "Mercado Pago"
  chain text, -- NULL si aplica a comercios de barrio adheridos en general
  discount_percent integer not null check (discount_percent between 1 and 90),
  max_cap_ars numeric(12, 2), -- Tope de reintegro en pesos
  valid_days integer[] not null default '{0,1,2,3,4,5,6}', -- 0=Dom ... 6=Sáb
  description text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Ofertas geolocalizadas en tiempo real
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  brand text,
  category text not null check (category in (
    'lacteos', 'panificados', 'carnes', 'verduleria',
    'almacen', 'bebidas', 'limpieza', 'perfumeria', 'otros'
  )),
  promo_type text not null check (promo_type in (
    'descuento_directo', '2x1', '3x2', '2da_unidad', 'precio_cuidados', 'liquidacion'
  )),
  regular_price_ars numeric(12, 2) check (regular_price_ars is null or regular_price_ars > 0),
  offer_price_ars numeric(12, 2) not null check (offer_price_ars > 0),
  unit_label text not null default 'unidad', -- Ej: "1 L", "500 g", "maple x30"
  effective_unit_price_ars numeric(12, 2) not null check (effective_unit_price_ars > 0),
  image_path text, -- Ruta en Supabase Storage (sin EXIF)
  status text not null default 'active' check (status in ('active', 'expired', 'hidden')),
  upvotes integer not null default 1 check (upvotes >= 0),
  downvotes integer not null default 0 check (downvotes >= 0),
  expires_at timestamptz not null default (now() + interval '48 hours'),
  created_at timestamptz not null default now()
);

create index if not exists idx_offers_store_id on public.offers (store_id);
create index if not exists idx_offers_created_by on public.offers (created_by);
create index if not exists idx_offers_active_expires on public.offers (status, expires_at) where status = 'active';
create index if not exists idx_offers_category_active on public.offers (category) where status = 'active';

-- 6. Votos comunitarios ("Sigue vigente" / "Ya no está")
create table if not exists public.offer_votes (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  unique (offer_id, user_id)
);

create index if not exists idx_offer_votes_offer_id on public.offer_votes (offer_id);

-- 7. Lista de esenciales / Changuito Inteligente del usuario
create table if not exists public.user_shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_name text not null check (char_length(item_name) between 2 and 80),
  category text not null default 'almacen',
  quantity integer not null default 1 check (quantity between 1 and 50),
  checked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_shopping_items_user_id on public.user_shopping_items (user_id);

-- 8. Función RPC geoespacial para buscar ofertas cercanas en cualquier punto del país
create or replace function public.get_nearby_offers(
  user_lat double precision,
  user_lng double precision,
  radius_meters integer default 2000,
  category_filter text default null
)
returns table (
  offer_id uuid,
  title text,
  brand text,
  category text,
  promo_type text,
  regular_price_ars numeric,
  offer_price_ars numeric,
  effective_unit_price_ars numeric,
  unit_label text,
  upvotes integer,
  downvotes integer,
  expires_at timestamptz,
  created_at timestamptz,
  store_id uuid,
  store_name text,
  store_chain text,
  store_address text,
  store_lat double precision,
  store_lng double precision,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    o.id as offer_id,
    o.title,
    o.brand,
    o.category,
    o.promo_type,
    o.regular_price_ars,
    o.offer_price_ars,
    o.effective_unit_price_ars,
    o.unit_label,
    o.upvotes,
    o.downvotes,
    o.expires_at,
    o.created_at,
    s.id as store_id,
    s.name as store_name,
    s.chain as store_chain,
    s.address as store_address,
    s.lat as store_lat,
    s.lng as store_lng,
    extensions.st_distance(
      s.location,
      extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography
    ) as distance_meters
  from public.offers o
  join public.stores s on s.id = o.store_id
  where o.status = 'active'
    and o.expires_at > now()
    and (category_filter is null or o.category = category_filter)
    and extensions.st_dwithin(
      s.location,
      extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography,
      least(greatest(radius_meters, 100), 15000)
    )
  order by distance_meters asc, o.upvotes desc
  limit 100;
$$;

-- 9. Función RPC para buscar comercios cercanos ya cacheados
create or replace function public.get_nearby_stores(
  user_lat double precision,
  user_lng double precision,
  radius_meters integer default 2500
)
returns table (
  id uuid,
  osm_id text,
  name text,
  chain text,
  address text,
  city text,
  province text,
  lat double precision,
  lng double precision,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    s.id,
    s.osm_id,
    s.name,
    s.chain,
    s.address,
    s.city,
    s.province,
    s.lat,
    s.lng,
    extensions.st_distance(
      s.location,
      extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography
    ) as distance_meters
  from public.stores s
  where extensions.st_dwithin(
    s.location,
    extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography,
    least(greatest(radius_meters, 100), 15000)
  )
  order by distance_meters asc
  limit 80;
$$;
