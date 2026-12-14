import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { cargarProgreso, guardarPerfil, misPublicaciones } from '../lib/api'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { datosDe } from '../lib/pokedex'
import { juegoGuardado, juegoPorId } from '../lib/juegos'
import { TEMAS, aplicarTema, temaValido } from '../temas'
import { estadoPorId } from '../config'
import Avatar from '../components/Avatar'

type Resumen = {
  publicaciones: number
  ultima: string | null
  estadoFavorito: string | null
  capturados: number
  porEvolucionar: number
  total: number
}

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })

function useResumen(userId: string | undefined, juegoId: string) {
  const [r, setR] = useState<Resumen | null>(null)
  useEffect(() => {
    if (!userId) return
    Promise.all([misPublicaciones(userId), cargarProgreso()])
      .then(([posts, prog]) => {
        const conteo: Record<string, number> = {}
        for (const p of posts) conteo[p.mood] = (conteo[p.mood] ?? 0) + 1
        const favorito = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
        const d = datosDe(juegoId)
        const dex = d.entradas(juegoPorId(juegoId).listas[0].id)
        const mio = prog[juegoId] ?? {}
        const capturados = dex.filter((e) => mio[e.id]?.caught).length
        // Pokémon que te faltan pero cuya preevolución ya tienes: solo falta evolucionarlos.
        const porEvolucionar = dex.filter((e) => {
          const evo = d.evolucion(e.id)
          return !mio[e.id]?.caught && evo && mio[evo.from]?.caught
        }).length
        setR({ publicaciones: posts.length, ultima: posts[0]?.created_at ?? null, estadoFavorito: favorito, capturados, porEvolucionar, total: dex.length })
      })
      .catch(() => setR(null))
  }, [userId, juegoId])
  return r
}

export default function Perfil() {
  const { user, perfil, recargarPerfil } = useAuth()
  const nuevo = perfil === null
  const [name, setName] = useState(perfil?.name ?? '')
  const [tema, setTema] = useState<string>(temaValido(perfil?.color))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const navigate = useNavigate()
  const juego = juegoGuardado()
  const resumen = useResumen(nuevo ? undefined : user?.id, juego.id)

  // Vista previa: la app cambia de color mientras eliges. Si te sales sin guardar, regresa al tuyo.
  const temaGuardado = useRef(perfil?.color)
  temaGuardado.current = perfil?.color
  useEffect(() => aplicarTema(tema), [tema])
  useEffect(() => () => aplicarTema(temaGuardado.current), [])

  const cambios = name.trim() !== (perfil?.name ?? '') || tema !== temaValido(perfil?.color)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const limpio = name.trim()
    if (!limpio) return setError('Escribe tu nombre.')
    setGuardando(true)
    try {
      await guardarPerfil({ id: user!.id, name: limpio, color: tema })
      await recargarPerfil()
      if (nuevo) navigate('/')
      else {
        setGuardado(true)
        setTimeout(() => setGuardado(false), 2500)
      }
    } catch {
      setError('No se pudo guardar tu perfil. Intenta de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const pct = resumen ? Math.round((resumen.capturados / resumen.total) * 100) : 0
  const favorito = resumen?.estadoFavorito ? estadoPorId(resumen.estadoFavorito) : null

  return (
    <div className="stack perfil">
      <section className="card perfil-head">
        <Avatar name={name || '?'} color={tema} size={72} />
        <div>
          <h1>{nuevo ? 'Crea tu perfil' : perfil?.name}</h1>
          <p className="muted small">
            {nuevo
              ? 'Elige cómo te verán en la bitácora y los colores de tu app.'
              : perfil?.created_at && `En la bitácora desde el ${fecha(perfil.created_at)}`}
          </p>
        </div>
      </section>

      {!nuevo && (
        <section className="stats">
          <div className="stat">
            <span className="stat-label"><i className="ti ti-pokeball" /> Pokédex de {juego.region}</span>
            <span className="stat-num">{resumen ? resumen.capturados : '–'}<small>/{resumen?.total ?? '–'}</small></span>
            <div className="bar"><div style={{ width: `${pct}%` }} /></div>
          </div>
          <div className="stat">
            <span className="stat-label"><i className="ti ti-arrow-big-up-lines" /> Listos para evolucionar</span>
            <span className="stat-num">{resumen ? resumen.porEvolucionar : '–'}</span>
            <span className="small muted">Ya tienes su preevolución</span>
          </div>
          <div className="stat">
            <span className="stat-label"><i className="ti ti-news" /> Publicaciones</span>
            <span className="stat-num">{resumen ? resumen.publicaciones : '–'}</span>
            <span className="small muted">{resumen?.ultima ? `La última: ${fecha(resumen.ultima)}` : 'Todavía no publicas'}</span>
          </div>
          <div className="stat">
            <span className="stat-label"><i className="ti ti-mood-smile" /> Cómo te sientes más</span>
            <span className="stat-num mood">
              {favorito ? <><i className={`ti ${favorito.icono}`} /> {favorito.texto}</> : '–'}
            </span>
          </div>
        </section>
      )}

      <form className="card editar" onSubmit={guardar}>
        <h2>{nuevo ? 'Tus datos' : 'Editar perfil'}</h2>
        <label className="campo">
          <span className="small muted">Nombre</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="Tu nombre" maxLength={40} />
        </label>

        <div className="campo">
          <span className="small muted">Tema de colores</span>
          <div className="temas" role="radiogroup" aria-label="Tema de colores">
            {TEMAS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={tema === t.id}
                className={`tema-opt ${tema === t.id ? 'on' : ''}`}
                onClick={() => setTema(t.id)}
              >
                <span className="tema-muestra">
                  <span style={{ background: t.muestra[0] }} />
                  <span style={{ background: t.muestra[1] }} />
                </span>
                <span className="small">{t.nombre}</span>
              </button>
            ))}
          </div>
          <span className="small muted">Se usa en tu avatar y en toda la app cuando tienes sesión iniciada.</span>
        </div>

        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={guardando || (!nuevo && !cambios)}>
          {guardando ? 'Guardando…' : nuevo ? 'Crear perfil' : guardado ? 'Guardado' : 'Guardar cambios'}
        </button>
      </form>

      {!nuevo && (
        <button className="btn salir" onClick={() => supabase!.auth.signOut().then(() => navigate('/'))}>
          <i className="ti ti-logout" /> Cerrar sesión
        </button>
      )}
    </div>
  )
}
