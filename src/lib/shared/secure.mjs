// Fungsi keamanan murni (tanpa pustaka luar): HMAC, hash PIN, token bertanda tangan, aturan PIN.
const enc = new TextEncoder();
const dec = new TextDecoder();

export const b64u = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = (s) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function hmacBytes(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
export async function hmacHex(secret, data) {
  return [...(await hmacBytes(secret, data))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Perbandingan waktu-tetap untuk dua string.
export function safeEqual(a, b) {
  const x = enc.encode(String(a ?? '')), y = enc.encode(String(b ?? ''));
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

// ---------- PIN ----------
// PIN dicampur dengan rahasia server (pepper) sebelum di-hash. Jadi kalau tabel bocor,
// 1 juta kemungkinan PIN tidak bisa dicoba offline tanpa rahasia itu.
async function pbkdf2(pin, pepper, salt, iterations) {
  const pre = await hmacHex(pepper, `pin|${pin}`);
  const key = await crypto.subtle.importKey('raw', enc.encode(pre), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}
export async function hashPin(pin, pepper, iterations = 120_000) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${iterations}$${b64u(salt)}$${b64u(await pbkdf2(pin, pepper, salt, iterations))}`;
}
export async function verifyPin(pin, pepper, stored) {
  const p = String(stored ?? '').split('$');
  if (p.length !== 4 || p[0] !== 'pbkdf2') return false;
  const bits = await pbkdf2(pin, pepper, unb64u(p[2]), Number(p[1]));
  return safeEqual(b64u(bits), p[3]);
}

const COMMON = new Set(['000000', '111111', '222222', '333333', '444444', '555555', '666666', '777777', '888888',
  '999999', '123456', '654321', '012345', '123123', '112233', '121212', '123321', '696969', '159753', '147258', '102030']);
function sequential(pin) {
  const d = [...pin].map(Number);
  const steps = d.slice(1).map((v, i) => v - d[i]);
  return steps.every((s) => s === 1) || steps.every((s) => s === -1);
}
export function validatePin(pin, { birthDate } = {}) {
  if (!/^\d{6}$/.test(String(pin))) return { ok: false, reason: 'PIN harus 6 angka' };
  if (COMMON.has(pin) || sequential(pin)) return { ok: false, reason: 'PIN terlalu mudah ditebak' };
  if (birthDate) {
    const [y, m, d] = birthDate.split('-');
    if ([d + m + y.slice(2), y.slice(2) + m + d, m + d + y.slice(2)].includes(pin)) {
      return { ok: false, reason: 'PIN tidak boleh berupa tanggal lahir' };
    }
  }
  return { ok: true };
}

// ---------- Token bertanda tangan (tiket singkat sebelum membuat PIN) ----------
export async function signToken(payload, secret) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  return `${body}.${b64u(await hmacBytes(secret, body))}`;
}
export async function verifyToken(token, secret, nowMs = Date.now()) {
  const [body, sig] = String(token ?? '').split('.');
  if (!body || !sig) return null;
  if (!safeEqual(b64u(await hmacBytes(secret, body)), sig)) return null;
  try {
    const payload = JSON.parse(dec.decode(unb64u(body)));
    return typeof payload.exp === 'number' && payload.exp > nowMs ? payload : null;
  } catch { return null; }
}
