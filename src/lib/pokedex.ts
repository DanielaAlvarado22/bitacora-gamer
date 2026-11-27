import { SOLO_ESCARLATA, SOLO_PURPURA } from '../data/exclusivos'
import data from '../data/paldea.json'

export type Especie = { id: number; slug: string; name: string; nameEn: string; chain: number }
export type Nodo = { id: number; to: Nodo[] }
export type Entrada = { num: number; id: number; types: string[] }

export const dex = data.dex as Entrada[]
export const especies = data.species as unknown as Record<string, Especie>
export const evoluciones = data.evo as unknown as Record<string, { from: number; how: string }>
const cadenas = data.chains as unknown as Record<string, Nodo>

export const especie = (id: number) => especies[id]

export const sprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`

export const linkWikidex = (id: number) =>
  `https://www.wikidex.net/wiki/${encodeURIComponent(especie(id).name.replace(/ /g, '_'))}`

// Devuelve la ruta de la cadena que pasa por este Pokémon, p. ej. Fuecoco → Crocalor → Skeledirge.
// Si hay ramas (como Eevee) solo muestra la rama de este Pokémon.
export function cadenaDe(id: number): number[] {
  const raiz = cadenas[especie(id).chain]
  const hasta = (n: Nodo, camino: number[]): number[] | null => {
    const c = [...camino, n.id]
    if (n.id === id) {
      let sig = n
      while (sig.to.length === 1) {
        sig = sig.to[0]
        c.push(sig.id)
      }
      return c
    }
    for (const h of n.to) {
      const r = hasta(h, c)
      if (r) return r
    }
    return null
  }
  return hasta(raiz, []) ?? [id]
}

// --- Exclusivos de versión e intercambios ---------------------------------

const escarlata = new Set(SOLO_ESCARLATA)
const purpura = new Set(SOLO_PURPURA)

export function version(id: number): 'escarlata' | 'purpura' | null {
  const n = especie(id).nameEn
  return escarlata.has(n) ? 'escarlata' : purpura.has(n) ? 'purpura' : null
}

// Evoluciona por intercambio según PokéAPI (p. ej. Haunter → Gengar).
export const porIntercambio = (id: number) => !!evoluciones[id]?.how.includes('Intercambio')
