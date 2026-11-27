// Descarga la Pokédex de Paldea desde PokéAPI y la guarda en src/data/paldea.json.
// Se corre una sola vez (npm run data) para que la app cargue rápido y no
// haga cientos de peticiones cada vez que se abre.
import { writeFile, mkdir } from 'node:fs/promises'

const API = 'https://pokeapi.co/api/v2'
const cache = new Map()

async function get(url) {
  if (!url.startsWith('http')) url = `${API}/${url}`
  if (cache.has(url)) return cache.get(url)
  const p = (async () => {
    for (let i = 0; i < 4; i++) {
      const res = await fetch(url)
      if (res.ok) return res.json()
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)))
    }
    throw new Error(`No se pudo descargar ${url}`)
  })()
  cache.set(url, p)
  return p
}

async function pool(items, size, fn) {
  const out = []
  let i = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const idx = i++
        out[idx] = await fn(items[idx])
      }
    }),
  )
  return out
}

const idFromUrl = (url) => Number(url.split('/').filter(Boolean).pop())
const es = (names, fallback) => names.find((n) => n.language.name === 'es')?.name ?? fallback

async function esName(resourceUrl, fallback) {
  const r = await get(resourceUrl)
  return es(r.names ?? [], fallback)
}

const TIME = { day: 'de día', night: 'de noche', dusk: 'al atardecer' }

async function describe(d) {
  const parts = []
  const t = d.trigger.name
  if (t === 'level-up') parts.push(d.min_level ? `Nivel ${d.min_level}` : 'Subir de nivel')
  else if (t === 'trade') parts.push('Intercambio')
  else if (t === 'use-item') parts.push(`Usar ${await esName(d.item.url, d.item.name)}`)
  else if (t === 'shed') parts.push('Nivel 20 con espacio libre en el equipo')
  else if (t === 'spin') parts.push('Girar con un dulce equipado')
  else if (t === 'three-critical-hits') parts.push('3 golpes críticos en un combate')
  else if (t === 'take-damage') parts.push('Recibir daño y pasar bajo un arco')
  else if (t === 'agile-style-move') parts.push('Usar un movimiento en estilo rápido')
  else if (t === 'strong-style-move') parts.push('Usar un movimiento en estilo fuerte')
  else if (t === 'recoil-damage') parts.push('Recibir daño de retroceso')
  else if (t === 'use-move') parts.push('Usar un movimiento varias veces')
  else parts.push('Método especial')

  if (d.held_item) parts.push(`con ${await esName(d.held_item.url, d.held_item.name)} equipado`)
  if (d.known_move) parts.push(`conociendo ${await esName(d.known_move.url, d.known_move.name)}`)
  if (d.known_move_type) parts.push(`conociendo un movimiento tipo ${await esName(d.known_move_type.url, d.known_move_type.name)}`)
  if (d.min_happiness) parts.push('con amistad alta')
  if (d.min_affection) parts.push('con mucho afecto')
  if (d.min_beauty) parts.push('con belleza alta')
  if (d.time_of_day && TIME[d.time_of_day]) parts.push(TIME[d.time_of_day])
  if (d.gender === 1) parts.push('(hembra)')
  if (d.gender === 2) parts.push('(macho)')
  if (d.needs_overworld_rain) parts.push('mientras llueve')
  if (d.turn_upside_down) parts.push('con la consola al revés')
  if (d.party_species) parts.push(`con ${await esName(d.party_species.url, d.party_species.name)} en el equipo`)
  if (d.trade_species) parts.push(`por ${await esName(d.trade_species.url, d.trade_species.name)}`)
  if (d.relative_physical_stats === 1) parts.push('(Ataque > Defensa)')
  if (d.relative_physical_stats === -1) parts.push('(Ataque < Defensa)')
  if (d.relative_physical_stats === 0) parts.push('(Ataque = Defensa)')
  return parts.join(' ')
}

console.log('Descargando la Pokédex de Paldea…')
const dex = await get('pokedex/paldea')
const entries = dex.pokemon_entries.map((e) => ({
  num: e.entry_number,
  id: idFromUrl(e.pokemon_species.url),
}))

const types = {}
for (const t of (await get('type?limit=30')).results) types[t.name] = await esName(t.url, t.name)

const species = {}
const chainIds = new Set()
async function loadSpecies(id) {
  if (species[id]) return species[id]
  const s = await get(`pokemon-species/${id}`)
  const enName = s.names.find((n) => n.language.name === 'en')?.name ?? s.name
  species[id] = { id, slug: s.name, name: es(s.names, enName), nameEn: enName, chain: idFromUrl(s.evolution_chain.url) }
  chainIds.add(species[id].chain)
  return species[id]
}

console.log(`Descargando ${entries.length} especies…`)
const dexOut = await pool(entries, 12, async ({ num, id }) => {
  await loadSpecies(id)
  const p = await get(`pokemon/${id}`)
  return { num, id, types: p.types.map((t) => types[t.type.name]) }
})

console.log(`Descargando ${chainIds.size} cadenas evolutivas…`)
const chains = {}
const evo = {}
await pool([...chainIds], 12, async (cid) => {
  const c = await get(`evolution-chain/${cid}`)
  async function walk(node, fromId) {
    const id = idFromUrl(node.species.url)
    await loadSpecies(id)
    if (fromId) {
      // Las evoluciones por ubicación son de juegos viejos: si hay otra opción, se descartan.
      let details = node.evolution_details
      const sinLugar = details.filter((d) => !d.location)
      if (sinLugar.length) details = sinLugar
      const textos = [...new Set(await Promise.all(details.map(describe)))]
      evo[id] = { from: fromId, how: textos.join(' o ') || 'Método especial' }
    }
    return { id, to: await Promise.all(node.evolves_to.map((n) => walk(n, id))) }
  }
  chains[cid] = await walk(c.chain, null)
})

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true })
await writeFile(
  new URL('../src/data/paldea.json', import.meta.url),
  JSON.stringify({ generado: new Date().toISOString().slice(0, 10), dex: dexOut, species, evo, chains }),
)
console.log(`Listo: ${dexOut.length} Pokémon, ${Object.keys(species).length} especies, ${Object.keys(chains).length} cadenas.`)
