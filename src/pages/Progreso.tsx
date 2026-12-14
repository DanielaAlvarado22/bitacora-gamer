import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { cargarProgreso, guardarRegistros, type Progreso as Prog, type ProgresoTodos, type Registro } from '../lib/api'
import { datosDe, sprite, type Datos, type Entrada } from '../lib/pokedex'
import { JUEGOS, juegoGuardado, recordarJuego, type Juego, type Version } from '../lib/juegos'

type Estado = 'faltan' | 'capturados' | 'todos'
// "a" y "b" son las dos versiones del juego (p. ej. Escarlata y Púrpura).
type Categoria = 'todas' | 'evolucion' | 'intercambio' | 'a' | 'b'

const ESTADOS: { id: Estado; texto: string }[] = [
  { id: 'faltan', texto: 'Me faltan' },
  { id: 'capturados', texto: 'Capturados' },
  { id: 'todos', texto: 'Todos' },
]
type Cat = { id: Categoria; texto: string; icono: string; clase: string }
const categoriasDe = (v: [Version, Version]): Cat[] => [
  { id: 'todas', texto: 'Todas', icono: 'ti-list', clase: 'todas' },
  { id: 'evolucion', texto: 'Por evolucionar', icono: 'ti-arrow-big-up-lines', clase: 'evolucion' },
  { id: 'intercambio', texto: 'Intercambio', icono: 'ti-arrows-exchange', clase: 'intercambio' },
  { id: 'a', texto: v[0].corto, icono: v[0].icono, clase: v[0].id },
  { id: 'b', texto: v[1].corto, icono: v[1].icono, clase: v[1].id },
]

const enCategoria = (d: Datos, id: number, c: Categoria) =>
  c === 'todas' ||
  (c === 'evolucion' && !!d.evolucion(id)) ||
  (c === 'intercambio' && d.porIntercambio(id)) ||
  (c === 'a' && d.version(id) === 0) ||
  (c === 'b' && d.version(id) === 1)

const vacio: Registro = { caught: false, note: '' }

const Fila = memo(function Fila({ d, versiones, e, reg, preTiene, saliendo, seleccionando, seleccionado, onToggle, onSeleccionar, onNota }: {
  d: Datos
  versiones: [Version, Version]
  e: Entrada
  reg: Registro
  preTiene: boolean | null
  saliendo: boolean
  seleccionando: boolean
  seleccionado: boolean
  onToggle: (id: number) => void
  onSeleccionar: (id: number) => void
  onNota: (id: number, nota: string) => void
}) {
  const { especie } = d
  const s = especie(e.id)
  const evo = d.evolucion(e.id)
  const ver = d.version(e.id)
  const cadena = d.cadenaDe(e.id)
  const [nota, setNota] = useState(reg.note)
  useEffect(() => setNota(reg.note), [reg.note])
  // Desmarcar pide confirmación para no perder una captura por un toque accidental.
  const [confirmando, setConfirmando] = useState(false)
  useEffect(() => { if (seleccionando) setConfirmando(false) }, [seleccionando])

  const clase = saliendo
    ? reg.caught ? 'saliendo atrapado' : 'saliendo liberado'
    : seleccionando ? `sel ${seleccionado ? 'elegido' : ''}` : confirmando ? 'confirmando' : ''

  return (
    <li className={`row ${clase}`} onClick={seleccionando ? () => onSeleccionar(e.id) : undefined}>
      {seleccionando ? (
        <span className={`check ${seleccionado ? 'on' : ''}`} role="checkbox" aria-checked={seleccionado} aria-label={`Seleccionar ${s.name}`}>
          <i className="ti ti-check" />
        </span>
      ) : (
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
      )}
      <img className="sprite" src={sprite(e.id)} alt="" loading="lazy" width={56} height={56} />
      <div className="row-body">
        <p className="row-title">
          <b>{s.name}</b> <span className="small muted">#{String(e.num).padStart(3, '0')}</span>
          {saliendo && (
            <span className={`pill ${reg.caught ? 'teal' : 'pink'}`}>
              {reg.caught ? '¡Capturado!' : 'Regresa a Me faltan'}
            </span>
          )}
          {seleccionando && reg.caught && !saliendo && <span className="pill teal">Capturado</span>}
          {e.types.map((t) => <span key={t} className="pill gray">{t}</span>)}
          {ver !== null && <span className={`pill ${versiones[ver].id}`}>Solo {versiones[ver].corto}</span>}
          {d.porIntercambio(e.id) && <span className="pill cambio"><i className="ti ti-arrows-exchange" /> Intercambio</span>}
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
        {!seleccionando && (
          <div className="row-foot">
            <input
              className="nota"
              value={nota}
              placeholder="Tu nota: lo encontré en la ruta 204"
              onChange={(ev) => setNota(ev.target.value)}
              onBlur={() => nota !== reg.note && onNota(e.id, nota)}
              aria-label={`Nota sobre ${s.name}`}
            />
            <a className="small link" href={d.linkWikidex(e.id)} target="_blank" rel="noreferrer">
              Ver dónde encontrarlo <i className="ti ti-external-link" />
            </a>
          </div>
        )}
      </div>
    </li>
  )
})

