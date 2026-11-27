import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Sin variables de entorno la app corre en "modo demo" y guarda todo en el navegador.
export const supabase = url && key ? createClient(url, key) : null
export const modoDemo = !supabase
