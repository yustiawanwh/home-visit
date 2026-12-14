import { h, busy } from '../lib/ui.js';
import * as A from '../lib/admin.js';
import { parseCsv, REQUIRED, TEMPLATE } from '../lib/csv.js';
import { isDemo } from '../lib/api.js';

const errBox = () => h('div', { class: 'err', role: 'alert', hidden: true });
const okBox = () => h('div', { class: 'okmsg', role: 'status', hidden: true });
const show = (b, m) => { b.textContent = m ?? ''; b.hidden = !m; };
const field = (label, input, hint) => h('label', { class: 'lbl' }, label, hint ? h('small', {}, hint) : null, input);
const inp = (attrs) => h('input', { class: 'inp', ...attrs });
const sel = (opts, value, attrs = {}) => h('select', { class: 'inp sel', ...attrs }, opts.map(([v, t]) => h('option', { value: v, selected: v === (value ?? '') }, t)));
const loading = () => h('div', { class: 'loading', role: 'status' }, h('span', { class: 'spin' }), 'Memuat data…');
const TABS = [['kelas', 'Kelas'], ['murid', 'Murid'], ['guru', 'Guru'], ['impor', 'Impor']];

async function loadAll(ctx) {
  const [classes, students, staff] = await Promise.all([A.listClasses(), A.listStudents(), A.listStaff()]);
  if (!Array.isArray(classes) || !Array.isArray(students) || !Array.isArray(staff)) throw new Error('Data dari server tidak lengkap. Muat ulang halaman.');
  ctx.adm = { classes, students, staff };
}
function needData(ctx, screen) {
  if (ctx.adm) return null;
  if (!ctx.admLoading) {
    ctx.admLoading = true;
    loadAll(ctx).then(() => { ctx.admErr = null; }).catch((e) => { ctx.admErr = e.message; ctx.adm = null; }).finally(() => { ctx.admLoading = false; if (ctx.screen === screen) ctx.go(screen); });
  }
  return ctx.admErr ? [h('div', { class: 'err', role: 'alert' }, ctx.admErr), h('button', { type: 'button', class: 'btn soft', onClick: () => { ctx.admErr = null; ctx.go(screen); } }, 'Coba lagi')] : [loading()];
}
const refresh = async (ctx) => { await loadAll(ctx); };
const confirmBtn = (label, confirmLabel, run) => {
  let armed = false; const b = h('button', { type: 'button', class: 'btn danger' }, label);
  b.addEventListener('click', async () => {
    if (!armed) { armed = true; b.textContent = confirmLabel; setTimeout(() => { if (armed) { armed = false; b.textContent = label; } }, 5000); return; }
    armed = false; busy(b, true); try { await run(); } finally { if (b.isConnected) busy(b, false, label); }
  });
  return b;
};
const className = (ctx, id) => { const c = ctx.adm.classes.find((x) => x.id === id); return c ? c.name : 'Tanpa kelas'; };
const staffName = (ctx, id) => ctx.adm.staff.find((x) => x.id === id)?.full_name;

function tabs(ctx) {
  ctx.dTab ??= 'kelas';
  return h('div', { class: 'segtabs', role: 'tablist', 'aria-label': 'Jenis data' }, TABS.map(([id, t]) =>
    h('button', { type: 'button', role: 'tab', class: 'segtab' + (ctx.dTab === id ? ' on' : ''), 'aria-selected': String(ctx.dTab === id), onClick: () => { ctx.dTab = id; ctx.go('g-data'); } }, t)));
}

