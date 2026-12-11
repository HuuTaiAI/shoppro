import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL || 'https://sypbtuponjosimcbikjz.supabase.co'
const key = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_QgSs9yYBA9-uwsHpYT062g_hJi4Oi7C'
export const supabase = createClient(url, key)
