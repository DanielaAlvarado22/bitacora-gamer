import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, modoDemo } from './supabase'
import { obtenerPerfil, type Perfil } from './api'
import { config } from '../config'

type Auth = {
  listo: boolean
  conSesion: boolean
  user: User | null
  // undefined = cargando, null = todavía no crea su perfil
  perfil: Perfil | null | undefined
  recargarPerfil: () => Promise<void>
}

const perfilDemo: Perfil = { id: 'demo', name: config.nombre, color: 'pink' }
const Ctx = createContext<Auth>({ listo: false, conSesion: false, user: null, perfil: undefined, recargarPerfil: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [listo, setListo] = useState(modoDemo)
  const [user, setUser] = useState<User | null>(null)
  // Guardamos de qué usuario es el perfil: así, justo después de iniciar sesión,
  // no se confunde "todavía no lo cargo" con "no tiene perfil".
  const [cargado, setCargado] = useState<{ uid: string; perfil: Perfil | null } | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setListo(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setUser(s?.user ?? null)
      setListo(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = user?.id
  const recargarPerfil = useCallback(async () => {
    if (!supabase || !uid) return
    try {
      setCargado({ uid, perfil: await obtenerPerfil(uid) })
    } catch {
      // Si falla la red no asumimos que no tiene perfil; se queda "cargando".
    }
  }, [uid])

  useEffect(() => {
    recargarPerfil()
  }, [recargarPerfil])

  const perfil = modoDemo ? perfilDemo : cargado && cargado.uid === uid ? cargado.perfil : undefined
  const valor: Auth = { listo, conSesion: modoDemo || !!user, user, perfil, recargarPerfil }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

export const iniciales = (nombre: string) =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || '?'
