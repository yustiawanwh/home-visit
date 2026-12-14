// Logika Edge Function `admin`: impor murid, data murid, akun guru.
// Hanya akun dengan peran 'admin'. Nama ibu di-hash di sini dengan MOTHER_PEPPER (sama dengan student-login).
import { motherHash } from './names.mjs';

export const STAFF_ROLES = ['wali_kelas', 'guru_bk', 'kepsek', 'admin'];
const MAX_ROWS = 3000;
const clean = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');

export function toIsoDate(v) {
  const s = clean(v); let y, m, d, x;
  if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) [, y, m, d] = x;
  else if ((x = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s))) [, d, m, y] = x;
  else return null;
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const t = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(t.getTime()) || !t.toISOString().startsWith(iso)) return null;
  const yr = Number(y); return yr >= 1990 && yr <= 2030 ? iso : null;
}
const NIS = /^\d{3,20}$/;
const YEAR = /^\d{4}\/\d{4}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Periksa baris impor; mengembalikan { ok, problems } tanpa menyentuh database.
export async function checkRows(rows, pepper) {
  const ok = [], problems = [], seen = new Set();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] ?? {}, line = Number(r._line) || i + 2, nis = clean(r.nis);
    const bad = (why) => problems.push({ line, nis: nis || '(kosong)', why });
    if (!NIS.test(nis)) { bad('NIS harus angka 3-20 digit'); continue; }
    if (seen.has(nis)) { bad('NIS ganda di berkas'); continue; }
    seen.add(nis);
    const name = clean(r.nama), kelas = clean(r.kelas);
    if (name.length < 2) { bad('nama kosong'); continue; }
    if (!kelas) { bad('kelas kosong'); continue; }
    const dob = toIsoDate(r.tanggal_lahir);
    if (!dob) { bad('tanggal lahir tidak valid'); continue; }
    const h = await motherHash(pepper, r.nama_ibu);
    if (!h) { bad('nama ibu kosong atau terlalu pendek'); continue; }
    ok.push({ nis, name, kelas, dob, h, jalan: clean(r.jalan), rt: clean(r.rt_rw), desa: clean(r.desa), kec: clean(r.kecamatan), patokan: clean(r.patokan) });
  }
  return { ok, problems };
}

