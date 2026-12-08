import { createClient } from '@supabase/supabase-js';
export const DEMO = !import.meta.env.VITE_SUPABASE_URL;
export const supabase = DEMO ? null : createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
