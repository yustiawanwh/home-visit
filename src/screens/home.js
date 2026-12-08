import { h, ic } from '../lib/ui.js';
import * as api from '../lib/api.js';
const NAMA = { 1: 'Senin', 2: 'Selasa', 3: 'Rabu', 4: 'Kamis', 5: 'Jumat', 6: 'Sabtu', 7: 'Minggu' };
const kv = (k, v) => h('div', { class: 'kv' }, h('span', {}, k), h('span', {}, v));

export const screens = {
  home(ctx) {
    const me = ctx.me, a = me.address, first = me.name.split(' ')[0];
    const edit = (to) => () => { ctx.edit = true; ctx.go(to); };
    const addr = h('div', { class: 'card' }, h('h2', {}, 'Alamat dan lokasi'),
      a ? h('div', {}, kv('Alamat', `${a.jalan}, RT/RW ${a.rt}`), kv('Desa / Kec.', `${a.desa}, ${a.kec}`), kv('Lokasi', a.lat != null ? 'Sudah ditandai' : 'Belum ditandai')) : h('div', { class: 'sub' }, 'Belum diisi.'),
      h('button', { type: 'button', class: 'btn soft', onClick: edit('alamat') }, 'Ubah alamat dan lokasi'));
    const slots = h('div', { class: 'card' }, h('h2', {}, 'Waktu kunjungan'),
      me.slots.length ? h('div', {}, ...me.slots.map((s) => kv(NAMA[s.n], `${s.from}–${s.to}`))) : h('div', { class: 'sub' }, 'Belum dipilih.'),
      h('button', { type: 'button', class: 'btn soft', onClick: edit('jadwal') }, 'Ubah waktu kunjungan'));
    const status = h('div', { class: 'card wide' }, h('h2', {}, 'Status'), h('div', {}, kv('Penilaian diri', h('span', { class: 'tag' + (me.surveyDone ? ' ok' : '') }, me.surveyDone ? 'Sudah dikirim' : 'Belum diisi')), kv('Kunjungan wali kelas', h('span', { class: 'tag' }, 'Menunggu jadwal'))),
      me.surveyDone ? null : h('button', { type: 'button', class: 'btn main', style: 'flex:none', onClick: () => ctx.go('survey1') }, 'Isi survey sekarang'));
    const acct = h('div', { class: 'card' }, h('h2', {}, 'Akun'), h('div', {}, kv('Nama', me.name), kv('NIS', me.nis), kv('Agama', me.religion ?? '-')),
      h('button', { type: 'button', class: 'btn soft', onClick: edit('agama') }, 'Ubah agama'),
      h('button', { type: 'button', class: 'btn ghost', style: 'flex:none;width:100%', onClick: async () => { await api.logout(); ctx.me = null; ctx.go('ident'); } }, 'Keluar'),
      api.isDemo ? h('button', { type: 'button', class: 'chip', onClick: async () => { await api.resetDemo(); location.reload(); } }, 'Demo: hapus data dan mulai ulang') : null);
    return { title: 'Beranda', hero: false, body: [h('div', {}, h('h1', {}, `Halo, ${first}!`), h('div', { class: 'sub' }, 'Sekolah dan rumah, lebih dekat.')), h('div', { class: 'dash' }, status, addr, slots, acct)], actions: [] };
  },
};