export function makeAdminHandler({ dao, cfg }) {
  const cors = {
    'access-control-allow-origin': cfg.allowedOrigin ?? '*',
    'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
    'access-control-allow-methods': 'POST, OPTIONS',
    vary: 'Origin',
  };
  const out = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } });
  const fail = (msg, status = 400) => out({ error: msg }, status);

  const actions = {
    async list_students() { return out({ students: await dao.listStudents() }); },

    async preview_import(b) {
      const rows = Array.isArray(b.rows) ? b.rows : null;
      if (!rows || !rows.length) return fail('Berkas kosong.');
      if (rows.length > MAX_ROWS) return fail(`Maksimal ${MAX_ROWS} baris sekali impor.`);
      const year = clean(b.school_year);
      if (!YEAR.test(year)) return fail('Tahun ajaran harus berformat 2026/2027.');
      const { ok, problems } = await checkRows(rows, cfg.pepper);
      const existing = new Set(await dao.existingNis(ok.map((r) => r.nis)));
      const classes = new Set(await dao.classNames(year));
      const perClass = {}, groups = new Map();
      for (const r of ok) { perClass[r.kelas] = (perClass[r.kelas] ?? 0) + 1; const g = `${r.dob}|${r.h}`; groups.set(g, (groups.get(g) ?? 0) + 1); }
      return out({
        summary: {
          total: rows.length, siap: ok.length, bermasalah: problems.length,
          baru: ok.filter((r) => !existing.has(r.nis)).length, diperbarui: ok.filter((r) => existing.has(r.nis)).length,
          kelasBaru: Object.keys(perClass).filter((k) => !classes.has(k)).sort(), perKelas: perClass,
          perluNis: [...groups.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0),
        },
        problems: problems.slice(0, 200),
      });
    },

    async import(b) {
      const rows = Array.isArray(b.rows) ? b.rows : null;
      if (!rows || !rows.length) return fail('Berkas kosong.');
      if (rows.length > MAX_ROWS) return fail(`Maksimal ${MAX_ROWS} baris sekali impor.`);
      const year = clean(b.school_year);
      if (!YEAR.test(year)) return fail('Tahun ajaran harus berformat 2026/2027.');
      const { ok, problems } = await checkRows(rows, cfg.pepper);
      if (!ok.length) return fail('Tidak ada baris yang bisa diimpor.');
      const res = await dao.importRows(ok, year);
      return out({ imported: ok.length, skipped: problems.length, ...res });
    },

    async save_student(b) {
      const id = b.id ? String(b.id) : null, nis = clean(b.nis), name = clean(b.full_name), dob = toIsoDate(b.birth_date);
      if (!NIS.test(nis)) return fail('NIS harus angka 3-20 digit.');
      if (name.length < 2) return fail('Nama murid wajib diisi.');
      if (!b.class_id) return fail('Pilih kelas.');
      if (!dob) return fail('Tanggal lahir tidak valid.');
      const mother = clean(b.mother);
      let h = null;
      if (mother || !id) { h = await motherHash(cfg.pepper, mother); if (!h) return fail('Nama ibu wajib diisi, minimal 3 huruf.'); }
      const row = { nis, full_name: name, class_id: String(b.class_id), birth_date: dob, ...(h ? { mother_name_hash: h } : {}) };
      try { return out({ student: await dao.saveStudent(id, row) }); }
      catch (e) { if (e?.code === '23505') return fail('NIS sudah dipakai murid lain.', 409); throw e; }
    },

    async delete_student(b) { if (!b.id) return fail('Murid tidak dikenal.'); await dao.deleteStudent(String(b.id)); return out({ ok: true }); },

    async list_staff() { return out({ staff: await dao.listStaff() }); },

    async save_staff(b, me) {
      const id = b.id ? String(b.id) : null, name = clean(b.full_name), role = String(b.role ?? ''), email = clean(b.email).toLowerCase();
      const password = String(b.password ?? '');
      if (name.length < 2) return fail('Nama guru wajib diisi.');
      if (!STAFF_ROLES.includes(role)) return fail('Peran tidak dikenal.');
      if (!id && !EMAIL.test(email)) return fail('Email tidak valid.');
      if ((!id || password) && password.length < 8) return fail('Kata sandi minimal 8 karakter.');
      if (id && id === me.id && role !== 'admin') return fail('Anda tidak bisa melepas peran admin dari akun sendiri.');
      try {
        const staff = id ? await dao.updateStaff(id, { full_name: name, role, password: password || null })
          : await dao.createStaff({ email, full_name: name, role, password });
        return out({ staff });
      } catch (e) {
        if (e?.code === 'email_exists' || /already (been )?registered|already exists/i.test(e?.message ?? '')) return fail('Email sudah terdaftar.', 409);
        if (e?.code === 'weak_password') return fail('Kata sandi terlalu lemah.');
        throw e;
      }
    },

    async delete_staff(b, me) {
      if (!b.id) return fail('Guru tidak dikenal.');
      if (String(b.id) === me.id) return fail('Anda tidak bisa menghapus akun sendiri.');
      await dao.deleteStaff(String(b.id)); return out({ ok: true });
    },
  };

  return async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return fail('Metode tidak didukung', 405);
    const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const me = jwt ? await dao.caller(jwt).catch(() => null) : null;
    if (!me) return fail('Sesi tidak valid. Masuk ulang.', 401);
    if (me.role !== 'admin') return fail('Hanya admin yang boleh mengelola data.', 403);
    let body; try { body = await req.json(); } catch { return fail('Permintaan tidak valid.'); }
    const fn = actions[body?.action];
    if (!fn) return fail('Aksi tidak dikenal.');
    try { return await fn(body, me); }
    catch (e) { console.error('[admin]', body.action, e); return fail('Terjadi galat di server. Coba lagi.', 500); }
  };
}
