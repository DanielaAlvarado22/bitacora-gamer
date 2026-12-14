# Bitácora gamer

Mi diario de videojuegos: un feed estilo red social para guardar mis avances (foto, cómo me siento y qué pasó) y una sección privada para llevar el control de la Pokédex de varios juegos: **Pokémon Escarlata** (Paldea) y **Pokémon Perla Reluciente** (Sinnoh).

## Qué hace

**Bitácora (pública)**
- Publicaciones con foto, estado de ánimo, juego y descripción.
- Cada persona con cuenta publica con su nombre y color, y solo puede borrar lo suyo.

**Mi progreso (privado)**
- Selector de juego en Mi progreso; cada juego lleva su propio avance. Paldea (400 Pokémon) y Sinnoh (151, o los 493 de la Pokédex Nacional).
- Sprite, número y tipos de cada Pokémon.
- Un toque para marcar capturado, con opción de deshacer. Lo capturado se oculta de "Me faltan".
- De quién evoluciona cada uno y cómo (nivel, objeto, intercambio o método especial), con la cadena completa y si ya tienes la preevolución.
- Nota personal por Pokémon y link a WikiDex para ver dónde encontrarlo.
- Búsqueda por nombre (español o inglés) o número.

## Tecnologías

- React 19 + TypeScript + Vite
- Supabase: autenticación, base de datos Postgres con Row Level Security y almacenamiento de fotos
- [PokéAPI](https://pokeapi.co): los datos se descargan con un script y se guardan como JSON para que la app cargue rápido

## Correrlo en tu compu

```bash
npm install
npm run dev
```

Sin configurar nada corre en **modo demo**: todo se guarda en el navegador.

### Conectar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, corre [`supabase/schema.sql`](supabase/schema.sql) después [`supabase/02-perfiles.sql`](supabase/02-perfiles.sql) y por último [`supabase/03-juegos.sql`](supabase/03-juegos.sql) (progreso por juego).
3. En **Authentication → Users**, crea tu usuario. Después, en **Authentication → Sign In / Providers**, desactiva *Allow new users to sign up* para que nadie más pueda registrarse.
4. Copia `.env.example` como `.env.local` y pon tu URL y anon key (**Project Settings → API**).

### Agregar a otra persona

Como los registros están cerrados, se crea desde Supabase: **Authentication → Users → Add user → Create new user** (con *Auto Confirm User*). La primera vez que entre, la app le pide su nombre y color. Su Pokédex es independiente de la tuya.

### Actualizar los datos de la Pokédex

```bash
npm run data                            # todos los juegos
node scripts/fetch-pokedex.mjs sinnoh   # solo uno
```

Para agregar otro juego: sumarlo en `scripts/fetch-pokedex.mjs`, sus exclusivos en `src/data/exclusivos.ts` y la entrada en `src/lib/juegos.ts`.

---

Proyecto de fan sin afiliación con Nintendo, Game Freak ni The Pokémon Company. Pokémon y sus nombres son marcas de sus respectivos dueños.
