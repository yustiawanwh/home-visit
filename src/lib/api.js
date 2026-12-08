// Satu pintu untuk semua data. Mode DEMO (tanpa Supabase) menyimpan di localStorage agar seluruh alur bisa dicoba.
import { DEMO, supabase } from './supabaseClient.js';
import * as real from './studentLogin.js';

const KEY = 'hv-demo';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const save = (patch) => { const d = { ...load(), ...patch }; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} return d; };
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));

const WEAK = (p) => /^(\d)\1{5}$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p) || ['123123', '121212', '112233'].includes(p);
const dobPins = (d) => { if (!d) return []; const [y, m, dd] = d.split('-'); return [dd + m + y.slice(2), y.slice(2) + m + dd, m + dd + y.slice(2)]; };
export const pinProblem = (pin, birthDate) => (!/^\d{6}$/.test(pin) ? 'PIN harus enam angka.' : WEAK(pin) ? 'PIN terlalu mudah ditebak.' : dobPins(birthDate).includes(pin) ? 'PIN tidak boleh berupa tanggal lahir.' : null);

const fail = (message, status, data = {}) => Object.assign(new Error(message), { status, data });
const GENERIC = 'Data tidak cocok. Periksa lagi atau hubungi wali kelas.';

// ---------- login ----------
export async function verifyIdentity({ mother, birthDate, nis }) {
  if (!DEMO) return real.verifyIdentity({ mother, birthDate, nis });
  await wait();
  const d = load(); const m = mother.toLowerCase();
  if (m.replace(/[^a-z]/g, '').length < 3) throw fail(GENERIC, 401);
  if (m.includes('kembar') && !nis) throw fail('Perlu NIS', 409, { need_nis: true });
  if (d.pin && !nis && !m.includes('kembar')) throw fail('Akun sudah aktif', 409, { has_pin: true });
  return { setup_token: 'demo', birthDate };
}
export async function setPin(token, pin) { if (!DEMO) return real.setPin(token, pin); await wait(); save({ pin, nis: load().nis ?? '2024001' }); }
export async function loginWithPin(nis, pin) {
  if (!DEMO) return real.loginWithPin(nis, pin);
  await wait(); const d = load();
  if (d.lockUntil && d.lockUntil > Date.now()) throw fail('Akun dikunci sementara.', 423);
  if (d.pin !== pin) {
    const t = (d.tries ?? 0) + 1;
    if (t >= 5) { save({ tries: 0, lockUntil: Date.now() + 15 * 60000 }); throw fail('Akun dikunci sementara.', 423); }
    save({ tries: t }); throw fail(`NIS atau PIN salah. Sisa percobaan ${5 - t}.`, 401);
  }
  save({ tries: 0 });
}
export async function logout() { if (!DEMO) await supabase.auth.signOut(); }

// ---------- profil & data murid ----------
export async function getMe() {
  if (DEMO) { const d = load(); if (!d.pin) return null; return { name: 'Aditya Pratama', nis: d.nis, religion: d.religion ?? null, onboarded: !!d.onboarded, surveyDone: !!d.surveyDone, address: d.address ?? null, slots: d.slots ?? [] }; }
  const { data: { session } } = await supabase.auth.getSession(); if (!session) return null;
  const { data: s, error } = await supabase.from('students').select('id,nis,full_name,religion,first_login_done').eq('user_id', session.user.id).single();
  if (error) throw error;
  const [loc, slots, st] = await Promise.all([
    supabase.from('home_locations').select('*').eq('student_id', s.id).maybeSingle(),
    supabase.from('availability_slots').select('weekday,start_time,end_time').eq('student_id', s.id),
    supabase.from('survey_status').select('submitted_at').eq('student_id', s.id).maybeSingle(),
  ]);
  const l = loc.data;
  return {
    id: s.id, name: s.full_name, nis: s.nis, religion: s.religion === 'islam' ? 'Islam' : s.religion === 'non_islam' ? 'Non-Islam' : null,
    onboarded: s.first_login_done, surveyDone: !!st.data?.submitted_at,
    address: l ? { jalan: l.street, rt: l.rt_rw ?? '', desa: l.village ?? '', kec: l.district ?? '', patokan: l.landmark ?? '', lat: l.lat, lng: l.lng } : null,
    slots: (slots.data ?? []).map((x) => ({ n: x.weekday, from: x.start_time.slice(0, 5), to: x.end_time.slice(0, 5) })),
  };
}
export async function saveAddress(me, a) {
  if (DEMO) { save({ address: a }); return; }
  const { error } = await supabase.from('home_locations').upsert({ student_id: me.id, street: a.jalan, rt_rw: a.rt, village: a.desa, district: a.kec, landmark: a.patokan || null, lat: a.lat ?? null, lng: a.lng ?? null, verified_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { onConflict: 'student_id' });
  if (error) throw error;
}
export async function saveSlots(me, slots) {
  if (DEMO) { save({ slots }); return; }
  const del = await supabase.from('availability_slots').delete().eq('student_id', me.id); if (del.error) throw del.error;
  if (slots.length) { const { error } = await supabase.from('availability_slots').insert(slots.map((s) => ({ student_id: me.id, weekday: s.n, start_time: s.from, end_time: s.to }))); if (error) throw error; }
}
export async function saveReligion(me, label) {
  if (DEMO) { save({ religion: label }); return; }
  const { error } = await supabase.from('students').update({ religion: label === 'Islam' ? 'islam' : 'non_islam' }).eq('id', me.id); if (error) throw error;
}
export async function markOnboarded(me) {
  if (DEMO) { save({ onboarded: true }); return; }
  const { error } = await supabase.from('students').update({ first_login_done: true }).eq('id', me.id); if (error) throw error;
}

// ---------- survey ----------
export async function submitSurvey(me, answers, family) {
  if (DEMO) { await wait(); save({ surveyDone: true, answers, family }); return; }
  const rows = Object.entries(answers).map(([item_key, a]) => ({ student_id: me.id, layer: 'murid', item_key, value: a.value ?? null, tidy: a.tidy ?? null, note: null, updated_at: new Date().toISOString() }));
  if (rows.length) { const { error } = await supabase.from('survey_answers').upsert(rows, { onConflict: 'student_id,layer,item_key' }); if (error) throw error; }
  const f = await supabase.from('family_profile').upsert({ student_id: me.id, parent_job: family.job || null, dependents: family.dependents === '' ? null : Number(family.dependents), plan: family.plan || null, plan_detail: (family.plan && family.plan !== 'belum_tahu' ? family.detail?.trim().slice(0, 80) : '') || null, note: family.note || null, updated_at: new Date().toISOString() }, { onConflict: 'student_id' });
  if (f.error) throw f.error;
  const { error } = await supabase.rpc('submit_survey'); if (error) throw error;
}
export async function resetDemo() { try { localStorage.removeItem(KEY); } catch {} }
export const isDemo = DEMO;
