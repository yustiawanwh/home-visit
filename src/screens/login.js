import { h, ic, busy, stepBar } from '../lib/ui.js';
import * as api from '../lib/api.js';

const GENERIC = 'Data tidak cocok. Periksa lagi atau hubungi wali kelas.';
const field = (label, attrs) => h('label', { class: 'lbl' }, label, h('input', { class: 'inp', ...attrs }));
const errBox = () => h('div', { class: 'err', role: 'alert', hidden: true });
const show = (box, msg) => { box.textContent = msg ?? ''; box.hidden = !msg; };

function keypad(onChange, cleanup) {
  let val = '';
  const dots = h('div', { class: 'pin', role: 'img' }, Array.from({ length: 6 }, () => h('div', { class: 'dot' })));
  const paint = () => { [...dots.children].forEach((d, i) => d.classList.toggle('f', i < val.length)); dots.setAttribute('aria-label', `${val.length} dari 6 angka terisi`); onChange(val); };
  const add = (d) => { if (val.length < 6) { val += d; paint(); } };
  const del = () => { val = val.slice(0, -1); paint(); };
  const key = (t, aria, fn) => h('button', { type: 'button', class: 'key', 'aria-label': aria, onClick: fn }, t);
  const pad = h('div', { class: 'keys' }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), String(n), () => add(String(n)))), h('div'), key('0', '0', () => add('0')), key('⌫', 'Hapus satu angka', del));
  const onKey = (e) => { if (e.target.closest?.('input,textarea,select')) return; if (/^\d$/.test(e.key)) add(e.key); else if (e.key === 'Backspace') del(); };
  document.addEventListener('keydown', onKey); cleanup.push(() => document.removeEventListener('keydown', onKey));
  return { dots, pad, get value() { return val; }, reset() { val = ''; paint(); } };
}

export const screens = {
  ident(ctx) {
    const ibu = field('Nama ibu kandung', { type: 'text', autocomplete: 'off', placeholder: 'Tanpa gelar', value: ctx.f.ibu ?? '' });
    const lhr = field('Tanggal lahir', { type: 'date', value: ctx.f.lahir ?? '' });
    const err = errBox(); const go = h('button', { type: 'button', class: 'btn main' }, 'Lanjut');
    const submit = async () => {
      const mother = ibu.querySelector('input').value.trim(), birthDate = lhr.querySelector('input').value;
      ctx.f.ibu = mother; ctx.f.lahir = birthDate;
      if (!mother || !birthDate) return show(err, 'Isi nama ibu dan tanggal lahir.');
      show(err, ''); busy(go, true);
      try { const r = await api.verifyIdentity({ mother, birthDate, nis: ctx.f.nis }); ctx.login = { token: r.setup_token, birthDate }; ctx.go('buat'); }
      catch (e) {
        busy(go, false, 'Lanjut');
        if (e.status === 409 && e.data?.need_nis) return ctx.go('nis');
        if (e.status === 409 && e.data?.has_pin) return ctx.go('ada');
        show(err, e.status === 401 ? GENERIC : e.message);
      }
    };
    go.addEventListener('click', submit);
    return { hero: true, body: [h('div', {}, h('h1', {}, 'Masuk akun murid'), h('div', { class: 'sub' }, 'Pertama kali masuk, gunakan nama ibu dan tanggal lahir sesuai Kartu Keluarga.')), h('div', { class: 'card' }, ibu, lhr, err)], extra: h('button', { type: 'button', class: 'linkb', style: 'font-size:14px', onClick: () => ctx.go('guru') }, 'Masuk sebagai guru'), actions: [go] };
  },
  nis(ctx) {
    const nis = field('NIS', { type: 'text', inputMode: 'numeric', autocomplete: 'off', placeholder: 'Nomor induk siswa' });
    const err = errBox(); const go = h('button', { type: 'button', class: 'btn main' }, 'Lanjut');
    go.addEventListener('click', async () => {
      const v = nis.querySelector('input').value.trim(); if (!/^\d{3,20}$/.test(v)) return show(err, 'NIS berisi angka saja.');
      ctx.f.nis = v; busy(go, true);
      try { const r = await api.verifyIdentity({ mother: ctx.f.ibu, birthDate: ctx.f.lahir, nis: v }); ctx.login = { token: r.setup_token, birthDate: ctx.f.lahir }; ctx.go('buat'); }
      catch (e) { busy(go, false, 'Lanjut'); if (e.status === 409 && e.data?.has_pin) return ctx.go('ada'); show(err, e.status === 401 ? GENERIC : e.message); }
    });
    return { title: 'Masuk', body: [h('div', {}, h('h1', {}, 'Satu langkah lagi'), h('div', { class: 'sub' }, 'Ada lebih dari satu murid dengan data yang sama, misalnya saudara kembar. Masukkan NIS agar kami tahu akun yang mana.')), h('div', { class: 'card' }, nis, err)], actions: [h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go('ident') }, 'Kembali'), go] };
  },
  ada(ctx) {
    return { title: 'Masuk', body: [h('div', {}, h('h1', {}, 'Akunmu sudah aktif'), h('div', { class: 'sub' }, 'PIN sudah dibuat sebelumnya. Masuk dengan NIS dan PIN.')), h('div', { class: 'note' }, 'Lupa PIN? Minta wali kelas mereset, lalu aktifkan ulang dengan nama ibu dan tanggal lahir.')],
      actions: [h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go('ident') }, 'Kembali'), h('button', { type: 'button', class: 'btn main', onClick: () => ctx.go('masuk') }, 'Masuk dengan PIN')] };
  },
  buat(ctx) { return pinScreen(ctx, 'buat'); },
  ulang(ctx) { return pinScreen(ctx, 'ulang'); },
  masuk(ctx) { return pinScreen(ctx, 'masuk'); },
  kunci(ctx) {
    return { title: 'Masuk', body: [h('div', { class: 'center' }, h('span', { class: 'badge blue' }, ic('lock', 38)), h('h1', {}, 'Akun dikunci sementara'), h('div', { class: 'sub', style: 'max-width:300px' }, 'Terlalu banyak PIN yang salah. Coba lagi dalam 15 menit, atau minta wali kelas mereset PIN.'))], actions: [h('button', { type: 'button', class: 'btn main', onClick: () => ctx.go('ident') }, 'Mengerti')] };
  },
};

