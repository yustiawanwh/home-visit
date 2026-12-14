// Data sekolah (khusus admin) dan pengaturan. Mode DEMO memakai localStorage dan logika validasi yang sama dengan server.
import { DEMO, supabase } from './supabaseClient.js';
import { checkRows, toIsoDate, STAFF_ROLES } from './shared/admin-handler.mjs';
import { motherHash } from './shared/names.mjs';

export { STAFF_ROLES };
export const ROLE_LABEL = { wali_kelas: 'Wali kelas', guru_bk: 'Guru BK', kepsek: 'Kepala sekolah', admin: 'Admin' };
export const DEFAULT_SETTINGS = { school_name: 'SMK Brantas Karangkates', school_year: '2026/2027', school_lat: -8.1953, school_lng: 112.4528 };
const KEY = 'hv-demo-admin', SKEY = 'hv-demo-settings', PKEY = 'hv-demo-profile';
const DEMO_PEPPER = 'demo-pepper-'.repeat(4);
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 10);
const load = (k, seed) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v) return v; } catch {} const v = seed(); save(k, v); return v; };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const err = (m, status = 400) => Object.assign(new Error(m), { status });

function seed() {
  const c1 = 'c1', c2 = 'c2';
  const names = ['Aditya Pratama', 'Bunga Lestari', 'Candra Wijaya', 'Dewi Anggraini', 'Eko Saputra', 'Fitri Handayani', 'Gilang Ramadhan', 'Hana Safitri'];
  return {
    classes: [{ id: c1, name: 'X TKR 1', school_year: '2026/2027', homeroom_id: 'u-demo' }, { id: c2, name: 'X TKR 2', school_year: '2026/2027', homeroom_id: 'u-budi' }],
    students: [...names.map((n, i) => ({ id: 's' + (i + 1), nis: String(2024001 + i), full_name: n, class_id: c1, birth_date: `2008-0${(i % 9) + 1}-1${i}`, has_account: i < 6, has_pin: i < 6 })),
      { id: 's9', nis: '2024101', full_name: 'Indra Kusuma', class_id: c2, birth_date: '2008-03-21', has_account: false, has_pin: false }],
    staff: [{ id: 'u-demo', email: 'guru@demo.sch.id', full_name: 'Guru Demo', role: 'admin', last_sign_in_at: new Date().toISOString() }, { id: 'u-budi', email: 'budi@demo.sch.id', full_name: 'Budi Santoso', role: 'wali_kelas', last_sign_in_at: null }],
  };
}
const demo = () => load(KEY, seed);

