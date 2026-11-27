import { useEffect } from 'react'
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { aplicarTema } from './temas'
import { AuthProvider, useAuth } from './lib/auth'
import { modoDemo } from './lib/supabase'
import { config } from './config'
import Avatar from './components/Avatar'
import Feed from './pages/Feed'
import Progreso from './pages/Progreso'
import Entrar from './pages/Entrar'
import Perfil from './pages/Perfil'

function Privada({ children }: { children: React.ReactNode }) {
  const { listo, conSesion } = useAuth()
  if (!listo) return <p className="muted center">Cargando…</p>
  return conSesion ? children : <Navigate to="/entrar" replace />
}

// Si alguien entra por primera vez, primero crea su perfil.
function PedirPerfil({ children }: { children: React.ReactNode }) {
  const { conSesion, perfil } = useAuth()
  const { pathname } = useLocation()
  if (!modoDemo && conSesion && perfil === null && pathname !== '/perfil') return <Navigate to="/perfil" replace />
  return children
}

function Barra() {
  const { conSesion, perfil } = useAuth()
  // Con sesión, la app usa el tema de tu perfil; sin sesión, el de siempre.
  useEffect(() => aplicarTema(conSesion ? perfil?.color : undefined), [conSesion, perfil?.color])
  return (
    <header className="topbar">
      <NavLink to="/" className="brand">
        <i className="ti ti-device-gamepad-2" /> {config.titulo}
      </NavLink>
      <nav className="tabs">
        <NavLink to="/" end className="tab blog"><i className="ti ti-news" /> Bitácora</NavLink>
        <NavLink to="/progreso" className="tab prog"><i className="ti ti-lock" /> Mi progreso</NavLink>
        {!modoDemo && conSesion && perfil && (
          <NavLink to="/perfil" className="perfil-link" aria-label="Tu perfil" title="Tu perfil">
            <Avatar name={perfil.name} color={perfil.color} size={32} />
          </NavLink>
        )}
      </nav>
    </header>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <div className="page">
          <Barra />
          {modoDemo && (
            <p className="demo">
              <i className="ti ti-info-circle" /> Modo demo: todo se guarda solo en este navegador hasta que conectes Supabase.
            </p>
          )}
          <main>
            <PedirPerfil>
              <Routes>
                <Route path="/" element={<Feed />} />
                <Route path="/progreso" element={<Privada><Progreso /></Privada>} />
                <Route path="/perfil" element={<Privada><PerfilCargado /></Privada>} />
                <Route path="/entrar" element={<Entrar />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </PedirPerfil>
          </main>
        </div>
      </HashRouter>
    </AuthProvider>
  )
}

// Espera a saber si ya hay perfil para llenar el formulario con sus datos.
function PerfilCargado() {
  const { perfil } = useAuth()
  if (modoDemo) return <Navigate to="/" replace />
  if (perfil === undefined) return <p className="muted center">Cargando…</p>
  return <Perfil key={perfil?.id ?? 'nuevo'} />
}
