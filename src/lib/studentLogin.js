// src/lib/studentLogin.js (Vite)
// Alur layar:
//   1. Layar login (nama ibu + tanggal lahir) -> verifyIdentity()
//        - hasil { setup_token }      -> layar "Buat PIN" -> setPin()
//        - galat 409 dengan data.need_nis -> tampilkan kolom NIS, panggil lagi dengan nis
//        - galat 409 dengan data.has_pin  -> arahkan ke layar "NIS + PIN"
//   2. Berikutnya: loginWithPin(nis, pin). Sesi tersimpan, jadi murid jarang perlu masuk ulang.
import { supabase } from './supabaseClient.js';

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/student-login`;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

async function call(body) {
  let res;
  try {
    res = await fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json', apikey: ANON }, body: JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error('Tidak ada koneksi. Coba lagi.'), { status: 0, data: {} });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Gagal. Coba lagi.'), { status: res.status, data });
  return data;
}

async function adopt(session) {
  const { error } = await supabase.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
  if (error) throw error;
}

// birthDate: 'YYYY-MM-DD' (nilai langsung dari <input type="date">)
export const verifyIdentity = ({ mother, birthDate, nis }) =>
  call({ action: 'verify', mother, birth_date: birthDate, ...(nis ? { nis } : {}) });

export async function setPin(setupToken, pin) {
  const { session } = await call({ action: 'set_pin', setup_token: setupToken, pin });
  await adopt(session);
}

export async function loginWithPin(nis, pin) {
  const { session } = await call({ action: 'login', nis, pin });
  await adopt(session);
}
