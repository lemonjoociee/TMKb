import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pjyskojqjxpxxphkwfje.supabase.co/rest/v1/';
const supabaseAnonKey = 'sb_publishable_V5AvM3FigwNxU7l2pu7ibw_m1hVZVUA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);