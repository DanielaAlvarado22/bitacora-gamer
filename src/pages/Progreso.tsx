import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { cargarProgreso, guardarRegistro, type Progreso as Prog, type Registro } from '../lib/api'
import { cadenaDe, dex, especie, evoluciones, linkWikidex, sprite, type Entrada } from '../lib/pokedex'

type Filtro = 'faltan' | 'evoluciones' | 'capturados'
const FILTROS: { id: Filtro; texto: string }[] = [
  { id: 'faltan', texto: 'Me faltan' },
  { id: 'evoluciones', texto: 'Por evolucionar' },
  { id: 'capturados', texto: 'Capturados' },
]
const vacio: Registro = { caught: false, note: '' }

const Fila = memo(function Fila({ e, reg, preTiene, saliendo, onToggle, onNota }: {
  e: Entrada
  reg: Registro
  preTiene: boolean | null
  saliendo: boolean
  onToggle: (id: number) => void
  onNota: (id: number, nota: string) => void
}) {
  const s = especie(e.id)
  const evo = evoluciones[e.id]
  const cadena = cadenaDe(e.id)
  const [nota, setNota] = useState(reg.note)
  useEffect(() => setNota(reg.note), [reg.note])
  // Desmarcar pide confirmación para no perder una captura por un toque accidental.
  const [confirmando, setConfirmando] = useState(false)

  const clase = saliendo ? (reg.caught ? 'saliendo atrapado' : 'saliendo liberado') : confirmando ? 'confirmando' : ''

  return (
    <li className={`row ${clase}`}>
      <button
        className={`ball ${reg.caught ? 'got' : ''}`}
        onClick={(ev) => {
          // En el celular el botón se queda "enfocado" y parece que el de abajo se seleccionó.
          ev.currentTarget.blur()
          if (reg.caught) setConfirmando((c) => !c)
          else onToggle(e.id)
        }}
        disabled={saliendo}
        aria-label={reg.caught ? `Quitar captura de ${s.name}` : `Marcar ${s.name} como capturado`}
        aria-pressed={reg.caught}
      >
        {/* Los dos íconos siempre existen para poder animar el cambio de uno a otro. */}
        <i className="ti ti-pokeball ico ico-ball" aria-hidden />
        <i className="ti ti-check ico ico-check" aria-hidden />
      </button>
      <img className="sprite" src={sprite(e.id)} alt="" loading="lazy" width={56} height={56} />
      <div className="row-body">
        <p className="row-title">
          <b>{s.name}</b> <span className="small muted">#{String(e.num).padStart(3, '0')}</span>
          {saliendo && (
            <span className={`pill ${reg.caught ? 'teal' : 'pink'}`}>
              {reg.caught ? '¡Capturado!' : 'Regresa a Me faltan'}
            </span>
          )}
          {e.types.map((t) => <span key={t} className="pill gray">{t}</span>)}
        </p>
        {confirmando && !saliendo && (
          <div className="confirmar" role="alertdialog" aria-label={`Quitar a ${s.name} de tus capturados`}>
            <span>¿Quitar a <b>{s.name}</b> de tus capturados?</span>
            <div className="confirmar-btns">
              <button className="btn" onClick={() => setConfirmando(false)}>Cancelar</button>
              <button
                className="btn danger"
                onClick={() => {
                  setConfirmando(false)
                  onToggle(e.id)
                }}
              >
                Sí, quitar
              </button>
            </div>
          </div>
        )}
        {evo && (
          <div className="evo">
            <i className="ti ti-arrow-big-up-lines" />
            <span>Evoluciona de <b>{especie(evo.from).name}</b> · {evo.how}</span>
            {preTiene !== null && (
              <span className={`small ${preTiene ? 'ok' : 'warn'}`}>
                <i className={`ti ${preTiene ? 'ti-circle-check' : 'ti-alert-circle'}`} /> {preTiene ? 'Ya lo tienes' : 'Te falta'}
              </span>
            )}
          </div>
        )}
        {cadena.length > 1 && (
          <p className="chain small muted">
            {cadena.map((id, i) => (
              <span key={id}>{i > 0 && ' → '}{id === e.id ? <b>{especie(id).name}</b> : especie(id).name}</span>
            ))}
          </p>
        )}
        <div className="row-foot">
          <input
            className="nota"
            value={nota}
            placeholder="Tu nota: lo vi cerca del Faro Sur"
            onChange={(ev) => setNota(ev.target.value)}
            onBlur={() => nota !== reg.note && onNota(e.id, nota)}
            aria-label={`Nota sobre ${s.name}`}
          />
          <a className="small link" href={linkWikidex(e.id)} target="_blank" rel="noreferrer">
            Ver dónde encontrarlo <i className="ti ti-external-link" />
          </a>
        </div>
      </div>
    </li>
  )
})

