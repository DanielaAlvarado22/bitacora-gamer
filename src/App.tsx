import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { modoDemo, supabase } from './lib/supabase'
import { config } from './config'
import Feed from './pages/Feed'
import Progreso from './pages/Progreso'
import Entrar from './pages/Entrar'

function Privada({ children }: { children: React.ReactNode }) {
  const { listo, esAdmin } = useAuth()
  if (!listo) return <p className="muted center">Cargando…</p>
  return esAdmin ? children : <Navigate to="/entrar" replace />
}

function Barra() {
  const { esAdmin } = useAuth()
  return (
    <header className="topbar">
      <NavLink to="/" className="brand">
        <i className="ti ti-device-gamepad-2" /> {config.titulo}
      </NavLink>
      <nav className="tabs">
        <NavLink to="/" end className="tab blog"><i className="ti ti-news" /> Bitácora</NavLink>
        <NavLink to="/progreso" className="tab prog"><i className="ti ti-lock" /> Mi progreso</NavLink>
        {!modoDemo && esAdmin && (
          <button className="icon-btn" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => supabase!.auth.signOut()}>
            <i className="ti ti-logout" />
          </button>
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
            <Routes>
              <Route path="/" element={<Feed />} />
              <Route path="/progreso" element={<Privada><Progreso /></Privada>} />
              <Route path="/entrar" element={<Entrar />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </AuthProvider>
  )
}