function pinScreen(ctx, mode) {
  const err = errBox(); const go = h('button', { type: 'button', class: 'btn main off' }, mode === 'buat' ? 'Lanjut' : mode === 'ulang' ? 'Aktifkan akun' : 'Masuk');
  const label = go.textContent; const kp = keypad((v) => go.classList.toggle('off', v.length < 6), ctx.cleanup);
  const nisField = mode === 'masuk' ? field('NIS', { type: 'text', inputMode: 'numeric', autocomplete: 'username', value: ctx.f.nis ?? '' }) : null;
  const titles = { buat: ['Buat PIN', 'Dipakai untuk masuk berikutnya. Enam angka yang mudah kamu ingat, tapi tidak mudah ditebak.'], ulang: ['Ulangi PIN', 'Masukkan PIN yang sama sekali lagi.'], masuk: ['Masuk', 'Masukkan NIS dan PIN enam angka.'] }[mode];
  go.addEventListener('click', async () => {
    const pin = kp.value; if (pin.length < 6) return show(err, 'PIN harus enam angka.');
    if (mode === 'buat') { const p = api.pinProblem(pin, ctx.login?.birthDate); if (p) { kp.reset(); return show(err, p); } ctx.newPin = pin; return ctx.go('ulang'); }
    if (mode === 'ulang') {
      if (pin !== ctx.newPin) { ctx.newPin = null; ctx.flash = 'PIN tidak sama. Buat ulang dari awal.'; return ctx.go('buat'); }
      busy(go, true); try { await api.setPin(ctx.login.token, pin); ctx.fresh = true; await ctx.afterLogin(); } catch (e) { busy(go, false, label); kp.reset(); show(err, e.message); } return;
    }
    const nis = nisField.querySelector('input').value.trim(); ctx.f.nis = nis;
    if (!/^\d{3,20}$/.test(nis)) return show(err, 'Isi NIS dengan angka.');
    busy(go, true); try { await api.loginWithPin(nis, pin); ctx.fresh = false; await ctx.afterLogin(); }
    catch (e) { if (e.status === 423) return ctx.go('kunci'); busy(go, false, label); kp.reset(); show(err, e.message); }
  });
  if (ctx.flash && mode === 'buat') { show(err, ctx.flash); ctx.flash = null; }
  const stepIdx = { buat: 1, ulang: 2 }[mode];
  return { title: mode === 'masuk' ? 'Masuk' : 'Aktivasi akun', steps: stepIdx ? [stepIdx, 3] : null,
    body: [h('div', {}, h('h1', {}, titles[0]), h('div', { class: 'sub' }, titles[1])), h('div', { class: 'card', style: 'gap:14px' }, nisField, kp.dots, h('div', { class: 'kbhint' }, 'Ketik angka dengan papan ketik. Backspace untuk menghapus.'), err), kp.pad],
    actions: [mode !== 'buat' || true ? h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go(mode === 'ulang' ? 'buat' : mode === 'masuk' ? 'ada' : 'ident') }, 'Kembali') : null, go] };
}
