import { h, ic, busy } from '../lib/ui.js';
import * as api from '../lib/api.js';
import { uploadPhoto } from '../lib/uploadPhoto.js';
import { isDemo } from '../lib/api.js';

export const slug = (t) => t.toLowerCase().replace(/[^a-z]+/g, '_');
const errBox = () => h('div', { class: 'err', role: 'alert', hidden: true });
const show = (box, msg) => { box.textContent = msg ?? ''; box.hidden = !msg; };
export const TIDY = [['Tidak rapi', 'tidak_rapi'], ['Rapi', 'rapi'], ['Rapi sekali', 'rapi_sekali']];

export const S1 = [['tempat_ibadah', 'Tempat ibadah', true, true], ['meja_belajar', 'Meja belajar', true, true], ['kamar_mandi', 'Kamar mandi', true, true], ['tempat_tidur', 'Tempat tidur', true, true], ['stiker_keluarga_besar_smk', 'Stiker Keluarga Besar SMK', false, false]];
export const S2 = [['salim', 'Salim saat berangkat dan pulang', ['Tidak salim', 'Salim']], ['tepat_waktu', 'Waktu berangkat dan pulang', ['Tidak tepat waktu', 'Tepat waktu']], ['seragam', 'Seragam', ['Kurang rapi', 'Lengkap dan rapi']], ['membantu_ortu', 'Membantu orang tua', ['Jarang', 'Selalu']], ['penggunaan_hp', 'Penggunaan HP', ['Melebihi batas', 'Sewajarnya']]];

const pills = (opts, current, onPick, label) => { const w = h('div', { class: 'seq', role: 'radiogroup', 'aria-label': label }); const draw = () => w.replaceChildren(...opts.map(([t, v]) => h('button', { type: 'button', class: 'pill' + (current() === v ? ' on' : ''), role: 'radio', 'aria-checked': String(current() === v), onClick: () => { onPick(v); draw(); } }, t))); draw(); return w; };

function photoBlock(ctx, key) {
  const st = h('div', { class: 'photostate', role: 'status' }); const input = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const paint = () => { const p = ctx.photos[key]; st.textContent = !p ? '' : p.state === 'up' ? `Mengunggah ${p.name} · ${p.pct ?? 0}%` : p.state === 'ok' ? `${p.name} · Terunggah${isDemo ? ' (simulasi)' : ''}` : 'Belum terkirim. Survey tetap bisa dilanjutkan.'; };
  input.addEventListener('change', async () => {
    const f = input.files?.[0]; if (!f) return; ctx.photos[key] = { state: 'up', name: f.name, pct: 0 }; paint();
    try { if (isDemo) await new Promise((r) => setTimeout(r, 600)); else await uploadPhoto(key, f, (pct) => { ctx.photos[key].pct = pct; paint(); }); ctx.photos[key].state = 'ok'; } catch { ctx.photos[key].state = 'fail'; } paint();
  });
  paint();
  return h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, h('button', { type: 'button', class: 'photo', onClick: () => input.click() }, ic('camera', 20), 'Tambah foto (opsional)'), input, st);
}

