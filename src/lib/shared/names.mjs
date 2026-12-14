// Normalisasi nama ibu + hash. DIPAKAI BERSAMA oleh Edge Function dan skrip impor,
// supaya hasil hash keduanya selalu sama. Jangan ubah salah satu tanpa mengimpor ulang data murid.
import { hmacHex } from './secure.mjs';

// Gelar dan sapaan yang dibuang, karena orang menulisnya berbeda-beda.
// Karena sumber data dan input murid sama-sama dinormalkan, membuang token tidak merusak pencocokan.
const TITLES = new Set([
  'hj', 'hajjah', 'haji', 'h', 'ibu', 'bu', 'ny', 'nyonya', 'mrs',
  'almh', 'alm', 'almarhumah', 'dra', 'drs', 'dr',
  'spd', 'se', 'skom', 'skm', 'sag', 'sh', 'mpd', 'mm', 'amd', 'st', 's', 'pd', 'kom',
]);

export function normalizeName(input) {
  return String(input ?? '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !TITLES.has(t))
    .join(' ');
}

// Mengembalikan null jika nama terlalu pendek setelah dinormalkan.
export async function motherHash(pepper, name) {
  const n = normalizeName(name);
  if (n.length < 3) return null;
  return hmacHex(pepper, `mother|${n}`);
}
