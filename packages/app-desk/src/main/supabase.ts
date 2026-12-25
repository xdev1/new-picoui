import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

export { supabase };

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;

/** The one Supabase client of the page; `null` while `.env.local` does not name the instance. */
const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
