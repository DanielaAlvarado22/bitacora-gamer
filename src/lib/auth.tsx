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
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(modoDemo ? perfilDemo : undefined)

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

  const recargarPerfil = useCallback(async () => {
    if (!supabase) return
    if (!user) return setPerfil(null)
    try {
      setPerfil(await obtenerPerfil(user.id))
    } catch {
      setPerfil(null)
    }
  }, [user])

  useEffect(() => {
    if (!supabase) return
    setPerfil(undefined)
    recargarPerfil()
  }, [recargarPerfil])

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