async function call(action, body = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw err('Sesi berakhir. Masuk ulang.', 401);
  let res;
  try {
    res = await fetch(`${import.meta.env.VITE_SUPABASE_URL.trim().replace(/\/+$/, '')}/functions/v1/admin`, {
      method: 'POST', headers: { 'content-type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY.trim(), authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action, ...body }) });
  } catch { throw err('Tidak bisa menghubungi server. Periksa koneksi.', 0); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 404 && data.code === 'NOT_FOUND') throw err('Fungsi "admin" belum dipasang di Supabase.', 404);
  if (!res.ok) throw err(data.error ?? data.message ?? `Gagal (${res.status}).`, res.status);
  return data;
}
// Balasan harus memuat kunci yang diharapkan. Jika tidak, yang terpasang bukan kode fungsi admin (misalnya contoh bawaan Supabase).
const WRONG_FN = 'Fungsi "admin" di Supabase membalas tanpa data. Pastikan isinya adalah seluruh isi admin-satu-berkas.ts (bukan kode contoh bawaan), lalu deploy ulang.';
async function callFor(action, key, body) {
  const data = await call(action, body);
  if (!data || !(key in data)) throw err(WRONG_FN, 502);
  return data[key];
}

// ---------- pengaturan ----------
export async function getSettings() {
  if (DEMO) return { ...DEFAULT_SETTINGS, ...load(SKEY, () => ({})) };
  const { data } = await supabase.from('app_settings').select('school_name, school_year, school_lat, school_lng').eq('id', 1).maybeSingle();
  return { ...DEFAULT_SETTINGS, ...(data ?? {}) };
}
export async function saveSettings(s) {
  if (!s.school_name || s.school_name.trim().length < 3) throw err('Nama sekolah minimal 3 karakter.');
  if (!/^\d{4}\/\d{4}$/.test(s.school_year)) throw err('Tahun ajaran harus berformat 2026/2027.');
  const lat = s.school_lat === '' || s.school_lat == null ? null : Number(s.school_lat), lng = s.school_lng === '' || s.school_lng == null ? null : Number(s.school_lng);
  if ((lat != null && !(lat >= -90 && lat <= 90)) || (lng != null && !(lng >= -180 && lng <= 180))) throw err('Koordinat tidak valid.');
  const row = { school_name: s.school_name.trim(), school_year: s.school_year, school_lat: lat, school_lng: lng };
  if (DEMO) { await wait(); save(SKEY, row); return row; }
  const { error } = await supabase.from('app_settings').update({ ...row, updated_at: new Date().toISOString() }).eq('id', 1);
  if (error) throw err(error.code === '42501' ? 'Hanya admin yang boleh mengubah pengaturan sekolah.' : error.message);
  return row;
}
export async function myProfile() {
  if (DEMO) return load(PKEY, () => ({ id: 'u-demo', full_name: 'Guru Demo', role: 'admin', email: 'guru@demo.sch.id' }));
  const { data, error } = await supabase.rpc('my_profile'); if (error) throw error;
  return (Array.isArray(data) ? data[0] : data) ?? null;
}
export async function setMyName(name) {
  if (DEMO) { await wait(); const p = await myProfile(); if (name.trim().length < 2) throw err('Nama minimal 2 karakter.'); save(PKEY, { ...p, full_name: name.trim() }); return; }
  const { error } = await supabase.rpc('set_my_name', { new_name: name }); if (error) throw err(error.message);
}
export async function changePassword(pw, pw2) {
  if (pw.length < 8) throw err('Kata sandi minimal 8 karakter.');
  if (pw !== pw2) throw err('Kedua kata sandi tidak sama.');
  if (DEMO) { await wait(); return; }
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) throw err(/different from the old/i.test(error.message) ? 'Kata sandi baru harus berbeda dari yang lama.' : error.message);
}

// ---------- kelas (langsung lewat RLS admin) ----------
export async function listClasses() {
  if (DEMO) { await wait(150); return demo().classes; }
  const { data, error } = await supabase.from('classes').select('id, name, school_year, homeroom_id').order('school_year', { ascending: false }).order('name');
  if (error) throw error; return data ?? [];
}
export async function saveClass(c) {
  const name = (c.name ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2) throw err('Nama kelas wajib diisi.');
  if (!/^\d{4}\/\d{4}$/.test(c.school_year ?? '')) throw err('Tahun ajaran harus berformat 2026/2027.');
  const row = { name, school_year: c.school_year, homeroom_id: c.homeroom_id || null };
  if (DEMO) {
    await wait(); const d = demo();
    if (d.classes.some((x) => x.name === name && x.school_year === row.school_year && x.id !== c.id)) throw err('Kelas dengan nama dan tahun itu sudah ada.', 409);
    if (c.id) Object.assign(d.classes.find((x) => x.id === c.id), row); else d.classes.push({ id: uid(), ...row });
    save(KEY, d); return;
  }
  const q = c.id ? supabase.from('classes').update(row).eq('id', c.id) : supabase.from('classes').insert(row);
  const { error } = await q;
  if (error) throw err(error.code === '23505' ? 'Kelas dengan nama dan tahun itu sudah ada.' : error.code === '42501' ? 'Hanya admin yang boleh mengubah kelas.' : error.message, error.code === '23505' ? 409 : 400);
}
export async function deleteClass(id, studentCount) {
  if (studentCount > 0) throw err('Kelas masih berisi murid. Pindahkan atau hapus muridnya dulu.');
  if (DEMO) { await wait(); const d = demo(); d.classes = d.classes.filter((x) => x.id !== id); save(KEY, d); return; }
  const { error } = await supabase.from('classes').delete().eq('id', id);
  if (error) throw err(error.code === '23503' ? 'Kelas masih dipakai murid.' : error.message);
}

// ---------- murid & guru (lewat Edge Function, karena butuh hash nama ibu / akun Auth) ----------
export async function listStudents() { if (DEMO) { await wait(150); return demo().students; } return callFor('list_students', 'students'); }
export async function saveStudent(s) {
  if (!DEMO) return callFor('save_student', 'student', s);
  await wait(); const d = demo();
  const nis = String(s.nis ?? '').trim(), dob = toIsoDate(s.birth_date ?? '');
  if (!/^\d{3,20}$/.test(nis)) throw err('NIS harus angka 3-20 digit.');
  if ((s.full_name ?? '').trim().length < 2) throw err('Nama murid wajib diisi.');
  if (!s.class_id) throw err('Pilih kelas.');
  if (!dob) throw err('Tanggal lahir tidak valid.');
  if ((s.mother || !s.id) && !(await motherHash(DEMO_PEPPER, s.mother))) throw err('Nama ibu wajib diisi, minimal 3 huruf.');
  if (d.students.some((x) => x.nis === nis && x.id !== s.id)) throw err('NIS sudah dipakai murid lain.', 409);
  const row = { nis, full_name: s.full_name.trim(), class_id: s.class_id, birth_date: dob };
  if (s.id) Object.assign(d.students.find((x) => x.id === s.id), row); else d.students.push({ id: uid(), ...row, has_account: false, has_pin: false });
  save(KEY, d); return row;
}
export async function deleteStudent(id) {
  if (!DEMO) return call('delete_student', { id });
  await wait(); const d = demo(); d.students = d.students.filter((x) => x.id !== id); save(KEY, d);
}
export async function resetStudentPin(id) {
  if (DEMO) { await wait(); const d = demo(); const s = d.students.find((x) => x.id === id); if (s) s.has_pin = false; save(KEY, d); return; }
  const { error } = await supabase.rpc('reset_student_pin', { sid: id }); if (error) throw err(error.message);
}
export async function listStaff() { if (DEMO) { await wait(150); return demo().staff; } return callFor('list_staff', 'staff'); }
export async function saveStaff(s, meId) {
  if (!DEMO) return callFor('save_staff', 'staff', s);
  await wait(); const d = demo();
  if ((s.full_name ?? '').trim().length < 2) throw err('Nama guru wajib diisi.');
  if (!STAFF_ROLES.includes(s.role)) throw err('Peran tidak dikenal.');
  if (!s.id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email ?? '')) throw err('Email tidak valid.');
  if ((!s.id || s.password) && (s.password ?? '').length < 8) throw err('Kata sandi minimal 8 karakter.');
  if (s.id && s.id === meId && s.role !== 'admin') throw err('Anda tidak bisa melepas peran admin dari akun sendiri.');
  if (!s.id && d.staff.some((x) => x.email === s.email.toLowerCase())) throw err('Email sudah terdaftar.', 409);
  if (s.id) Object.assign(d.staff.find((x) => x.id === s.id), { full_name: s.full_name.trim(), role: s.role });
  else d.staff.push({ id: uid(), email: s.email.toLowerCase(), full_name: s.full_name.trim(), role: s.role, last_sign_in_at: null });
  save(KEY, d);
}
export async function deleteStaff(id, meId) {
  if (id === meId) throw err('Anda tidak bisa menghapus akun sendiri.');
  if (!DEMO) return call('delete_staff', { id });
  await wait(); const d = demo(); d.staff = d.staff.filter((x) => x.id !== id); d.classes.forEach((c) => { if (c.homeroom_id === id) c.homeroom_id = null; }); save(KEY, d);
}

// ---------- impor ----------
export async function previewImport(rows, year) {
  if (!DEMO) { const d = await call('preview_import', { rows, school_year: year }); if (!d?.summary) throw err(WRONG_FN, 502); return d; }
  await wait(300); const d = demo();
  const { ok, problems } = await checkRows(rows, DEMO_PEPPER);
  const have = new Set(d.students.map((s) => s.nis)), cls = new Set(d.classes.filter((c) => c.school_year === year).map((c) => c.name));
  const perKelas = {}, g = new Map();
  for (const r of ok) { perKelas[r.kelas] = (perKelas[r.kelas] ?? 0) + 1; const k = r.dob + r.h; g.set(k, (g.get(k) ?? 0) + 1); }
  return { summary: { total: rows.length, siap: ok.length, bermasalah: problems.length, baru: ok.filter((r) => !have.has(r.nis)).length, diperbarui: ok.filter((r) => have.has(r.nis)).length, kelasBaru: Object.keys(perKelas).filter((k) => !cls.has(k)).sort(), perKelas, perluNis: [...g.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0) }, problems: problems.slice(0, 200) };
}
export async function runImport(rows, year) {
  if (!DEMO) { const d = await call('import', { rows, school_year: year }); if (d?.imported == null) throw err(WRONG_FN, 502); return d; }
  await wait(500); const d = demo(); const { ok, problems } = await checkRows(rows, DEMO_PEPPER);
  if (!ok.length) throw err('Tidak ada baris yang bisa diimpor.');
  for (const r of ok) {
    let c = d.classes.find((x) => x.name === r.kelas && x.school_year === year);
    if (!c) { c = { id: uid(), name: r.kelas, school_year: year, homeroom_id: null }; d.classes.push(c); }
    const s = d.students.find((x) => x.nis === r.nis);
    if (s) Object.assign(s, { full_name: r.name, class_id: c.id, birth_date: r.dob });
    else d.students.push({ id: uid(), nis: r.nis, full_name: r.name, class_id: c.id, birth_date: r.dob, has_account: false, has_pin: false });
  }
  save(KEY, d); return { imported: ok.length, skipped: problems.length, classes: new Set(ok.map((r) => r.kelas)).size, addresses: ok.filter((r) => r.jalan).length };
}
export function resetAdminDemo() { try { [KEY, SKEY, PKEY].forEach((k) => localStorage.removeItem(k)); } catch {} }