type Toast = { texto: string; antes: Prog }

export default function Progreso() {
  const [juego, setJuego] = useState<Juego>(juegoGuardado)
  const [todos, setTodos] = useState<ProgresoTodos | null>(null)
  const [lista, setLista] = useState(juego.listas[0].id)
  const [error, setError] = useState('')
  const d = useMemo(() => datosDe(juego), [juego])
  const dex = useMemo(() => d.entradas(lista), [d, lista])
  const cats = useMemo(() => categoriasDe(juego.versiones), [juego])
  const prog = useMemo<Prog | null>(() => (todos ? (todos[juego.id] ?? {}) : null), [todos, juego.id])
  const setProg = (f: (p: Prog) => Prog) =>
    setTodos((t) => ({ ...t, [juego.id]: f(t?.[juego.id] ?? {}) }))
  const [estado, setEstado] = useState<Estado>('faltan')
  const [categoria, setCategoria] = useState<Categoria>('todas')
  const [q, setQ] = useState('')
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number>(undefined)

  // Selección múltiple
  const [seleccionando, setSeleccionando] = useState(false)
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())
  const [confirmarQuitar, setConfirmarQuitar] = useState(false)

  useEffect(() => {
    cargarProgreso().then(setTodos).catch(() => setError('No se pudo cargar tu progreso.'))
  }, [])

  const capturados = useMemo(() => dex.filter((e) => prog?.[e.id]?.caught).length, [prog, dex])

  // Cambiar de juego deja todo como nuevo: filtros, selección y avisos de lo que estabas viendo.
  function cambiarJuego(j: Juego) {
    if (j.id === juego.id) return
    recordarJuego(j.id)
    setJuego(j)
    setLista(j.listas[0].id)
    setEstado('faltan')
    setCategoria('todas')
    setQ('')
    setToast(null)
    setSaliendo(new Set())
    setSeleccionando(false)
    setSeleccion(new Set())
    setConfirmarQuitar(false)
    setError('')
  }

  // Al marcar, la fila se queda un momento con la animación antes de irse,
  // para que no se suba la de abajo justo bajo tu dedo.
  const [saliendo, setSaliendo] = useState<Set<number>>(new Set())
  function animarSalida(ids: number[]) {
    if (estado === 'todos') return // en "Todos" la fila se queda; solo cambia la Pokébola
    setSaliendo((s) => new Set([...s, ...ids]))
    window.setTimeout(() => setSaliendo((s) => new Set([...s].filter((x) => !ids.includes(x)))), 1100)
  }

  function mostrarToast(texto: string, antes: Prog) {
    setToast({ texto, antes })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 5000)
  }

  // Aplica cambios a uno o varios Pokémon y guarda en una sola llamada.
  async function aplicar(cambios: Prog) {
    setProg((p) => ({ ...p, ...cambios }))
    try {
      await guardarRegistros(juego.id, cambios)
    } catch {
      setError('No se pudo guardar el cambio. Revisa tu conexión.')
    }
  }

  function marcar(todos: number[], caught: boolean) {
    // Solo los que de verdad cambian (si eliges varios, algunos pueden ya estar así).
    const ids = todos.filter((id) => !!prog?.[id]?.caught !== caught)
    if (!prog || ids.length === 0) return
    const antes: Prog = {}
    const cambios: Prog = {}
    for (const id of ids) {
      antes[id] = prog[id] ?? vacio
      cambios[id] = { ...vacio, ...prog[id], caught }
    }
    aplicar(cambios)
    navigator.vibrate?.(15)
    animarSalida(ids)
    const nombre = ids.length === 1 ? d.especie(ids[0]).name : `${ids.length} Pokémon`
    mostrarToast(caught ? `${nombre} capturado${ids.length > 1 ? 's' : ''}` : `${nombre} regres${ids.length > 1 ? 'aron' : 'ó'} a Me faltan`, antes)
  }

  const toggle = (id: number) => marcar([id], !prog?.[id]?.caught)
  const nota = (id: number, note: string) => aplicar({ [id]: { ...vacio, ...prog?.[id], note } })

  function deshacer() {
    if (!toast) return
    aplicar(toast.antes)
    setSaliendo(new Set())
    setToast(null)
  }

  function seleccionar(id: number) {
    setSeleccion((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
    setConfirmarQuitar(false)
  }

  function salirSeleccion() {
    setSeleccionando(false)
    setSeleccion(new Set())
    setConfirmarQuitar(false)
  }

  function accionVarios(caught: boolean) {
    marcar([...seleccion], caught)
    salirSeleccion()
  }

  const visibles = useMemo(() => {
    const t = q.trim().toLowerCase()
    return dex.filter((e) => {
      const caught = !!prog?.[e.id]?.caught
      if (!saliendo.has(e.id) && ((estado === 'faltan' && caught) || (estado === 'capturados' && !caught))) return false
      if (!enCategoria(d, e.id, categoria)) return false
      if (!t) return true
      const s = d.especie(e.id)
      return s.name.toLowerCase().includes(t) || s.nameEn.toLowerCase().includes(t) || String(e.num) === t
    })
  }, [prog, estado, categoria, q, saliendo, d, dex])

  // Cuántos te faltan en cada categoría, para mostrarlo en los chips.
  const faltanPorCategoria = useMemo(() => {
    const out = {} as Record<Categoria, number>
    for (const c of cats) out[c.id] = dex.filter((e) => !prog?.[e.id]?.caught && enCategoria(d, e.id, c.id)).length
    return out
  }, [prog, cats, d, dex])

  if (!prog) return <p className="muted center">{error || 'Cargando tu progreso…'}</p>
  const pct = Math.round((capturados / dex.length) * 100)
  const todosElegidos = visibles.length > 0 && visibles.every((e) => seleccion.has(e.id))
  const elegidos = [...seleccion]
  const hayCapturados = elegidos.some((id) => prog[id]?.caught)
  const hayFaltantes = elegidos.some((id) => !prog[id]?.caught)

  return (
    <div className={`stack ${seleccionando ? 'con-barra' : ''}`}>
      <section className="card">
        <div className="juegos" role="group" aria-label="Juego">
          {JUEGOS.map((j) => (
            <button key={j.id} className={`juego ${juego.id === j.id ? 'on' : ''}`} onClick={() => cambiarJuego(j)} aria-pressed={juego.id === j.id}>
              <b>{j.nombre}</b>
              <span className="small">{j.region}</span>
            </button>
          ))}
        </div>
        {juego.listas.length > 1 && (
          <div className="chips" role="group" aria-label="Pokédex">
            {juego.listas.map((l) => (
              <button
                key={l.id}
                className={`chip ${lista === l.id ? 'on' : ''}`}
                onClick={() => { setLista(l.id); setSeleccion(new Set()) }}
              >
                Pokédex {l.nombre}
              </button>
            ))}
          </div>
        )}
        <div className="progress-head">
          <span className="big">{capturados}</span>
          <span className="muted">/{dex.length} capturados</span>
          <span className="muted small push">{pct}%</span>
        </div>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      </section>

      <section className="card">
        <div className="buscar-fila">
          <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o número" />
          <button
            className={`btn sel-btn ${seleccionando ? 'on' : ''}`}
            onClick={() => (seleccionando ? salirSeleccion() : setSeleccionando(true))}
          >
            <i className={`ti ${seleccionando ? 'ti-x' : 'ti-checkbox'}`} /> {seleccionando ? 'Listo' : 'Seleccionar'}
          </button>
        </div>
        <div className="chips">
          {ESTADOS.map((f) => (
            <button key={f.id} className={`chip ${estado === f.id ? 'on' : ''}`} onClick={() => setEstado(f.id)}>
              {f.texto}
            </button>
          ))}
        </div>
        <div className="chips cats" role="group" aria-label="Categoría">
          {cats.map((c) => (
            <button key={c.id} className={`chip cat cat-${c.clase} ${categoria === c.id ? 'on' : ''}`} onClick={() => setCategoria(c.id)}>
              <i className={`ti ${c.icono}`} /> {c.texto}
              {c.id !== 'todas' && <span className="cuenta">{faltanPorCategoria[c.id]}</span>}
            </button>
          ))}
        </div>
        {(categoria === 'a' || categoria === 'b') && (
          <p className="ayuda small">
            <i className="ti ti-info-circle" /> Exclusivos de {juego.versiones[categoria === 'a' ? 0 : 1].nombre}: si juegas{' '}
            {juego.versiones[categoria === 'a' ? 1 : 0].nombre}, solo los consigues por intercambio.
          </p>
        )}
        {categoria === 'intercambio' && (
          <p className="ayuda small"><i className="ti ti-info-circle" /> Evolucionan al intercambiarlos (a veces con un objeto equipado).</p>
        )}
        {seleccionando && (
          <div className="sel-info">
            <span className="small muted">Toca los Pokémon que quieras marcar</span>
            <button
              className="link-btn small"
              onClick={() => setSeleccion(todosElegidos ? new Set() : new Set(visibles.map((e) => e.id)))}
            >
              {todosElegidos ? 'Quitar selección' : `Seleccionar los ${visibles.length}`}
            </button>
          </div>
        )}
        {error && <p className="error">{error}</p>}
        <ul className="list">
          {visibles.map((e) => {
            const evo = d.evolucion(e.id)
            return (
              <Fila
                key={`${juego.id}-${e.id}`}
                d={d}
                versiones={juego.versiones}
                e={e}
                reg={prog[e.id] ?? vacio}
                preTiene={evo ? !!prog[evo.from]?.caught : null}
                saliendo={saliendo.has(e.id)}
                seleccionando={seleccionando}
                seleccionado={seleccion.has(e.id)}
                onToggle={toggle}
                onSeleccionar={seleccionar}
                onNota={nota}
              />
            )
          })}
        </ul>
        {visibles.length === 0 && <p className="muted center">Nada por aquí con ese filtro.</p>}
      </section>

      {seleccionando && (
        <div className="barra-sel" role="toolbar" aria-label="Acciones para los seleccionados">
          {confirmarQuitar ? (
            <>
              <span>¿Quitar {seleccion.size} de tus capturados?</span>
              <div className="barra-btns">
                <button className="btn" onClick={() => setConfirmarQuitar(false)}>Cancelar</button>
                <button className="btn danger" onClick={() => accionVarios(false)}>Sí, quitar</button>
              </div>
            </>
          ) : (
            <>
              <span><b>{seleccion.size}</b> seleccionado{seleccion.size === 1 ? '' : 's'}</span>
              <div className="barra-btns">
                {hayCapturados && (
                  <button className="btn" onClick={() => setConfirmarQuitar(true)}>Quitar</button>
                )}
                <button className="btn ok-btn" disabled={!hayFaltantes} onClick={() => accionVarios(true)}>
                  <i className="ti ti-pokeball" /> Capturar
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {toast && !seleccionando && (
        <div className="toast" role="status">
          <span>{toast.texto}</span>
          <button onClick={deshacer}>Deshacer</button>
        </div>
      )}
      <p className="small muted center">
        Datos de <a className="link" href="https://pokeapi.co" target="_blank" rel="noreferrer">PokéAPI</a> y exclusivos de{' '}
        <a className="link" href="https://bulbapedia.bulbagarden.net/wiki/Version-exclusive_Pok%C3%A9mon" target="_blank" rel="noreferrer">Bulbapedia</a>.
        Proyecto de fan sin afiliación con Nintendo, Game Freak ni The Pokémon Company.
      </p>
    </div>
  )
}