export default function Progreso() {
  const [prog, setProg] = useState<Prog | null>(null)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('faltan')
  const [q, setQ] = useState('')
  const [toast, setToast] = useState<{ id: number; texto: string } | null>(null)
  const timer = useRef<number>(undefined)

  useEffect(() => {
    cargarProgreso().then(setProg).catch(() => setError('No se pudo cargar tu progreso.'))
  }, [])

  const capturados = useMemo(() => dex.filter((e) => prog?.[e.id]?.caught).length, [prog])

  async function actualizar(id: number, cambio: Partial<Registro>) {
    const nuevo = { ...vacio, ...prog?.[id], ...cambio }
    setProg((p) => ({ ...p, [id]: nuevo }))
    try {
      await guardarRegistro(id, nuevo)
    } catch {
      setError('No se pudo guardar el cambio. Revisa tu conexión.')
    }
  }

  // Al marcar, la fila se queda un momento con la animación antes de irse,
  // para que no se suba la de abajo justo bajo tu dedo.
  const [saliendo, setSaliendo] = useState<Set<number>>(new Set())
  function quitarSaliendo(id: number) {
    setSaliendo((s) => {
      const n = new Set(s)
      n.delete(id)
      return n
    })
  }

  function toggle(id: number) {
    const ahora = !prog?.[id]?.caught
    actualizar(id, { caught: ahora })
    navigator.vibrate?.(15)
    setSaliendo((s) => new Set(s).add(id))
    window.setTimeout(() => quitarSaliendo(id), 1100)
    setToast({ id, texto: ahora ? `${especie(id).name} capturado` : `${especie(id).name} regresó a Me faltan` })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 4000)
  }

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase()
    return dex.filter((e) => {
      const caught = !!prog?.[e.id]?.caught
      if (!saliendo.has(e.id) && (filtro === 'capturados' ? !caught : caught)) return false
      if (filtro === 'evoluciones' && !evoluciones[e.id]) return false
      if (!t) return true
      const s = especie(e.id)
      return s.name.toLowerCase().includes(t) || s.nameEn.toLowerCase().includes(t) || String(e.num) === t
    })
  }, [prog, filtro, q, saliendo])

  if (!prog) return <p className="muted center">{error || 'Cargando tu progreso…'}</p>
  const pct = Math.round((capturados / dex.length) * 100)

  return (
    <div className="stack">
      <section className="card">
        <div className="progress-head">
          <span className="big">{capturados}</span>
          <span className="muted">/{dex.length} capturados</span>
          <span className="muted small push">{pct}%</span>
        </div>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      </section>

      <section className="card">
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o número" />
        <div className="chips">
          {FILTROS.map((f) => (
            <button key={f.id} className={`chip ${filtro === f.id ? 'on' : ''}`} onClick={() => setFiltro(f.id)}>
              {f.texto}
            </button>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
        <ul className="list">
          {lista.map((e) => {
            const evo = evoluciones[e.id]
            return (
              <Fila
                key={e.id}
                e={e}
                reg={prog[e.id] ?? vacio}
                preTiene={evo ? !!prog[evo.from]?.caught : null}
                saliendo={saliendo.has(e.id)}
                onToggle={toggle}
                onNota={(id, note) => actualizar(id, { note })}
              />
            )
          })}
        </ul>
        {lista.length === 0 && <p className="muted center">Nada por aquí con ese filtro.</p>}
      </section>

      {toast && (
        <div className="toast" role="status">
          <span>{toast.texto}</span>
          <button onClick={() => { actualizar(toast.id, { caught: !prog[toast.id]?.caught }); quitarSaliendo(toast.id); setToast(null) }}>Deshacer</button>
        </div>
      )}
      <p className="small muted center">
        Datos de <a className="link" href="https://pokeapi.co" target="_blank" rel="noreferrer">PokéAPI</a>. Proyecto de fan sin afiliación con Nintendo, Game Freak ni The Pokémon Company.
      </p>
    </div>
  )
}
