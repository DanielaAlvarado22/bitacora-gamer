-- Corre este archivo una vez en Supabase: SQL Editor → New query → pegar → Run.

-- Publicaciones del blog: cualquiera las ve, solo tú (con sesión) las creas o borras.
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  author_id uuid not null default auth.uid() references auth.users(id),
  mood text not null,
  game text not null default '',
  body text not null default '',
  image_url text
);
alter table public.posts enable row level security;
create policy "posts visibles para todos" on public.posts for select using (true);
create policy "crear mis posts" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "borrar mis posts" on public.posts for delete to authenticated using (author_id = auth.uid());

-- Progreso de la Pokédex: privado, cada fila solo la ve quien la creó.
create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users(id),
  species_id int not null,
  caught boolean not null default false,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, species_id)
);
alter table public.progress enable row level security;
create policy "solo mi progreso" on public.progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Fotos del blog: lectura pública, subir y borrar solo con sesión.
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
create policy "subir fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "borrar fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and owner = auth.uid());

-- Permisos para que la app pueda usar las tablas (RLS sigue decidiendo qué filas).
grant select on public.posts to anon, authenticated;
grant insert, delete on public.posts to authenticated;
grant select, insert, update, delete on public.progress to authenticated;
