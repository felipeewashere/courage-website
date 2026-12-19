import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// null until the two env vars are set; the site then runs on the built-in seed data.
export const supabase = url && key ? createClient(url, key) : null
