import { createClient } from '@supabase/supabase-js';
const URL_ = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const KEY_ = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
// DEMO hanya jika URL kosong. URL terisi tetapi kunci kosong = salah konfigurasi, bukan demo.
export const DEMO = !URL_;
export const CONFIG_ERROR = URL_ && !KEY_ ? 'VITE_SUPABASE_ANON_KEY kosong saat build. Isi di GitHub (Settings > Secrets and variables > Actions > Variables), lalu jalankan ulang workflow.' : null;
export const supabase = DEMO || CONFIG_ERROR ? null : createClient(URL_, KEY_);