// ---------------- daftar ----------------
function kelasList(ctx) {
  const d = ctx.adm, count = (id) => d.students.filter((s) => s.class_id === id).length;
  const rows = d.classes.map((c) => h('button', { type: 'button', class: 'lrow', onClick: () => { ctx.dEdit = c.id; ctx.go('g-kelas'); } },
    h('span', { class: 'lmain' }, h('span', { class: 'lname' }, c.name), h('span', { class: 'lsub' }, `${c.school_year}, wali kelas ${staffName(ctx, c.homeroom_id) ?? 'belum ada'}`)), h('span', { class: 'tag' }, `${count(c.id)} murid`)));
  return [h('div', { class: 'listhead' }, h('div', { class: 'lsub' }, `${d.classes.length} kelas`), h('button', { type: 'button', class: 'btn soft', onClick: () => { ctx.dEdit = null; ctx.go('g-kelas'); } }, 'Tambah kelas')),
    rows.length ? h('div', { class: 'surface list' }, rows) : h('div', { class: 'empty' }, 'Belum ada kelas. Tambahkan kelas atau impor data murid; kelas dibuat otomatis dari kolom "kelas".')];
}
function muridList(ctx) {
  const d = ctx.adm; ctx.mQ ??= ''; ctx.mCls ??= '';
  const list = h('div'); const count = h('div', { class: 'lsub' });
  const draw = () => {
    const q = ctx.mQ.trim().toLowerCase();
    const all = d.students.filter((s) => (!ctx.mCls || s.class_id === ctx.mCls) && (!q || s.full_name.toLowerCase().includes(q) || s.nis.includes(q)));
    const shown = all.slice(0, 150);
    count.textContent = `${all.length} murid` + (all.length > shown.length ? `, menampilkan ${shown.length} pertama. Persempit dengan pencarian.` : '');
    list.replaceChildren(shown.length ? h('div', { class: 'surface list' }, shown.map((s) => h('button', { type: 'button', class: 'lrow', onClick: () => { ctx.dEdit = s.id; ctx.go('g-muridx'); } },
      h('span', { class: 'lmain' }, h('span', { class: 'lname' }, s.full_name), h('span', { class: 'lsub' }, `NIS ${s.nis}, ${className(ctx, s.class_id)}`)),
      h('span', { class: 'tag' + (s.has_pin ? ' ok' : '') }, s.has_pin ? 'Aktif' : 'Belum aktif')))) : h('div', { class: 'empty' }, d.students.length ? 'Tidak ada murid yang cocok.' : 'Belum ada murid. Gunakan tab Impor untuk memasukkan satu kelas sekaligus.'));
  };
  const search = inp({ type: 'search', placeholder: 'Cari nama atau NIS', 'aria-label': 'Cari murid', value: ctx.mQ, onInput: (e) => { ctx.mQ = e.target.value; draw(); } });
  const filter = sel([['', 'Semua kelas'], ...d.classes.map((c) => [c.id, `${c.name} (${c.school_year})`])], ctx.mCls, { 'aria-label': 'Saring kelas', onChange: (e) => { ctx.mCls = e.target.value; draw(); } });
  draw();
  return [h('div', { class: 'filters' }, search, filter), h('div', { class: 'listhead' }, count, h('button', { type: 'button', class: 'btn soft', onClick: () => { ctx.dEdit = null; ctx.go('g-muridx'); } }, 'Tambah murid')), list];
}
function guruList(ctx) {
  const d = ctx.adm;
  return [h('div', { class: 'listhead' }, h('div', { class: 'lsub' }, `${d.staff.length} akun guru`), h('button', { type: 'button', class: 'btn soft', onClick: () => { ctx.dEdit = null; ctx.go('g-guru'); } }, 'Tambah guru')),
    h('div', { class: 'surface list' }, d.staff.map((g) => h('button', { type: 'button', class: 'lrow', onClick: () => { ctx.dEdit = g.id; ctx.go('g-guru'); } },
      h('span', { class: 'lmain' }, h('span', { class: 'lname' }, g.full_name + (g.id === ctx.me?.id ? ' (Anda)' : '')), h('span', { class: 'lsub' }, g.email)), h('span', { class: 'tag' }, A.ROLE_LABEL[g.role] ?? g.role))))];
}

