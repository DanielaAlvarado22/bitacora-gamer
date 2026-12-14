import { supabase } from './supabase'

export type Perfil = { id: string; name: string; color: string; created_at?: string }

export type Post = {
  id: string
  created_at: string
  author_id?: string
  author?: { name: string; color: string } | null
  mood: string
  game: string
  body: string
  image_url: string | null
}

export type Registro = { caught: boolean; note: string }
export type Progreso = Record<number, Registro>
export type ProgresoTodos = Record<string, Progreso>

const BUCKET = 'fotos'
const CON_AUTOR = '*, author:profiles(name, color)'

// --- Perfiles -------------------------------------------------------------
export async function obtenerPerfil(id: string): Promise<Perfil | null> {
  const { data, error } = await supabase!.from('profiles').select('id, name, color, created_at').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function guardarPerfil(p: Perfil) {
  const { error } = await supabase!.from('profiles').upsert({ id: p.id, name: p.name, color: p.color })
  if (error) throw error
}

// Datos para el resumen del perfil: cuántas publicaciones, cuándo y con qué ánimo.
export async function misPublicaciones(autorId: string): Promise<{ mood: string; created_at: string }[]> {
  const { data, error } = await supabase!.from('posts').select('mood, created_at').eq('author_id', autorId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// --- Modo demo: localStorage --------------------------------------------
function leer<T>(clave: string, vacio: T): T {
  try {
    const v = localStorage.getItem(clave)
    return v ? (JSON.parse(v) as T) : vacio
  } catch {
    return vacio
  }
}
function guardar(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    throw new Error('Tu navegador no tiene espacio para guardar esto. Prueba con una foto más pequeña.')
  }
}

// Reduce la foto antes de subirla para que cargue rápido.
export async function reducirImagen(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * escala)
  canvas.height = Math.round(bmp.height * escala)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo leer la imagen'))), 'image/jpeg', 0.85))
}

const blobADataUrl = (b: Blob) =>
  new Promise<string>((ok) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.readAsDataURL(b)
  })

// --- Publicaciones --------------------------------------------------------
export async function listarPosts(): Promise<Post[]> {
  if (!supabase) return leer<Post[]>('bg:posts', [])
  const { data, error } = await supabase.from('posts').select(CON_AUTOR).order('created_at', { ascending: false })
  if (error) throw error
  return data as Post[]
}

export async function crearPost(p: { mood: string; game: string; body: string; foto: File | null }): Promise<Post> {
  let image_url: string | null = null
  if (!supabase) {
    if (p.foto) image_url = await blobADataUrl(await reducirImagen(p.foto, 900))
    const post: Post = { id: crypto.randomUUID(), created_at: new Date().toISOString(), mood: p.mood, game: p.game, body: p.body, image_url }
    guardar('bg:posts', [post, ...leer<Post[]>('bg:posts', [])])
    return post
  }
  if (p.foto) {
    const ruta = `${crypto.randomUUID()}.jpg`
    const { error } = await supabase.storage.from(BUCKET).upload(ruta, await reducirImagen(p.foto, 1600), { contentType: 'image/jpeg' })
    if (error) throw error
    image_url = supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl
  }
  const { data, error } = await supabase.from('posts').insert({ mood: p.mood, game: p.game, body: p.body, image_url }).select(CON_AUTOR).single()
  if (error) throw error
  return data as Post
}

export async function borrarPost(post: Post) {
  if (!supabase) {
    guardar('bg:posts', leer<Post[]>('bg:posts', []).filter((x) => x.id !== post.id))
    return
  }
  const { error } = await supabase.from('posts').delete().eq('id', post.id)
  if (error) throw error
  const ruta = post.image_url?.split(`/${BUCKET}/`)[1]
  if (ruta) await supabase.storage.from(BUCKET).remove([ruta])
}

// --- Progreso de la Pokédex (privado) ------------------------------------
// El progreso es por juego: un mismo Pokémon puede estar capturado en uno y no en otro.
const CLAVE_PROGRESO = 'bg:progreso:v2'

function leerDemo(): ProgresoTodos {
  const v2 = leer<ProgresoTodos | null>(CLAVE_PROGRESO, null)
  if (v2) return v2
  // Versión anterior: un solo juego (Escarlata), guardado sin separar.
  const viejo = leer<Progreso>('bg:progreso', {})
  return Object.keys(viejo).length ? { escarlata: viejo } : {}
}

export async function cargarProgreso(): Promise<ProgresoTodos> {
  if (!supabase) return leerDemo()
  const { data, error } = await supabase.from('progress').select('game, species_id, caught, note')
  if (error) throw error
  const out: ProgresoTodos = {}
  for (const r of data) (out[r.game] ??= {})[r.species_id] = { caught: r.caught, note: r.note ?? '' }
  return out
}

// Guarda uno o varios Pokémon de un juego en una sola llamada (la selección múltiple usa varios).
export async function guardarRegistros(juego: string, cambios: Progreso) {
  if (!supabase) {
    const todos = leerDemo()
    guardar(CLAVE_PROGRESO, { ...todos, [juego]: { ...todos[juego], ...cambios } })
    return
  }
  const { data: u } = await supabase.auth.getUser()
  const filas = Object.entries(cambios).map(([id, r]) => ({
    user_id: u.user!.id,
    game: juego,
    species_id: Number(id),
    caught: r.caught,
    note: r.note,
  }))
  const { error } = await supabase.from('progress').upsert(filas, { onConflict: 'user_id,game,species_id' })
  if (error) throw error
}
