-- Progreso por juego: ahora puedes llevar la Pokédex de más de un juego.
-- Córrelo una vez en Supabase (SQL Editor -> New query -> pegar -> Run).
-- Lo que ya tenías registrado queda asignado a Escarlata.

alter table public.progress add column if not exists game text not null default 'escarlata';

-- La llave primaria pasa de (usuario, pokémon) a (usuario, juego, pokémon).
alter table public.progress drop constraint if exists progress_pkey;
alter table public.progress add primary key (user_id, game, species_id);
