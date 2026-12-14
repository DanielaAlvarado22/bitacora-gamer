import paldea from '../data/paldea.json'
import sinnoh from '../data/sinnoh.json'
import { EXCLUSIVOS } from '../data/exclusivos'
import { juegoPorId, type Juego } from './juegos'

export type Especie = { id: number; slug: string; name: string; nameEn: string; chain: number }
export type Nodo = { id: number; to: Nodo[] }
export type Entrada = { num: number; id: number; types: string[] }
export type Evolucion = { from: number; how: string }

type Crudo = {
  listas: Record<string, { num: number; id: number }[]>
  tipos: Record<string, string[]>
  species: Record<string, Especie>
  evo: Record<string, Evolucion>
  chains: Record<string, Nodo>
}
const ARCHIVOS: Record<string, Crudo> = { paldea: paldea as unknown as Crudo, sinnoh: sinnoh as unknown as Crudo }

export const sprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`

// Todo lo que la app necesita saber de un juego, ya listo para consultar.
export type Datos = {
  entradas: (lista: string) => Entrada[]
  especie: (id: number) => Especie
  evolucion: (id: number) => Evolucion | undefined
  cadenaDe: (id: number) => number[]
  // 0 = exclusivo de la primera versión, 1 = de la segunda, null = de ambas
  version: (id: number) => 0 | 1 | null
  porIntercambio: (id: number) => boolean
  linkWikidex: (id: number) => string
}

const memo = new Map<string, Datos>()

export function datosDe(juego: Juego | string): Datos {
  const j = typeof juego === 'string' ? juegoPorId(juego) : juego
  const hecho = memo.get(j.id)
  if (hecho) return hecho

  const d = ARCHIVOS[j.datos]
  const especie = (id: number) => d.species[id]
  const a = new Set(EXCLUSIVOS[j.datos].a)
  const b = new Set(EXCLUSIVOS[j.datos].b)

  // Devuelve la ruta de la cadena que pasa por este Pokémon, p. ej. Fuecoco → Crocalor → Skeledirge.
  // Si hay ramas (como Eevee) solo muestra la rama de este Pokémon.
  function cadenaDe(id: number): number[] {
    const raiz = d.chains[especie(id).chain]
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

  const listas = new Map<string, Entrada[]>()
  const hecho2: Datos = {
    entradas: (lista) => {
      let e = listas.get(lista)
      if (!e) {
        e = (d.listas[lista] ?? []).map((x) => ({ ...x, types: d.tipos[x.id] ?? [] }))
        listas.set(lista, e)
      }
      return e
    },
    especie,
    evolucion: (id) => d.evo[id],
    cadenaDe,
    version: (id) => {
      const n = especie(id).nameEn
      return a.has(n) ? 0 : b.has(n) ? 1 : null
    },
    porIntercambio: (id) => !!d.evo[id]?.how.includes('Intercambio'),
    linkWikidex: (id) => `https://www.wikidex.net/wiki/${encodeURIComponent(especie(id).name.replace(/ /g, '_'))}`,
  }
  memo.set(j.id, hecho2)
  return hecho2
}
