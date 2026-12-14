// Data wali kelas. Mode DEMO memakai data contoh di localStorage; mode asli memakai Supabase (RLS memastikan hanya kelasnya sendiri).
import { DEMO, supabase } from './supabaseClient.js';

export const SCHOOL = { lat: -8.1953, lng: 112.4528 }; // cadangan bila koordinat belum diisi di Pengaturan
export const schoolPoint = (st) => (st?.school_lat != null && st?.school_lng != null ? { lat: Number(st.school_lat), lng: Number(st.school_lng) } : SCHOOL);
const KEY = 'hv-demo-guru', ROLE = 'hv-demo-role';
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const day = (n, h = 9) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); };

function seed() {
  const m = (a) => Object.fromEntries(a);
  const full = { tempat_ibadah: { value: 'ada', tidy: 'rapi' }, meja_belajar: { value: 'ada', tidy: 'rapi_sekali' }, kamar_mandi: { value: 'ada', tidy: 'rapi' }, tempat_tidur: { value: 'ada', tidy: 'tidak_rapi' }, stiker_keluarga_besar_smk: { value: 'tidak_ada' }, salim: { value: 'salim' }, tepat_waktu: { value: 'tepat_waktu' }, seragam: { value: 'lengkap_dan_rapi' }, membantu_ortu: { value: 'selalu' }, penggunaan_hp: { value: 'sewajarnya' } };
  const S = (i, name, extra) => ({ id: 's' + i, nis: String(2024000 + i), name, religion: 'Islam', address: null, slots: [], surveyDone: false, answers: {}, wali: {}, family: null, econ: null, visit: null, ...extra });
  return { className: 'X TKR 1', students: [
    S(1, 'Aditya Pratama', { address: { jalan: 'Jl. Raya Karangkates', rt: '003 / 005', desa: 'Karangkates', kec: 'Sumberpucung', lat: -8.1985, lng: 112.4571 }, slots: [{ n: 6, from: '09:00', to: '11:00' }], surveyDone: true, answers: full, family: { job: 'Petani', dependents: 4, plan: 'kerja', detail: 'Otomotif' }, visit: { status: 'terjadwal', at: day(3) } }),
    S(2, 'Bunga Lestari', { address: { jalan: 'Dsn. Krajan', rt: '001 / 002', desa: 'Kromengan', kec: 'Kromengan', lat: -8.2201, lng: 112.4802 }, slots: [{ n: 3, from: '15:00', to: '17:00' }], surveyDone: true, answers: full, family: { job: 'Pedagang', dependents: 3, plan: 'kuliah', detail: 'Pendidikan Teknik' } }),
    S(3, 'Candra Wijaya', { address: { jalan: 'Jl. Melati', rt: '002 / 001', desa: 'Karangkates', kec: 'Sumberpucung', lat: -8.1941, lng: 112.4499 }, slots: [{ n: 5, from: '13:00', to: '15:00' }], surveyDone: true, answers: full, wali: m(Object.keys(full).map((k) => [k, 'sesuai'])), family: { job: 'Buruh', dependents: 5, plan: 'wirausaha', detail: 'Bengkel' }, econ: { level: 3, note: '' }, visit: { status: 'selesai', at: day(-5) } }),
    S(4, 'Dewi Anggraini', { address: { jalan: 'Jl. Mawar', rt: '004 / 003', desa: 'Senggreng', kec: 'Sumberpucung', lat: -8.2102, lng: 112.4388 }, slots: [{ n: 1, from: '15:00', to: '17:00' }] }),
    S(5, 'Eko Saputra', { religion: 'Non-Islam', address: { jalan: 'Dsn. Wetan', rt: '004 / 001', desa: 'Sumberpucung', kec: 'Sumberpucung', lat: -8.2333, lng: 112.4701 }, slots: [{ n: 2, from: '16:00', to: '18:00' }], surveyDone: true, answers: { ...full, tempat_ibadah: undefined }, family: { job: 'Karyawan', dependents: 2, plan: 'kerja', detail: 'Manufaktur' } }),
    S(6, 'Fitri Handayani', { address: { jalan: 'Jl. Anggrek', rt: '001 / 002', desa: 'Karangkates', kec: 'Sumberpucung', lat: -8.1925, lng: 112.4551 }, slots: [{ n: 6, from: '10:00', to: '12:00' }], surveyDone: true, answers: full, family: { job: 'Guru honorer', dependents: 3, plan: 'kuliah', detail: 'Teknik Mesin' }, visit: { status: 'terjadwal', at: day(4, 10) } }),
    S(7, 'Gilang Ramadhan', { address: { jalan: 'Dsn. Kulon', rt: '002 / 004', desa: 'Kromengan', kec: 'Kromengan', lat: null, lng: null } }),
    S(8, 'Hana Safitri', { address: { jalan: 'Jl. Kenanga', rt: '003 / 001', desa: 'Senggreng', kec: 'Sumberpucung', lat: -8.2054, lng: 112.4422 }, slots: [{ n: 4, from: '14:00', to: '16:00' }], surveyDone: true, answers: full, family: { job: 'Nelayan', dependents: 6, plan: 'belum_tahu', detail: '' } }),
  ].map((s) => { s.answers = Object.fromEntries(Object.entries(s.answers).filter(([, v]) => v)); s.photos = s.id === 's1' ? [{ id: 'd1', key: 'tempat_ibadah', demo: ph('Tempat ibadah', '#2d64a8', '#1f4e8c') }, { id: 'd2', key: 'meja_belajar', demo: ph('Meja belajar 1', '#3b7a57', '#1f4e3a') }, { id: 'd3', key: 'meja_belajar', demo: ph('Meja belajar 2', '#8a6d3b', '#5c451a') }, { id: 'd4', key: 'tempat_tidur', demo: ph('Tempat tidur', '#7a3b6d', '#4e1f45') }] : []; return s; }) };
}
const ph = (label, c1, c2) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><text x="320" y="250" font-family="sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">${label}</text><text x="320" y="292" font-family="sans-serif" font-size="20" fill="#fff" opacity=".8" text-anchor="middle">foto contoh (demo)</text></svg>`);
const loadDemo = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch {} const d = seed(); saveDemo(d); return d; };
const saveDemo = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };

export async function currentRole() {
  if (DEMO) { try { return localStorage.getItem(ROLE) === 'guru' ? 'guru' : null; } catch { return null; } }
  const { data: { session } } = await supabase.auth.getSession(); if (!session) return null;
  const { data } = await supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle();
  return data && ['wali_kelas', 'admin'].includes(data.role) ? 'guru' : null;
}
export async function guruLogin(email, password) {
  if (DEMO) { await wait(); if (!email || !password) throw new Error('Isi email dan kata sandi.'); try { localStorage.setItem(ROLE, 'guru'); } catch {} return; }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) console.error('[login guru]', error, error?.cause ?? '');
  if (error) {
    const m = (error.message ?? '').toLowerCase();
    if (error.code === 'email_provider_disabled' || m.includes('email logins are disabled') || m.includes('provider is not enabled')) throw new Error('Login email dimatikan di Supabase. Aktifkan di Authentication > Sign In / Providers > Email (Enable Email provider), dan matikan hanya "Allow new users to sign up".');
    if (error.code === 'validation_failed' || error.status === 422) throw new Error('Permintaan ditolak Supabase (422). Periksa format email dan pastikan kata sandi terisi. Detail: ' + (error.message ?? ''));
    if (m.includes('email not confirmed')) throw new Error('Email akun ini belum dikonfirmasi. Di Supabase: Authentication > Users, buka akun lalu konfirmasi (atau buat ulang dengan Auto Confirm).');
    if (m.includes('invalid login')) throw new Error('Email atau kata sandi salah. Pastikan tidak ada spasi di awal/akhir, dan akun dibuat dengan kata sandi.');
    if (m.includes('api key') || error.status === 401 || error.status === 403) throw new Error('Kunci Supabase di aplikasi tidak dikenali. Periksa VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY, lalu jalankan ulang deploy.');
    if (m.includes('failed to fetch') || error.status === 0) throw new Error('Permintaan ke Supabase tidak terkirim. Detail: ' + (error.message || 'tanpa keterangan') + '. Buka F12 > Console untuk keterangan lengkap.');
    throw new Error('Gagal masuk: ' + (error.message ?? 'galat tidak dikenal'));
  }
  if ((await currentRole()) !== 'guru') { await supabase.auth.signOut(); throw new Error('Berhasil masuk, tetapi akun ini belum terdaftar sebagai wali kelas. Jalankan: insert into profiles(id, role, full_name) values (UUID-AKUN, \'wali_kelas\', \'Nama Guru\');'); }
}
export async function guruLogout() { if (DEMO) { try { localStorage.removeItem(ROLE); } catch {} return; } await supabase.auth.signOut(); }

export async function loadClass() {
  if (DEMO) { await wait(200); return loadDemo(); }
  const { data: { user } } = await supabase.auth.getUser();
  const { data: cls, error } = await supabase.from('classes').select('id,name').eq('homeroom_id', user.id).order('school_year', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error; if (!cls) return { className: '-', students: [] };
  const { data: st, error: e2 } = await supabase.from('students').select('id,nis,full_name,religion').eq('class_id', cls.id).order('full_name'); if (e2) throw e2;
  const ids = st.map((s) => s.id); const inn = (t, c = '*') => supabase.from(t).select(c).in('student_id', ids);
  const [loc, av, ss, vi, an, fp, ec, ph2] = await Promise.all([inn('home_locations'), inn('availability_slots'), inn('survey_status'), inn('visits'), inn('survey_answers'), inn('family_profile'), inn('economic_assessment'), supabase.from('survey_photos').select('id,student_id,item_key,created_at').in('student_id', ids).is('deleted_at', null).order('created_at')]);
  const by = (r) => (r.data ?? []).reduce((m, x) => { (m[x.student_id] ??= []).push(x); return m; }, {});
  const PH = by(ph2), L = by(loc), A = by(av), S = by(ss), V = by(vi), N = by(an), F = by(fp), E = by(ec);
  return { className: cls.name, students: st.map((s) => {
    const l = L[s.id]?.[0], v = (V[s.id] ?? []).filter((x) => !['dibatalkan'].includes(x.status)).sort((a, b) => (b.scheduled_at ?? '').localeCompare(a.scheduled_at ?? ''))[0];
    const answers = {}, wali = {}; for (const r of N[s.id] ?? []) { if (r.layer === 'murid') answers[r.item_key] = { value: r.value, tidy: r.tidy }; else wali[r.item_key] = r.match_status; }
    const f = F[s.id]?.[0], e = E[s.id]?.[0];
    return { id: s.id, nis: s.nis, name: s.full_name, religion: s.religion === 'islam' ? 'Islam' : s.religion === 'non_islam' ? 'Non-Islam' : null,
      address: l ? { jalan: l.street, rt: l.rt_rw ?? '', desa: l.village ?? '', kec: l.district ?? '', lat: l.lat, lng: l.lng } : null,
      slots: (A[s.id] ?? []).map((x) => ({ n: x.weekday, from: x.start_time.slice(0, 5), to: x.end_time.slice(0, 5) })).sort((a, b) => a.n - b.n),
      surveyDone: !!S[s.id]?.[0]?.submitted_at, answers, wali, family: f ? { job: f.parent_job, dependents: f.dependents, plan: f.plan, detail: f.plan_detail ?? '' } : null,
      econ: e ? { level: e.level, note: e.note ?? '' } : null, photos: (PH[s.id] ?? []).map((x) => ({ id: x.id, key: x.item_key })), visit: v ? { id: v.id, status: v.status, at: v.scheduled_at } : null };
  }) };
}

export async function setMatch(cls, stu, key, status) {
  stu.wali[key] = status;
  if (DEMO) return saveDemo(cls);
  const { data: { user } } = await supabase.auth.getUser(); void user;
  const { error } = await supabase.from('survey_answers').upsert({ student_id: stu.id, layer: 'wali', item_key: key, match_status: status, updated_at: new Date().toISOString() }, { onConflict: 'student_id,layer,item_key' }); if (error) throw error;
}
export async function setEcon(cls, stu, level, note) {
  stu.econ = { level, note };
  if (DEMO) return saveDemo(cls);
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from('economic_assessment').upsert({ student_id: stu.id, level, note: note || null, assessed_by: user.id, assessed_at: new Date().toISOString() }, { onConflict: 'student_id' }); if (error) throw error;
}
export async function scheduleVisit(cls, stu, iso) {
  if (DEMO) { stu.visit = { status: 'terjadwal', at: iso }; return saveDemo(cls); }
  const { data: { user } } = await supabase.auth.getUser();
  if (stu.visit?.id && ['menunggu', 'terjadwal'].includes(stu.visit.status)) { const { error } = await supabase.from('visits').update({ scheduled_at: iso, status: 'terjadwal' }).eq('id', stu.visit.id); if (error) throw error; stu.visit = { ...stu.visit, status: 'terjadwal', at: iso }; return; }
  const { data, error } = await supabase.from('visits').insert({ student_id: stu.id, scheduled_at: iso, status: 'terjadwal', created_by: user.id }).select('id').single(); if (error) throw error;
  stu.visit = { id: data.id, status: 'terjadwal', at: iso };
}
export async function finishVisit(cls, stu, note) {
  if (DEMO) { stu.visit = { ...stu.visit, status: 'selesai' }; return saveDemo(cls); }
  const { error } = await supabase.from('visits').update({ status: 'selesai', note: note || null }).eq('id', stu.visit.id); if (error) throw error; stu.visit = { ...stu.visit, status: 'selesai' };
}
export async function resetPin(stu) {
  if (DEMO) { await wait(); return; }
  const { error } = await supabase.rpc('reset_student_pin', { sid: stu.id }); if (error) throw error;
}
export async function resetGuruDemo() { try { localStorage.removeItem(KEY); } catch {} }

// ---------- turunan ----------
export const statusOf = (s) => (s.visit?.status === 'selesai' ? 'Selesai' : s.visit?.status === 'terjadwal' ? 'Terjadwal' : s.surveyDone ? 'Menunggu' : 'Belum survey');
export const verifiedCount = (s) => Object.keys(s.answers).filter((k) => s.wali[k]).length;
export function km(a, b) { if (a?.lat == null || b?.lat == null) return null; const R = 6371, r = (x) => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng); const q = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); }
export const mapsTo = (a) => (a?.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}&travelmode=driving` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([a?.jalan, a?.desa, a?.kec].filter(Boolean).join(', '))}`);
export function mapsRoute(list) { const pts = list.filter((s) => s.address?.lat != null).slice(0, 10); if (!pts.length) return null; const last = pts[pts.length - 1].address, mid = pts.slice(0, -1).map((s) => `${s.address.lat},${s.address.lng}`).join('|'); return `https://www.google.com/maps/dir/?api=1&destination=${last.lat},${last.lng}${mid ? '&waypoints=' + encodeURIComponent(mid) : ''}&travelmode=driving`; }