// ---------------- impor ----------------
function imporView(ctx) {
  const st = (ctx.imp ??= { rows: null, file: '', year: ctx.settings?.school_year ?? A.DEFAULT_SETTINGS.school_year, preview: null, result: null });
  const err = errBox();
  const tpl = h('a', { class: 'linkb', href: 'data:text/csv;charset=utf-8,' + encodeURIComponent('﻿' + TEMPLATE), download: 'contoh-data-murid.csv' }, 'Unduh contoh berkas CSV');
  const fileIn = h('input', { type: 'file', accept: '.csv,text/csv', class: 'visually-hidden', id: 'csvfile' });
  const pick = h('label', { class: 'filepick', for: 'csvfile' }, h('span', { class: 'fp-main' }, st.file || 'Pilih berkas CSV'), h('span', { class: 'lsub' }, st.rows ? `${st.rows.length} baris terbaca` : 'Dari Excel: Simpan sebagai CSV'));
  const year = inp({ type: 'text', inputMode: 'numeric', value: st.year, placeholder: '2026/2027', onInput: (e) => { st.year = e.target.value.trim(); st.preview = null; } });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files?.[0]; if (!f) return;
    if (f.size > 3_000_000) return show(err, 'Berkas terlalu besar (maksimal 3 MB).');
    const text = await f.text(); const { headers, rows } = parseCsv(text);
    const miss = REQUIRED.filter((k) => !headers.includes(k));
    st.file = f.name; st.preview = null; st.result = null;
    if (miss.length) { st.rows = null; ctx.go('g-data'); return; }
    st.rows = rows; st.missing = null; ctx.go('g-data');
  });
  const check = h('button', { type: 'button', class: 'btn main grow0' }, 'Periksa berkas');
  check.addEventListener('click', async () => {
    if (!st.rows) return show(err, st.file ? `Kolom wajib tidak lengkap. Baris pertama harus memuat: ${REQUIRED.join(', ')}.` : 'Pilih berkas CSV dulu.');
    if (!/^\d{4}\/\d{4}$/.test(st.year)) return show(err, 'Tahun ajaran harus berformat 2026/2027.');
    busy(check, true); try { st.preview = await A.previewImport(st.rows, st.year); ctx.go('g-data'); } catch (e) { busy(check, false, 'Periksa berkas'); show(err, e.message); }
  });
  const parts = [h('div', { class: 'card form' }, h('div', { class: 'sub', style: 'margin:0' }, 'Kolom wajib: nis, nama, kelas, tanggal_lahir, nama_ibu. Kolom alamat (jalan, rt_rw, desa, kecamatan, patokan) boleh diisi. Kelas yang belum ada dibuat otomatis. NIS yang sudah ada diperbarui, akun murid yang sudah aktif tetap aktif.'), tpl,
    fileIn, pick, st.file && !st.rows ? h('div', { class: 'err', role: 'alert' }, `Kolom wajib tidak lengkap di ${st.file}. Baris pertama harus memuat: ${REQUIRED.join(', ')}.`) : null,
    field('Tahun ajaran', year), err, check)];

  if (st.preview && !st.result) {
    const s = st.preview.summary; const ierr = errBox();
    const go = h('button', { type: 'button', class: 'btn main grow0', disabled: !s.siap }, `Impor ${s.siap} murid`);
    go.addEventListener('click', async () => { busy(go, true); try { st.result = await A.runImport(st.rows, st.year); ctx.adm = null; ctx.go('g-data'); } catch (e) { busy(go, false, `Impor ${s.siap} murid`); show(ierr, e.message); } });
    parts.push(h('section', { class: 'card', 'aria-label': 'Hasil pemeriksaan' }, h('h2', {}, 'Hasil pemeriksaan'),
      h('div', { class: 'stats' }, stat(s.siap, 'siap diimpor'), stat(s.baru, 'murid baru'), stat(s.diperbarui, 'diperbarui'), stat(s.bermasalah, 'bermasalah', s.bermasalah > 0)),
      s.kelasBaru.length ? h('div', { class: 'note' }, `Kelas baru yang akan dibuat: ${s.kelasBaru.join(', ')}.`) : null,
      s.perluNis ? h('div', { class: 'note' }, `${s.perluNis} murid berbagi tanggal lahir dan nama ibu yang sama (misalnya kembar). Mereka akan diminta mengisi NIS saat aktivasi.`) : null,
      st.preview.problems.length ? h('div', {}, h('div', { style: 'font-weight:800;margin-bottom:6px' }, 'Baris yang dilewati'), h('div', { class: 'surface list' }, st.preview.problems.map((p) => h('div', { class: 'lrow static' }, h('span', { class: 'lmain' }, h('span', { class: 'lname' }, `Baris ${p.line}, NIS ${p.nis}`), h('span', { class: 'lsub' }, p.why))))), s.bermasalah > st.preview.problems.length ? h('div', { class: 'lsub' }, `dan ${s.bermasalah - st.preview.problems.length} baris lain`) : null) : null,
      ierr, go));
  }
  if (st.result) {
    const r = st.result;
    parts.push(h('section', { class: 'card', role: 'status' }, h('h2', {}, 'Impor selesai'), h('div', { class: 'stats' }, stat(r.imported, 'murid diimpor'), stat(r.classes, 'kelas'), stat(r.addresses, 'alamat'), stat(r.skipped, 'dilewati', r.skipped > 0)),
      h('div', { class: 'note' }, 'Atur wali kelas untuk setiap kelas di tab Kelas, lalu bagikan alamat aplikasi ke murid.'),
      h('button', { type: 'button', class: 'btn soft', onClick: () => { ctx.imp = null; ctx.go('g-data'); } }, 'Impor berkas lain')));
  }
  return parts;
}
const stat = (n, label, warn) => h('div', { class: 'stat' + (warn ? ' warn' : '') }, h('div', { class: 'statn' }, String(n)), h('div', { class: 'lsub' }, label));

