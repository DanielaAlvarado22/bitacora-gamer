import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, modoDemo } from './supabase'

type Auth = { listo: boolean; esAdmin: boolean; user: User | null }
const Ctx = createContext<Auth>({ listo: false, esAdmin: false, user: null })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Auth>({ listo: modoDemo, esAdmin: modoDemo, user: null })

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) =>
      setEstado({ listo: true, esAdmin: !!data.session, user: data.session?.user ?? null }),
    )
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setEstado({ listo: true, esAdmin: !!s, user: s?.user ?? null }))
    return () => data.subscription.unsubscribe()
  }, [])

  return <Ctx.Provider value={estado}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