export const PLAN = { kerja: 'Kerja', kuliah: 'Kuliah', wirausaha: 'Wirausaha', belum_tahu: 'Belum tahu' };
export const DETAIL_LABEL = { kerja: 'Bidang pekerjaan', kuliah: 'Jurusan', wirausaha: 'Bidang usaha' };
// Ringkasan prospek: jumlah per rencana, lalu per bidang/jurusan (huruf besar-kecil dan spasi disamakan).
export function prospek(students) {
  const out = { total: students.length, answered: 0, plans: { kerja: [], kuliah: [], wirausaha: [], belum_tahu: [] }, none: [] };
  for (const s of students) { const p = s.family?.plan; if (!p) { out.none.push(s); continue; } out.answered++; out.plans[p].push(s); }
  const groups = (list) => { const m = new Map(); for (const s of list) { const raw = (s.family.detail ?? '').trim().replace(/\s+/g, ' '); const key = raw.toLowerCase() || '(belum diisi)'; const g = m.get(key) ?? { label: raw || 'Belum diisi', n: 0, students: [] }; g.n++; g.students.push(s); m.set(key, g); } return [...m.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)); };
  out.groups = { kerja: groups(out.plans.kerja), kuliah: groups(out.plans.kuliah), wirausaha: groups(out.plans.wirausaha) };
  return out;
}

// Alamat gambar yang bisa dipasang di <img>. Mode asli mengambil lewat fungsi `photos` (butuh login), hasilnya blob sementara.
export async function photoUrl(p) {
  if (DEMO) return p.demo;
  const { fetchPhotoUrl } = await import('./uploadPhoto.js');
  return fetchPhotoUrl(p.id);
}