// ---------------- penyunting ----------------
function editor(ctx, title, backTab, fields, actions) {
  return { wide: true, title: 'Data sekolah', body: [h('button', { type: 'button', class: 'linkb', onClick: () => { ctx.dTab = backTab; ctx.go('g-data'); } }, 'Kembali ke daftar'), h('h1', {}, title), h('div', { class: 'card form' }, ...fields), h('div', { class: 'rowbtns' }, ...actions)], actions: [] };
}

export const screens = {
  'g-data'(ctx) {
    const wait = needData(ctx, 'g-data');
    const body = [h('div', {}, h('h1', {}, 'Data sekolah'), h('div', { class: 'sub' }, 'Kelas, murid, dan akun guru. Hanya admin yang melihat menu ini.')), tabs(ctx)];
    if (wait) body.push(...wait);
    else body.push(...({ kelas: kelasList, murid: muridList, guru: guruList, impor: imporView })[ctx.dTab](ctx));
    return { wide: true, title: 'Data sekolah', body, actions: [] };
  },

  'g-kelas'(ctx) {
    const wait = needData(ctx, 'g-kelas'); if (wait) return { wide: true, body: wait, actions: [] };
    const c = ctx.adm.classes.find((x) => x.id === ctx.dEdit) ?? { name: '', school_year: ctx.settings?.school_year ?? A.DEFAULT_SETTINGS.school_year, homeroom_id: '' };
    const n = ctx.adm.students.filter((s) => s.class_id === c.id).length;
    const name = inp({ type: 'text', value: c.name, placeholder: 'X TKR 1' }), year = inp({ type: 'text', inputMode: 'numeric', value: c.school_year, placeholder: '2026/2027' });
    const wali = sel([['', 'Belum ada'], ...ctx.adm.staff.map((g) => [g.id, `${g.full_name} (${A.ROLE_LABEL[g.role]})`])], c.homeroom_id ?? '');
    const err = errBox(); const save = h('button', { type: 'button', class: 'btn main grow0' }, 'Simpan kelas');
    save.addEventListener('click', async () => { busy(save, true); try { await A.saveClass({ id: c.id, name: name.value, school_year: year.value.trim(), homeroom_id: wali.value }); await refresh(ctx); ctx.dTab = 'kelas'; ctx.go('g-data'); } catch (e) { busy(save, false, 'Simpan kelas'); show(err, e.message); } });
    const del = c.id ? confirmBtn('Hapus kelas', 'Ketuk lagi untuk menghapus', async () => { try { await A.deleteClass(c.id, n); await refresh(ctx); ctx.dTab = 'kelas'; ctx.go('g-data'); } catch (e) { show(err, e.message); } }) : null;
    return editor(ctx, c.id ? `Ubah kelas ${c.name}` : 'Tambah kelas', 'kelas', [field('Nama kelas', name), field('Tahun ajaran', year), field('Wali kelas', wali, 'Wali kelas melihat murid kelas ini di dashboard'), c.id ? h('div', { class: 'lsub' }, `${n} murid di kelas ini`) : null, err], [save, del]);
  },

  'g-muridx'(ctx) {
    const wait = needData(ctx, 'g-muridx'); if (wait) return { wide: true, body: wait, actions: [] };
    const s = ctx.adm.students.find((x) => x.id === ctx.dEdit) ?? { nis: '', full_name: '', class_id: ctx.mCls || ctx.adm.classes[0]?.id || '', birth_date: '' };
    const nis = inp({ type: 'text', inputMode: 'numeric', value: s.nis }), name = inp({ type: 'text', value: s.full_name });
    const kelas = sel([['', 'Pilih kelas'], ...ctx.adm.classes.map((c) => [c.id, `${c.name} (${c.school_year})`])], s.class_id);
    const dob = inp({ type: 'date', value: s.birth_date ?? '' }), mom = inp({ type: 'text', autocomplete: 'off', placeholder: s.id ? 'Kosongkan jika tidak diubah' : 'Sesuai Kartu Keluarga' });
    const err = errBox(), ok = okBox(); const save = h('button', { type: 'button', class: 'btn main grow0' }, 'Simpan murid');
    save.addEventListener('click', async () => { busy(save, true); try { await A.saveStudent({ id: s.id, nis: nis.value, full_name: name.value, class_id: kelas.value, birth_date: dob.value, mother: mom.value }); await refresh(ctx); ctx.dTab = 'murid'; ctx.go('g-data'); } catch (e) { busy(save, false, 'Simpan murid'); show(err, e.message); } });
    const acts = [save];
    if (s.id && s.has_pin) acts.push(confirmBtn('Reset PIN', 'Ketuk lagi untuk mereset PIN', async () => { try { await A.resetStudentPin(s.id); s.has_pin = false; show(ok, 'PIN direset. Murid mengaktifkan ulang dengan nama ibu dan tanggal lahir.'); } catch (e) { show(err, e.message); } }));
    if (s.id) acts.push(confirmBtn('Hapus murid', 'Ketuk lagi: semua data murid ini ikut terhapus', async () => { try { await A.deleteStudent(s.id); await refresh(ctx); ctx.dTab = 'murid'; ctx.go('g-data'); } catch (e) { show(err, e.message); } }));
    return editor(ctx, s.id ? s.full_name : 'Tambah murid', 'murid', [h('div', { class: 'grid2f' }, field('NIS', nis), field('Kelas', kelas)), field('Nama lengkap', name), h('div', { class: 'grid2f' }, field('Tanggal lahir', dob), field('Nama ibu kandung', mom)),
      h('div', { class: 'lsub' }, 'Nama ibu tidak pernah disimpan sebagai teks dan tidak bisa ditampilkan lagi. Isi hanya jika ingin menggantinya.'),
      s.id ? h('div', { class: 'lsub' }, s.has_pin ? 'Akun aktif, murid sudah membuat PIN.' : 'Belum aktif. Murid mengaktifkan akun dengan nama ibu dan tanggal lahir.') : null, err, ok], acts);
  },

  'g-guru'(ctx) {
    const wait = needData(ctx, 'g-guru'); if (wait) return { wide: true, body: wait, actions: [] };
    const g = ctx.adm.staff.find((x) => x.id === ctx.dEdit) ?? { email: '', full_name: '', role: 'wali_kelas' };
    const self = g.id && g.id === ctx.me?.id;
    const name = inp({ type: 'text', value: g.full_name }), email = inp({ type: 'email', value: g.email, autocomplete: 'off', disabled: !!g.id });
    const role = sel(A.STAFF_ROLES.map((r) => [r, A.ROLE_LABEL[r]]), g.role, { disabled: self });
    const pw = inp({ type: 'password', autocomplete: 'new-password', placeholder: g.id ? 'Kosongkan jika tidak diganti' : 'Minimal 8 karakter' });
    const err = errBox(); const save = h('button', { type: 'button', class: 'btn main grow0' }, 'Simpan akun');
    save.addEventListener('click', async () => { busy(save, true); try { await A.saveStaff({ id: g.id, email: email.value.trim(), full_name: name.value, role: role.value, password: pw.value }, ctx.me?.id); await refresh(ctx); ctx.dTab = 'guru'; ctx.go('g-data'); } catch (e) { busy(save, false, 'Simpan akun'); show(err, e.message); } });
    const del = g.id && !self ? confirmBtn('Hapus akun', 'Ketuk lagi untuk menghapus akun ini', async () => { try { await A.deleteStaff(g.id, ctx.me?.id); await refresh(ctx); ctx.dTab = 'guru'; ctx.go('g-data'); } catch (e) { show(err, e.message); } }) : null;
    return editor(ctx, g.id ? g.full_name : 'Tambah akun guru', 'guru', [field('Nama lengkap', name), field('Email', email, g.id ? 'Email tidak bisa diubah. Buat akun baru jika perlu.' : 'Dipakai untuk masuk'), field('Peran', role, self ? 'Peran admin akun sendiri tidak bisa dilepas' : null), field(g.id ? 'Kata sandi baru' : 'Kata sandi', pw, g.id ? 'Isi untuk mengganti kata sandi guru ini' : 'Sampaikan ke guru secara langsung, lalu minta ia menggantinya di Pengaturan'), err], [save, del]);
  },

  'g-set'(ctx) {
    const me = ctx.me ?? {}; const S = ctx.settings ?? A.DEFAULT_SETTINGS;
    // akun
    const name = inp({ type: 'text', value: me.full_name ?? '' }); const nerr = errBox(), nok = okBox();
    const saveName = h('button', { type: 'button', class: 'btn soft' }, 'Simpan nama');
    saveName.addEventListener('click', async () => { busy(saveName, true); try { await A.setMyName(name.value); me.full_name = name.value.trim(); show(nok, 'Nama tersimpan.'); show(nerr, ''); } catch (e) { show(nerr, e.message); } busy(saveName, false, 'Simpan nama'); });
    const pw1 = inp({ type: 'password', autocomplete: 'new-password' }), pw2 = inp({ type: 'password', autocomplete: 'new-password' }); const perr = errBox(), pok = okBox();
    const savePw = h('button', { type: 'button', class: 'btn soft' }, 'Ganti kata sandi');
    savePw.addEventListener('click', async () => { busy(savePw, true); try { await A.changePassword(pw1.value, pw2.value); pw1.value = pw2.value = ''; show(pok, 'Kata sandi diganti.'); show(perr, ''); } catch (e) { show(perr, e.message); show(pok, ''); } busy(savePw, false, 'Ganti kata sandi'); });
    // tampilan
    let theme; try { theme = localStorage.getItem('hv-theme') || 'system'; } catch { theme = 'system'; }
    const tbox = h('div', { class: 'seq', role: 'radiogroup', 'aria-label': 'Tema' });
    const drawT = () => tbox.replaceChildren(...[['system', 'Ikuti perangkat'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, t]) => h('button', { type: 'button', class: 'pill' + (theme === v ? ' on' : ''), role: 'radio', 'aria-checked': String(theme === v), onClick: () => { theme = v; ctx.setTheme(v); } }, t)));
    drawT();
    const sections = [
      h('section', { class: 'card' }, h('h2', {}, 'Akun'), field('Nama', name), field('Email', inp({ type: 'email', value: me.email ?? '', disabled: true })), nerr, nok, saveName),
      h('section', { class: 'card' }, h('h2', {}, 'Kata sandi'), field('Kata sandi baru', pw1, 'Minimal 8 karakter'), field('Ulangi kata sandi baru', pw2), perr, pok, savePw),
      h('section', { class: 'card' }, h('h2', {}, 'Tampilan'), tbox),
    ];
    if (me.role === 'admin') {
      const sn = inp({ type: 'text', value: S.school_name }), sy = inp({ type: 'text', inputMode: 'numeric', value: S.school_year, placeholder: '2026/2027' });
      const lat = inp({ type: 'text', inputMode: 'decimal', value: S.school_lat ?? '', placeholder: '-8.1953' }), lng = inp({ type: 'text', inputMode: 'decimal', value: S.school_lng ?? '', placeholder: '112.4528' });
      const serr = errBox(), sok = okBox();
      const here = h('button', { type: 'button', class: 'btn soft' }, 'Pakai lokasi saya sekarang');
      here.addEventListener('click', () => { if (!navigator.geolocation) return show(serr, 'Peramban ini tidak mendukung lokasi.'); here.disabled = true; navigator.geolocation.getCurrentPosition((p) => { lat.value = p.coords.latitude.toFixed(6); lng.value = p.coords.longitude.toFixed(6); here.disabled = false; show(serr, ''); }, () => { here.disabled = false; show(serr, 'Lokasi tidak bisa dibaca. Izinkan akses lokasi atau isi manual.'); }, { enableHighAccuracy: true, timeout: 15000 }); });
      const saveS = h('button', { type: 'button', class: 'btn main grow0' }, 'Simpan pengaturan sekolah');
      saveS.addEventListener('click', async () => { busy(saveS, true); try { ctx.settings = await A.saveSettings({ school_name: sn.value, school_year: sy.value.trim(), school_lat: lat.value.trim(), school_lng: lng.value.trim() }); show(sok, 'Pengaturan sekolah tersimpan.'); show(serr, ''); } catch (e) { show(serr, e.message); show(sok, ''); } busy(saveS, false, 'Simpan pengaturan sekolah'); });
      sections.push(h('section', { class: 'card wide' }, h('h2', {}, 'Sekolah'), h('div', { class: 'sub', style: 'margin:0' }, 'Hanya admin. Nama sekolah tampil di layar masuk; tahun ajaran dipakai sebagai bawaan saat impor; koordinat dipakai untuk mengurutkan rute dari sekolah.'),
        h('div', { class: 'grid2f' }, field('Nama sekolah', sn), field('Tahun ajaran aktif', sy)), h('div', { class: 'grid2f' }, field('Garis lintang', lat), field('Garis bujur', lng)), here, serr, sok, saveS));
    }
    sections.push(h('section', { class: 'card' }, h('h2', {}, 'Keluar'), h('div', { class: 'sub', style: 'margin:0' }, 'Keluar dari akun di perangkat ini.'),
      h('button', { type: 'button', class: 'btn ghost grow0', onClick: () => ctx.logoutGuru() }, 'Keluar'),
      isDemo ? h('button', { type: 'button', class: 'linkb', onClick: () => ctx.resetDemo() }, 'Demo: hapus data contoh dan mulai ulang') : null));
    return { wide: true, title: 'Pengaturan', body: [h('h1', {}, 'Pengaturan'), h('div', { class: 'dash two' }, ...sections)], actions: [] };
  },
};
