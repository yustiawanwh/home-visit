import { createClient } from '@supabase/supabase-js';
const URL_ = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const KEY_ = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
// DEMO hanya jika URL kosong. URL terisi tetapi kunci kosong = salah konfigurasi, bukan demo.
export const DEMO = !URL_;
const badKey = KEY_ && !/^[A-Za-z0-9._-]+$/.test(KEY_);
const badUrl = URL_ && !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(URL_.replace(/\/+$/, ''));
export const CONFIG_ERROR = URL_ && !KEY_ ? 'VITE_SUPABASE_ANON_KEY kosong saat build. Isi di GitHub (Settings > Secrets and variables > Actions > Variables), lalu jalankan ulang workflow.'
  : badKey ? 'VITE_SUPABASE_ANON_KEY berisi karakter yang tidak sah (spasi, baris baru, atau tanda kutip). Hapus variabelnya, tempel ulang kunci dari Supabase (Project Settings > API) tanpa tanda kutip, lalu jalankan ulang workflow.'
  : badUrl ? 'VITE_SUPABASE_URL tidak sah. Isinya harus persis seperti https://xxxx.supabase.co tanpa garis miring atau jalur di belakangnya.'
  : null;
export const supabase = DEMO || CONFIG_ERROR ? null : createClient(URL_.replace(/\/+$/, ''), KEY_);
