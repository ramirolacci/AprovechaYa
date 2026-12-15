-- Fase 1: Seguridad Row Level Security (RLS) y Storage
-- Regla estricta: ninguna tabla expuesta sin RLS ni políticas con auth.role() deprecado.

alter table public.user_profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.bank_promos enable row level security;
alter table public.offers enable row level security;
alter table public.offer_votes enable row level security;
alter table public.user_shopping_items enable row level security;

-- user_profiles: lectura pública de nombre/reputación; escritura solo del dueño
create policy "Perfiles visibles para lectura"
  on public.user_profiles for select
  to anon, authenticated
  using (true);

create policy "Usuario crea su propio perfil"
  on public.user_profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Usuario edita solo su perfil"
  on public.user_profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- stores: lectura pública; creación autenticada (o vía Edge Function para OSM)
create policy "Comercios visibles para todos"
  on public.stores for select
  to anon, authenticated
  using (true);

create policy "Usuarios autenticados pueden registrar comercios"
  on public.stores for insert
  to authenticated
  with check (true);

-- products: lectura pública; creación autenticada
create policy "Productos visibles para todos"
  on public.products for select
  to anon, authenticated
  using (true);

create policy "Usuarios autenticados pueden sugerir productos"
  on public.products for insert
  to authenticated
  with check (true);

-- bank_promos: lectura pública de promos activas
create policy "Promos bancarias visibles para todos"
  on public.bank_promos for select
  to anon, authenticated
  using (active = true);

-- offers: lectura pública de ofertas activas; creación/edición solo del creador
create policy "Ofertas activas visibles para todos"
  on public.offers for select
  to anon, authenticated
  using (status = 'active');

create policy "Usuario autenticado publica oferta propia"
  on public.offers for insert
  to authenticated
  with check ((select auth.uid()) = created_by);

create policy "Creador puede actualizar su oferta"
  on public.offers for update
  to authenticated
  using ((select auth.uid()) = created_by)
  with check ((select auth.uid()) = created_by);

-- offer_votes: lectura pública; cada usuario gestiona solo su voto
create policy "Votos visibles para conteo"
  on public.offer_votes for select
  to anon, authenticated
  using (true);

create policy "Usuario emite su voto"
  on public.offer_votes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Usuario actualiza su voto"
  on public.offer_votes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuario elimina su voto"
  on public.offer_votes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- user_shopping_items: estrictamente privado por usuario (BOLA/IDOR protection)
create policy "Usuario ve solo su changuito"
  on public.user_shopping_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Usuario agrega a su changuito"
  on public.user_shopping_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Usuario edita su changuito"
  on public.user_shopping_items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuario borra items de su changuito"
  on public.user_shopping_items for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Bucket de Storage para fotos de carteles/tickets (máx 2 MB, solo imágenes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'offer-images',
  'offer-images',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Imágenes de ofertas visibles públicamente"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'offer-images');

create policy "Usuarios autenticados suben imágenes a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'offer-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
