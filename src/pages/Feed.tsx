import { useEffect, useRef, useState, type FormEvent } from 'react'
import { borrarPost, crearPost, listarPosts, type Post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { modoDemo } from '../lib/supabase'
import Avatar from '../components/Avatar'
import { config, estadoPorId } from '../config'
import { juegoGuardado } from '../lib/juegos'

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
function hace(fecha: string) {
  const s = (new Date(fecha).getTime() - Date.now()) / 1000
  const pasos: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [u, seg] of pasos) if (Math.abs(s) >= seg) return rtf.format(Math.round(s / seg), u)
  return 'Justo ahora'
}

function Composer({ onNuevo }: { onNuevo: (p: Post) => void }) {
  const { perfil } = useAuth()
  const [body, setBody] = useState('')
  const [mood, setMood] = useState(config.estados[0].id)
  const [game, setGame] = useState(() => juegoGuardado().completo)
  const [foto, setFoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  function elegirFoto(f: File | undefined) {
    if (preview) URL.revokeObjectURL(preview)
    setFoto(f ?? null)
    setPreview(f ? URL.createObjectURL(f) : null)
  }

  async function publicar(e: FormEvent) {
    e.preventDefault()
    if (!body.trim() && !foto) return setError('Escribe algo o agrega una foto.')
    setEnviando(true)
    setError('')
    try {
      onNuevo(await crearPost({ body: body.trim(), mood, game: game.trim(), foto }))
      setBody('')
      elegirFoto(undefined)
      if (input.current) input.current.value = ''
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="card composer" onSubmit={publicar}>
      <div className="composer-top">
        <Avatar name={perfil?.name ?? ''} color={perfil?.color} />
        <textarea
          value={body}
          onChange={(e) => { setBody(e.target.value); setError('') }}
          placeholder="¿Qué jugaste hoy?"
          rows={2}
        />
      </div>
      {preview && (
        <div className="preview">
          <img src={preview} alt="Foto elegida" />
          <button type="button" className="icon-btn" aria-label="Quitar foto" onClick={() => elegirFoto(undefined)}>
            <i className="ti ti-x" />
          </button>
        </div>
      )}
      <div className="composer-tools">
        <label className="btn">
          <i className="ti ti-photo" /> Foto
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => elegirFoto(e.target.files?.[0])} />
        </label>
        <label className="btn select">
          <i className={`ti ${estadoPorId(mood).icono}`} />
          <select value={mood} onChange={(e) => setMood(e.target.value)} aria-label="Cómo te sientes">
            {config.estados.map((s) => <option key={s.id} value={s.id}>{s.texto}</option>)}
          </select>
        </label>
        <label className="btn select">
          <i className="ti ti-device-gamepad-2" />
          <input value={game} onChange={(e) => setGame(e.target.value)} aria-label="Juego" placeholder="Juego" />
        </label>
        <button className="btn primary" disabled={enviando}>{enviando ? 'Publicando…' : 'Publicar'}</button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  )
}

function Publicacion({ post, puedeBorrar, onBorrar }: { post: Post; puedeBorrar: boolean; onBorrar: () => void }) {
  const estado = estadoPorId(post.mood)
  const autor = post.author ?? { name: config.nombre, color: 'pink' }
  return (
    <article className="card post">
      <header className="post-head">
        <Avatar name={autor.name} color={autor.color} />
        <div className="post-meta">
          <p>
            <b>{autor.name}</b> <span className="muted">se siente</span> <b>{estado.texto}</b>{' '}
            <i className={`ti ${estado.icono} accent`} />
          </p>
          <p className="small muted">
            {hace(post.created_at)}
            {post.game && <> · {post.game}</>}
          </p>
        </div>
        {puedeBorrar && (
          <button className="icon-btn" aria-label="Borrar publicación" onClick={onBorrar}>
            <i className="ti ti-trash" />
          </button>
        )}
      </header>
      {post.body && <p className="post-body">{post.body}</p>}
      {post.image_url && <img className="post-img" src={post.image_url} alt="" loading="lazy" />}
    </article>
  )
}

export default function Feed() {
  const { conSesion, user, perfil } = useAuth()
  const puedePublicar = conSesion && !!perfil
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listarPosts().then(setPosts).catch(() => setError('No se pudieron cargar las publicaciones.'))
  }, [])

  async function borrar(p: Post) {
    if (!confirm('¿Borrar esta publicación? No se puede deshacer.')) return
    try {
      await borrarPost(p)
      setPosts((xs) => xs?.filter((x) => x.id !== p.id) ?? null)
    } catch {
      alert('No se pudo borrar. Intenta de nuevo.')
    }
  }

  return (
    <div className="stack">
      {puedePublicar && <Composer onNuevo={(p) => setPosts((xs) => [p, ...(xs ?? [])])} />}
      {error && <p className="error">{error}</p>}
      {posts === null && !error && <p className="muted center">Cargando…</p>}
      {posts?.length === 0 && (
        <div className="card empty">
          <i className="ti ti-pokeball" />
          <p><b>Tu bitácora empieza aquí</b></p>
          <p className="muted">{puedePublicar ? 'Publica tu primer avance con una foto y cómo te sientes.' : 'Todavía no hay publicaciones.'}</p>
        </div>
      )}
      {posts?.map((p) => <Publicacion key={p.id} post={p} puedeBorrar={modoDemo || (!!user && p.author_id === user.id)} onBorrar={() => borrar(p)} />)}
    </div>
  )
}
