import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://pjyskojqjxpxxphkwfje.supabase.co';

const supabaseAnonKey =
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  'sb_publishable_V5AvM3FigwNxU7l2pu7ibw_m1hVZVUA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});