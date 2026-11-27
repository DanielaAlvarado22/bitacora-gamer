import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function Entrar() {
  const { conSesion } = useAuth()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  if (conSesion) return <Navigate to="/progreso" replace />

  async function entrar(e: FormEvent) {
    e.preventDefault()
    if (!email || !pass) return setError('Escribe tu correo y contraseña.')
    setCargando(true)
    const { error } = await supabase!.auth.signInWithPassword({ email, password: pass })
    setCargando(false)
    if (error) setError('Correo o contraseña incorrectos.')
  }

  return (
    <form className="card login" onSubmit={entrar}>
      <i className="ti ti-lock big-icon" />
      <h1>Tu espacio privado</h1>
      <p className="muted">Inicia sesión para ver tu progreso y publicar en tu bitácora.</p>
      <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} placeholder="nombre@correo.com" autoComplete="email" />
      <input type="password" value={pass} onChange={(e) => { setPass(e.target.value); setError('') }} placeholder="Contraseña" autoComplete="current-password" />
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={cargando}>{cargando ? 'Entrando…' : 'Entrar'}</button>
    </form>
  )
}
