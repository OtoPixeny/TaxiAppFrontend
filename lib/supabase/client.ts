import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  let supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (supabaseUrl.includes('urnudodtwuduggewgxnd')) {
    supabaseUrl = 'http://127.0.0.1:54321'
  }

  return createBrowserClient(
    supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
