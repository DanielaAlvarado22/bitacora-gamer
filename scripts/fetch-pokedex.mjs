// Descarga los datos de un juego desde PokéAPI y los guarda en src/data/<juego>.json.
// Se corre una vez por juego para que la app cargue rápido y no haga cientos de
// peticiones cada vez que se abre.
//
//   npm run data                           -> todos los juegos
//   node scripts/fetch-pokedex.mjs sinnoh  -> solo uno
import { writeFile, mkdir } from 'node:fs/promises'

// listas: las Pokédex de PokéAPI que usa el juego (id de lista -> nombre en PokéAPI).
// maxId: último Pokémon que existe en ese juego (los juegos viejos no tienen los nuevos).
// region: de qué región son los lugares que valen (los demás son de otros juegos).
// lugares: en los juegos viejos algunas evoluciones dependen del lugar (p. ej. Leafeon
//   junto a la Roca Musgosa); ahí sí se muestran. En Paldea esas reglas ya no aplican.
const JUEGOS = {
  paldea: { listas: { paldea: 'paldea' }, maxId: Infinity, lugares: false },
  sinnoh: { listas: { sinnoh: 'original-sinnoh', nacional: 'national' }, maxId: 493, lugares: true, region: 'sinnoh' },
}
const pedidos = process.argv.slice(2)
const elegidos = pedidos.length ? pedidos : Object.keys(JUEGOS)
for (const j of elegidos) if (!JUEGOS[j]) throw new Error(`Juego desconocido: ${j}`)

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

// PokéAPI no traduce algunos lugares de Sinnoh; estos nombres son los oficiales en español.
const LUGARES_ES = { 'eterna-forest': 'Bosque Vetusto', 'sinnoh-route-217': 'Ruta 217', 'mt-coronet': 'Monte Corona' }

async function nombreLugar(loc) {
  if (LUGARES_ES[loc.name]) return LUGARES_ES[loc.name]
  const r = await get(loc.url)
  return es(r.names ?? [], r.names?.find((n) => n.language.name === 'en')?.name ?? loc.name)
}

let mostrarLugares = false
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
  if (d.location && mostrarLugares) parts.push(`en ${await nombreLugar(d.location)}`)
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

const typeNames = {}
for (const t of (await get('type?limit=30')).results) typeNames[t.name] = await esName(t.url, t.name)

for (const juego of elegidos) {
  const cfg = JUEGOS[juego]
  mostrarLugares = cfg.lugares
  console.log(`\n== ${juego} ==`)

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

  // Cada lista (p. ej. Sinnoh y Nacional) es un subconjunto de los Pokémon del juego.
  const listas = {}
  const ids = new Set()
  for (const [lista, nombrePokeapi] of Object.entries(cfg.listas)) {
    const dex = await get(`pokedex/${nombrePokeapi}`)
    listas[lista] = dex.pokemon_entries
      .map((e) => ({ num: e.entry_number, id: idFromUrl(e.pokemon_species.url) }))
      .filter((e) => e.id <= cfg.maxId)
    listas[lista].forEach((e) => ids.add(e.id))
    console.log(`Lista ${lista}: ${listas[lista].length} Pokémon`)
  }

  console.log(`Descargando ${ids.size} especies…`)
  const tipos = {}
  await pool([...ids], 12, async (id) => {
    await loadSpecies(id)
    const p = await get(`pokemon/${id}`)
    tipos[id] = p.types.map((t) => typeNames[t.type.name])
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
        // En Paldea las evoluciones por ubicación son de juegos viejos: si hay otra opción, se descartan.
        let details = node.evolution_details
        if (!cfg.lugares) {
          const sinLugar = details.filter((d) => !d.location)
          if (sinLugar.length) details = sinLugar
        } else if (cfg.region) {
          // Solo valen los lugares de esta región; si hay uno, las demás vías son de juegos más nuevos.
          const regiones = await Promise.all(details.map(async (d) => (d.location ? (await get(d.location.url)).region?.name : null)))
          const aqui = details.filter((_, i) => regiones[i] === cfg.region)
          details = aqui.length ? aqui : details.filter((_, i) => !details[i].location)
          // En estos juegos los Pokémon de intercambio solo evolucionan así (usar el objeto es de juegos nuevos).
          if (details.some((d) => d.trigger.name === 'trade')) details = details.filter((d) => d.trigger.name !== 'use-item')
        }
        const textos = [...new Set(await Promise.all(details.map(describe)))]
        evo[id] = { from: fromId, how: textos.join(' o ') || 'Método especial' }
      }
      // Los Pokémon que todavía no existen en este juego no se muestran en la cadena.
      const hijos = node.evolves_to.filter((n) => idFromUrl(n.species.url) <= cfg.maxId)
      return { id, to: await Promise.all(hijos.map((n) => walk(n, id))) }
    }
    chains[cid] = await walk(c.chain, null)
  })

  await mkdir(new URL('../src/data/', import.meta.url), { recursive: true })
  await writeFile(
    new URL(`../src/data/${juego}.json`, import.meta.url),
    JSON.stringify({ generado: new Date().toISOString().slice(0, 10), listas, tipos, species, evo, chains }),
  )
  console.log(`Listo: ${Object.keys(species).length} especies, ${Object.keys(chains).length} cadenas.`)
}