export const screens = {
  survey1(ctx) {
    const a = ctx.answers; const items = S1.filter(([k]) => k !== 'tempat_ibadah' || ctx.me.religion !== 'Non-Islam');
    const err = errBox(); const grid = h('div', { class: 'items' });
    for (const [key, label, tidy, photo] of items) {
      a[key] ??= {}; const x = a[key]; const tidyWrap = h('div');
      const drawTidy = () => tidyWrap.replaceChildren(...(tidy && x.value === 'ada' ? [pills(TIDY, () => x.tidy, (v) => { x.tidy = v; }, `Kerapian ${label}`)] : []));
      grid.append(h('div', { class: 'item' }, h('div', { class: 'itemhead' }, label, photo ? h('small', {}, 'Foto opsional') : null), pills([['Tidak ada', 'tidak_ada'], ['Ada', 'ada']], () => x.value, (v) => { x.value = v; if (v !== 'ada') delete x.tidy; drawTidy(); }, label), tidyWrap, photo ? photoBlock(ctx, key) : null)); drawTidy();
    }
    const go = h('button', { type: 'button', class: 'btn main' }, 'Lanjut');
    go.addEventListener('click', () => { const miss = items.find(([k, , t]) => !a[k]?.value || (t && a[k].value === 'ada' && !a[k].tidy)); if (miss) return show(err, `Lengkapi bagian "${miss[1]}".`); ctx.go('survey2'); });
    return { title: 'Survey 1 dari 3', steps: [0, 3], body: [h('div', {}, h('h1', {}, 'Kondisi rumah'), h('div', { class: 'sub' }, 'Jawab apa adanya. Wali kelas akan mengecek saat berkunjung.')), h('div', { class: 'note' }, 'Foto tidak wajib dan hanya dilihat wali kelasmu. Jangan ikut memotret wajah orang lain.'), grid, err], actions: [h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go('home') }, 'Nanti saja'), go] };
  },
  survey2(ctx) {
    const a = ctx.answers; const err = errBox(); const grid = h('div', { class: 'items' });
    for (const [key, label, opts] of S2) { a[key] ??= {}; const x = a[key]; grid.append(h('div', { class: 'item' }, h('div', { class: 'itemhead' }, label), pills(opts.map((o) => [o, slug(o)]), () => x.value, (v) => { x.value = v; }, label))); }
    const go = h('button', { type: 'button', class: 'btn main' }, 'Lanjut');
    go.addEventListener('click', () => { const miss = S2.find(([k]) => !a[k]?.value); if (miss) return show(err, `Lengkapi bagian "${miss[1]}".`); ctx.go('survey3'); });
    return { title: 'Survey 2 dari 3', steps: [1, 3], body: [h('div', {}, h('h1', {}, 'Kebiasaan sehari-hari'), h('div', { class: 'sub' }, 'Tidak ada jawaban yang membuatmu dihukum. Jujur itu cukup.')), h('div', { class: 'note' }, 'Bagian ini tidak memakai foto.'), grid, err], actions: [h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go('survey1') }, 'Kembali'), go] };
  },
  survey3(ctx) {
    const f = ctx.family; f.detail ??= ''; const err = errBox(); let agree = false;
    const job = h('label', { class: 'lbl' }, 'Pekerjaan orang tua / wali', h('input', { class: 'inp', type: 'text', value: f.job, onInput: (e) => { f.job = e.target.value; } }));
    const dep = h('label', { class: 'lbl' }, 'Jumlah tanggungan keluarga', h('input', { class: 'inp', type: 'number', inputMode: 'numeric', min: 0, max: 30, value: f.dependents, onInput: (e) => { f.dependents = e.target.value; } }));
    const note = h('label', { class: 'lbl' }, 'Catatan untuk wali kelas', h('small', {}, 'Opsional'), h('textarea', { class: 'ta', onInput: (e) => { f.note = e.target.value; } }, f.note));
    const DETAIL = { kerja: ['Bidang pekerjaan apa?', 'Contoh: otomotif, manufaktur, administrasi', ['Otomotif', 'Manufaktur', 'Perbengkelan', 'Administrasi', 'Perkantoran', 'Lainnya']], kuliah: ['Jurusan apa yang ingin diambil?', 'Contoh: Teknik Mesin', ['Teknik Mesin', 'Teknik Otomotif', 'Teknik Industri', 'Pendidikan Teknik', 'Teknik Elektro', 'Lainnya']], wirausaha: ['Bidang usaha apa?', 'Contoh: bengkel, kuliner, perdagangan', ['Bengkel', 'Kuliner', 'Perdagangan', 'Jasa', 'Pertanian', 'Lainnya']] };
    const detailBox = h('div');
    const drawDetail = () => { const d = DETAIL[f.plan]; if (!d) return detailBox.replaceChildren(); const id = 'dl-' + f.plan; detailBox.replaceChildren(h('label', { class: 'lbl' }, d[0], h('small', {}, 'Opsional, boleh dikosongkan'), h('input', { class: 'inp', type: 'text', maxLength: 80, list: id, placeholder: d[1], value: f.detail, onInput: (e) => { f.detail = e.target.value; } }), h('datalist', { id }, d[2].map((o) => h('option', { value: o }))))); };
    const plan = pills([['Kerja', 'kerja'], ['Kuliah', 'kuliah'], ['Wirausaha', 'wirausaha'], ['Belum tahu', 'belum_tahu']], () => f.plan, (v) => { if (f.plan !== v) f.detail = ''; f.plan = v; drawDetail(); }, 'Rencana setelah lulus'); drawDetail();
    const cb = h('input', { type: 'checkbox', style: 'width:24px;height:24px;flex:none;accent-color:var(--pri)', onChange: (e) => { agree = e.target.checked; } });
    const go = h('button', { type: 'button', class: 'btn main' }, 'Kirim survey');
    go.addEventListener('click', async () => {
      if (f.dependents !== '' && (Number(f.dependents) < 0 || Number(f.dependents) > 30 || !Number.isInteger(Number(f.dependents)))) return show(err, 'Tanggungan berupa angka 0 sampai 30.');
      if (!agree) return show(err, 'Centang pernyataan di bawah dulu.');
      busy(go, true); try { await api.submitSurvey(ctx.me, ctx.answers, f); ctx.me.surveyDone = true; ctx.go('selesai'); } catch (e) { busy(go, false, 'Kirim survey'); show(err, e.message); }
    });
    return { title: 'Survey 3 dari 3', steps: [2, 3], body: [h('div', {}, h('h1', {}, 'Keluarga dan rencana'), h('div', { class: 'sub' }, 'Isi data yang kamu ketahui. Boleh dikosongkan jika tidak tahu.')), h('div', { class: 'card', style: 'gap:14px' }, job, dep, h('div', { class: 'lbl' }, 'Rencana setelah lulus', plan), detailBox, note), h('label', { style: 'display:flex;gap:12px;align-items:flex-start;font-size:14px' }, cb, 'Saya menjawab dengan jujur dan paham wali kelas akan mengecek saat berkunjung.'), err], actions: [h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go('survey2') }, 'Kembali'), go] };
  },
  selesai(ctx) {
    return { title: 'Survey', body: [h('div', { class: 'center' }, h('span', { class: 'badge' }, ic('check', 40, 2.2)), h('h1', {}, 'Survey terkirim'), h('div', { class: 'sub', style: 'max-width:320px' }, 'Terima kasih. Wali kelas akan memeriksa jawabanmu dan menghubungi sesuai jadwal yang kamu pilih.'))], actions: [h('button', { type: 'button', class: 'btn main', onClick: () => ctx.go('home') }, 'Ke beranda')] };
  },
};
