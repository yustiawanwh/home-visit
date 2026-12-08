import { h, ic, busy } from '../lib/ui.js';
import * as api from '../lib/api.js';

const field = (label, attrs, hint) => h('label', { class: 'lbl' }, label, hint ? h('small', {}, hint) : null, h('input', { class: 'inp', ...attrs }));
const errBox = () => h('div', { class: 'err', role: 'alert', hidden: true });
const show = (box, msg) => { box.textContent = msg ?? ''; box.hidden = !msg; };
const STEPS = 4; // alamat, lokasi, jadwal, agama
const NAMA = { 1: 'Senin', 2: 'Selasa', 3: 'Rabu', 4: 'Kamis', 5: 'Jumat', 6: 'Sabtu' };
const back = (ctx, to) => h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go(to) }, 'Kembali');
const after = (ctx, next) => (ctx.edit ? 'home' : next);

export const screens = {
  alamat(ctx) {
    const a = ctx.address, v = (k) => a[k] ?? '';
    const i = { jalan: field('Alamat jalan / dusun', { type: 'text', value: v('jalan') }), rt: field('RT / RW', { type: 'text', inputMode: 'numeric', placeholder: '003 / 005', value: v('rt') }), desa: field('Desa', { type: 'text', value: v('desa') }), kec: field('Kecamatan', { type: 'text', value: v('kec') }), patokan: field('Patokan rumah', { type: 'text', placeholder: 'Dekat masjid, cat hijau', value: v('patokan') }, 'Opsional') };
    const err = errBox(); const go = h('button', { type: 'button', class: 'btn main' }, 'Alamat sudah benar');
    go.addEventListener('click', () => {
      const g = (k) => i[k].querySelector('input').value.trim();
      Object.assign(a, { jalan: g('jalan'), rt: g('rt'), desa: g('desa'), kec: g('kec'), patokan: g('patokan') });
      if (!a.jalan || !a.desa || !a.kec) return show(err, 'Alamat, desa, dan kecamatan harus terisi.');
      if (!/^\d{1,3}\s*\/\s*\d{1,3}$/.test(a.rt)) return show(err, 'Isi RT / RW dengan format 003 / 005.');
      ctx.go('lokasi');
    });
    return { title: 'Alamat dan lokasi rumah', steps: [0, STEPS], body: [h('div', {}, h('h1', {}, 'Cek alamat rumah'), h('div', { class: 'sub' }, 'Ini data dari sekolah. Perbaiki jika ada yang tidak sesuai.')), h('div', { class: 'card', style: 'gap:14px' }, i.jalan, h('div', { class: 'grid2f' }, i.rt, i.desa), i.kec, i.patokan, err)], actions: [ctx.edit ? back(ctx, 'home') : null, go] };
  },
  lokasi(ctx) {
    const a = ctx.address; const err = errBox();
    const info = h('div', { class: 'map', role: 'status' });
    const link = h('a', { class: 'btn soft', target: '_blank', rel: 'noopener', hidden: true }, 'Lihat titik ini di Google Maps');
    const paint = () => { if (a.lat != null) { info.replaceChildren(h('div', {}, ic('pin', 28), h('div', {}, `Lokasi tersimpan: ${a.lat.toFixed(5)}, ${a.lng.toFixed(5)}`), a.acc ? h('div', { style: 'font-weight:500' }, `Ketepatan sekitar ${Math.round(a.acc)} m`) : null)); link.href = `https://www.google.com/maps?q=${a.lat},${a.lng}`; link.hidden = false; } else { info.replaceChildren('Belum ada penanda lokasi'); link.hidden = true; } };
    paint();
    const mark = h('button', { type: 'button', class: 'btn soft' }, ic('pin', 20), a.lat != null ? 'Tandai ulang lokasi' : 'Gunakan lokasi saya');
    mark.addEventListener('click', () => {
      if (!navigator.geolocation) return show(err, 'Peramban ini tidak mendukung lokasi. Kamu bisa lewati dulu.');
      show(err, ''); mark.disabled = true;
      navigator.geolocation.getCurrentPosition((p) => { a.lat = p.coords.latitude; a.lng = p.coords.longitude; a.acc = p.coords.accuracy; mark.disabled = false; paint(); },
        () => { mark.disabled = false; show(err, 'Lokasi tidak bisa dibaca. Pastikan izin lokasi aktif, atau lewati dulu dan tandai saat berada di rumah.'); }, { enableHighAccuracy: true, timeout: 15000 });
    });
    const next = h('button', { type: 'button', class: 'btn main' }, a.lat != null ? 'Simpan lokasi' : 'Lewati dulu');
    next.addEventListener('click', async () => { busy(next, true); try { await api.saveAddress(ctx.me, a); ctx.me.address = { ...a }; ctx.go(after(ctx, 'jadwal')); } catch (e) { busy(next, false, 'Simpan lokasi'); show(err, e.message); } });
    return { title: 'Alamat dan lokasi rumah', steps: [1, STEPS], body: [h('div', {}, h('h1', {}, 'Tandai lokasi rumah'), h('div', { class: 'sub' }, 'Agar wali kelas bisa menemukan rumahmu dengan peta. Hanya wali kelasmu yang melihatnya.')), h('div', { class: 'card', style: 'padding:14px;gap:12px' }, info, mark, link, err)], actions: [back(ctx, 'alamat'), next] };
  },
  jadwal(ctx) {
    const d = ctx.slots; const err = errBox(); const list = h('div', { class: 'card', style: 'padding:6px 16px;gap:0' });
    const note = field('Catatan untuk wali kelas', { type: 'text', placeholder: 'Contoh: ayah kerja shift, ibu di rumah setelah Zuhur', value: ctx.slotNote ?? '' }, 'Opsional');
    const draw = () => list.replaceChildren(...[1, 2, 3, 4, 5, 6].map((n) => {
      const s = d[n]; const row = h('div', { class: 'dayrow' });
      const b = h('button', { type: 'button', class: 'dayb', role: 'checkbox', 'aria-checked': String(!!s), onClick: () => { if (s) delete d[n]; else d[n] = { from: '15:00', to: '17:00' }; draw(); } }, h('span', { class: 'box' + (s ? ' on' : ''), html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' }), NAMA[n]);
      row.append(b);
      if (s) row.append(h('div', { style: 'display:flex;align-items:center;gap:8px' }, h('input', { class: 'tm', type: 'time', 'aria-label': `${NAMA[n]} mulai`, value: s.from, onChange: (e) => { s.from = e.target.value; } }), '–', h('input', { class: 'tm', type: 'time', 'aria-label': `${NAMA[n]} selesai`, value: s.to, onChange: (e) => { s.to = e.target.value; } })));
      return row;
    })); draw();
    const go = h('button', { type: 'button', class: 'btn main' }, 'Lanjut');
    go.addEventListener('click', async () => {
      ctx.slotNote = note.querySelector('input').value;
      const picked = Object.entries(d).map(([n, s]) => ({ n: Number(n), ...s })).sort((a, b) => a.n - b.n);
      if (!picked.length) return show(err, 'Pilih minimal satu hari.');
      const bad = picked.find((s) => !s.from || !s.to || s.from >= s.to); if (bad) return show(err, `Jam selesai ${NAMA[bad.n]} harus setelah jam mulai.`);
      busy(go, true); try { await api.saveSlots(ctx.me, picked); ctx.me.slots = picked; ctx.go(after(ctx, 'agama')); } catch (e) { busy(go, false, 'Lanjut'); show(err, e.message); }
    });
    return { title: 'Persiapan kunjungan', steps: [2, STEPS], body: [h('div', {}, h('h1', {}, 'Kapan boleh dikunjungi?'), h('div', { class: 'sub' }, 'Pilih hari dan jam yang tidak mengganggu pekerjaan orang tua atau wali.')), list, note, err], actions: [ctx.edit ? back(ctx, 'home') : back(ctx, 'lokasi'), go] };
  },
  agama(ctx) {
    let pick = ctx.me.religion; const err = errBox(); const box = h('div', { style: 'display:flex;flex-direction:column;gap:12px', role: 'radiogroup', 'aria-label': 'Agama' });
    const O = [['Islam', 'Survey memuat pertanyaan ibadah'], ['Non-Islam', 'Pertanyaan ibadah dilewati']];
    const draw = () => box.replaceChildren(...O.map(([l, t]) => h('button', { type: 'button', class: 'opt' + (pick === l ? ' on' : ''), role: 'radio', 'aria-checked': String(pick === l), onClick: () => { pick = l; show(err, ''); draw(); } }, h('span', { class: 'rad' }), h('span', {}, h('span', { style: 'display:block;font-weight:800' }, l), h('span', { style: 'display:block;font-size:13px;color:var(--mut);margin-top:2px' }, t))))); draw();
    const go = h('button', { type: 'button', class: 'btn main' }, ctx.edit ? 'Simpan' : 'Simpan dan mulai survey');
    go.addEventListener('click', async () => {
      if (!pick) return show(err, 'Pilih salah satu.');
      busy(go, true); try { await api.saveReligion(ctx.me, pick); ctx.me.religion = pick; if (!ctx.me.onboarded) { await api.markOnboarded(ctx.me); ctx.me.onboarded = true; } ctx.go(ctx.edit ? 'home' : 'survey1'); } catch (e) { busy(go, false, 'Simpan'); show(err, e.message); }
    });
    return { title: 'Persiapan kunjungan', steps: [3, STEPS], body: [h('div', {}, h('h1', {}, 'Agama'), h('div', { class: 'sub' }, 'Dipakai agar pertanyaan survey tentang kegiatan ibadah sesuai denganmu. Hanya wali kelas yang melihat jawabannya.')), box, err], actions: [ctx.edit ? back(ctx, 'home') : back(ctx, 'jadwal'), go] };
  },
};
