# Bitácora gamer

Mi diario de videojuegos: un feed estilo red social para guardar mis avances (foto, cómo me siento y qué pasó) y una sección privada para llevar el control de la Pokédex de Paldea en **Pokémon Escarlata**.

## Qué hace

**Bitácora (pública)**
- Publicaciones con foto, estado de ánimo, juego y descripción.
- Solo la cuenta administradora puede publicar o borrar.

**Mi progreso (privado)**
- Los 400 Pokémon de la Pokédex de Paldea con sprite, número y tipos.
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
2. En **SQL Editor**, corre el contenido de [`supabase/schema.sql`](supabase/schema.sql).
3. En **Authentication → Users**, crea tu usuario. Después, en **Authentication → Sign In / Providers**, desactiva *Allow new users to sign up* para que nadie más pueda registrarse.
4. Copia `.env.example` como `.env.local` y pon tu URL y anon key (**Project Settings → API**).

### Actualizar los datos de la Pokédex

```bash
npm run data
```

---

Proyecto de fan sin afiliación con Nintendo, Game Freak ni The Pokémon Company. Pokémon y sus nombres son marcas de sus respectivos dueños.
