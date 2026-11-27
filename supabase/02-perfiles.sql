-- Perfiles para que varias personas publiquen en la bitácora con su nombre.
-- Córrelo una vez en Supabase (SQL Editor → New query → pegar → Run), después de schema.sql.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null default 'pink',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "perfiles visibles para todos" on public.profiles for select using (true);
create policy "crear mi perfil" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "editar mi perfil" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

-- Si ya hay publicaciones, quien las escribió queda con un perfil para que no se rompan.
-- (El nombre se puede cambiar desde la app.)
insert into public.profiles (id, name)
select distinct author_id, 'Daniela' from public.posts
on conflict (id) do nothing;

-- Une cada publicación con el perfil de quien la escribió.
alter table public.posts
  add constraint posts_author_id_profiles_fkey foreign key (author_id) references public.profiles(id);
