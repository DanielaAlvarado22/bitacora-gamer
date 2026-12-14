// Juegos que se pueden seguir en "Mi progreso". Para agregar otro: descargar sus datos en
// scripts/fetch-pokedex.mjs, sus exclusivos en src/data/exclusivos.ts y sumarlo aquí.

export type Version = { id: string; nombre: string; corto: string; icono: string; color: string }
export type Lista = { id: string; nombre: string }

export type Juego = {
  id: string
  nombre: string // cómo se llama en el selector
  completo: string // cómo se escribe en las publicaciones
  region: string
  datos: string // archivo en src/data y clave en EXCLUSIVOS
  versiones: [Version, Version] // [a, b], en el orden de EXCLUSIVOS
  listas: Lista[] // la primera es la Pokédex regional
}

export const JUEGOS: Juego[] = [
  {
    id: 'escarlata',
    nombre: 'Escarlata',
    completo: 'Pokémon Escarlata',
    region: 'Paldea',
    datos: 'paldea',
    versiones: [
      { id: 'escarlata', nombre: 'Escarlata', corto: 'Escarlata', icono: 'ti-flame', color: '#c0392b' },
      { id: 'purpura', nombre: 'Púrpura', corto: 'Púrpura', icono: 'ti-sparkles', color: '#6b3fa0' },
    ],
    listas: [{ id: 'paldea', nombre: 'Paldea' }],
  },
  {
    id: 'perla',
    nombre: 'Perla Reluciente',
    completo: 'Pokémon Perla Reluciente',
    region: 'Sinnoh',
    datos: 'sinnoh',
    versiones: [
      { id: 'diamante', nombre: 'Diamante Brillante', corto: 'Diamante', icono: 'ti-diamond', color: '#2f7fb8' },
      { id: 'perla', nombre: 'Perla Reluciente', corto: 'Perla', icono: 'ti-circle-dot', color: '#c0587c' },
    ],
    listas: [
      { id: 'sinnoh', nombre: 'Sinnoh' },
      { id: 'nacional', nombre: 'Nacional' },
    ],
  },
]

export const juegoPorId = (id: string | null | undefined) => JUEGOS.find((j) => j.id === id) ?? JUEGOS[0]

const CLAVE = 'bg:juego'

// El juego que estabas viendo se recuerda en este dispositivo.
export function juegoGuardado(): Juego {
  try {
    return juegoPorId(localStorage.getItem(CLAVE))
  } catch {
    return JUEGOS[0]
  }
}

export function recordarJuego(id: string) {
  try {
    localStorage.setItem(CLAVE, id)
  } catch {
    /* sin almacenamiento: simplemente no se recuerda */
  }
}
