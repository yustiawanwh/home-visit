import { h, ic, busy } from '../lib/ui.js';
import * as T from '../lib/teacher.js';
import { isDemo } from '../lib/api.js';
import { S1, S2, TIDY, slug } from './survey.js';

const NAMA = { 1: 'Senin', 2: 'Selasa', 3: 'Rabu', 4: 'Kamis', 5: 'Jumat', 6: 'Sabtu', 7: 'Minggu' };
const errBox = () => h('div', { class: 'err', role: 'alert', hidden: true });
const show = (b, m) => { b.textContent = m ?? ''; b.hidden = !m; };
const fmtDay = (iso) => new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = (iso) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
const initials = (n) => n.split(' ').slice(0, 2).map((w) => w[0]).join('');
const kv = (k, v) => h('div', { class: 'kv' }, h('span', {}, k), h('span', {}, v));
const addrText = (a) => (a ? `${a.jalan}, RT/RW ${a.rt}, ${a.desa}, ${a.kec}` : 'Belum diisi');
const TAG = { 'Belum survey': 'tag', Menunggu: 'tag warn', Terjadwal: 'tag', Selesai: 'tag ok' };
const tag = (s) => h('span', { class: TAG[s] ?? 'tag' }, s);
const mapsLink = (cls, href, text, kind = 'soft') => h('a', { class: 'btn ' + kind, href, target: '_blank', rel: 'noopener' }, ic('pin', 18), text);

export const logoutBtn = (ctx) => h('button', { type: 'button', class: 'chip', style: 'min-height:44px', onClick: async () => { await T.guruLogout(); ctx.g = null; ctx.go('ident'); } }, 'Keluar');
function nav(ctx, active) {
  const t = (id, label) => h('button', { type: 'button', class: 'navb' + (active === id ? ' on' : ''), 'aria-current': active === id ? 'page' : null, onClick: () => ctx.go(id) }, label);
  return h('nav', { class: 'nav', 'aria-label': 'Menu wali kelas' }, t('g-home', 'Beranda'), t('g-murid', 'Murid'), t('g-rute', 'Rute'), t('g-prospek', 'Prospek'));
}
const row = (ctx, s, right) => h('button', { type: 'button', class: 'lrow', onClick: () => { ctx.gId = s.id; ctx.go('g-detail'); } }, h('span', { class: 'av' }, initials(s.name)), h('span', { class: 'lmain' }, h('span', { class: 'lname' }, s.name), h('span', { class: 'lsub' }, right ?? '')), tag(T.statusOf(s)));

export const screens = {
  guru(ctx) {
    const em = h('input', { class: 'inp', type: 'email', autocomplete: 'username', placeholder: 'nama@sekolah.sch.id' }); const pw = h('input', { class: 'inp', type: 'password', autocomplete: 'current-password' });
    const err = errBox(); const go = h('button', { type: 'button', class: 'btn main' }, 'Masuk');
    const submit = async () => { show(err, ''); busy(go, true); try { await T.guruLogin(em.value.trim(), pw.value); await ctx.afterGuruLogin(); } catch (e) { busy(go, false, 'Masuk'); show(err, e.message); } };
    go.addEventListener('click', submit); pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    return { title: 'Wali kelas', body: [h('div', {}, h('h1', {}, 'Masuk wali kelas'), h('div', { class: 'sub' }, 'Gunakan akun guru yang dibuat admin sekolah.')), h('div', { class: 'card' }, h('label', { class: 'lbl' }, 'Email', em), h('label', { class: 'lbl' }, 'Kata sandi', pw), err), isDemo ? h('div', { class: 'note' }, 'Mode demo: isi email dan kata sandi apa saja untuk melihat data contoh.') : null],
      actions: [h('button', { type: 'button', class: 'btn ghost', onClick: () => ctx.go('ident') }, 'Kembali'), go] };
  },

  'g-home'(ctx) {
    const C = ctx.g, st = C.students, n = st.length, cnt = (f) => st.filter(f).length;
    const next = st.filter((s) => s.visit?.status === 'terjadwal' && s.visit.at).sort((a, b) => a.visit.at.localeCompare(b.visit.at))[0];
    const hero = h('div', { class: 'vhero wide' }, h('div', { style: 'font-size:13px;font-weight:700;opacity:.85;position:relative' }, 'Kunjungan berikutnya'),
      next ? h('div', { style: 'position:relative;display:flex;flex-direction:column;gap:12px' }, h('div', {}, h('div', { style: 'font-size:22px;font-weight:800;letter-spacing:-.02em' }, next.name), h('div', { style: 'font-size:13px;opacity:.9;margin-top:2px' }, `${fmtDay(next.visit.at)}, pukul ${fmtTime(next.visit.at)}`), h('div', { style: 'font-size:13px;opacity:.9' }, addrText(next.address))),
        h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, h('a', { class: 'btn inv', href: T.mapsTo(next.address), target: '_blank', rel: 'noopener' }, ic('pin', 18), 'Petunjuk arah di Google Maps'), h('button', { type: 'button', class: 'btn invo', onClick: () => { ctx.gId = next.id; ctx.go('g-detail'); } }, 'Buka detail')))
        : h('div', { style: 'position:relative;display:flex;flex-direction:column;gap:12px' }, h('div', { style: 'font-size:15px' }, 'Belum ada kunjungan terjadwal.'), h('button', { type: 'button', class: 'btn inv', style: 'align-self:flex-start', onClick: () => ctx.go('g-murid') }, 'Pilih murid')));
    const bars = [['Survey masuk', cnt((s) => s.surveyDone)], ['Terverifikasi lengkap', cnt((s) => s.surveyDone && T.verifiedCount(s) >= Object.keys(s.answers).length)], ['Kunjungan terjadwal', cnt((s) => s.visit?.status === 'terjadwal')], ['Kunjungan selesai', cnt((s) => s.visit?.status === 'selesai')]];
    const prog = h('div', { class: 'card' }, h('h2', {}, 'Kemajuan kelas'), ...bars.map(([l, v]) => h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, h('div', { style: 'display:flex;justify-content:space-between;font-size:13px' }, h('span', { style: 'font-weight:700' }, l), h('span', { style: 'color:var(--mut)' }, `${v} dari ${n}`)), h('div', { class: 'bar' }, h('i', { style: `width:${n ? Math.round((v / n) * 100) : 0}%` })))));
    const todo = st.filter((s) => T.statusOf(s) === 'Menunggu');
    const act = h('div', { class: 'card' }, h('h2', {}, 'Perlu tindakan'), todo.length ? h('div', { class: 'list' }, ...todo.map((s) => row(ctx, s, `Survey masuk, ${T.verifiedCount(s)} dari ${Object.keys(s.answers).length} terverifikasi`))) : h('div', { class: 'sub' }, 'Tidak ada. Semua survey yang masuk sudah dijadwalkan.'));
    const belum = st.filter((s) => !s.surveyDone);
    const bel = belum.length ? h('div', { class: 'card wide' }, h('h2', {}, `Belum mengisi survey (${belum.length})`), h('div', { class: 'list' }, ...belum.map((s) => row(ctx, s, `NIS ${s.nis}`)))) : null;
    return { wide: true, title: `Kelas ${C.className}`, extra: logoutBtn(ctx), nav: nav(ctx, 'g-home'), body: [h('div', {}, h('h1', {}, 'Dashboard wali kelas'), h('div', { class: 'sub' }, `${n} murid di kelas ${C.className}`)), h('div', { class: 'dash' }, hero, prog, act, bel)], actions: [] };
  },

  'g-murid'(ctx) {
    const st = ctx.g.students; const F = ['Semua', 'Belum survey', 'Menunggu', 'Terjadwal', 'Selesai']; ctx.gFilter ??= 'Semua'; ctx.gQ ??= '';
    const list = h('div', { class: 'surface list' }); const chips = h('div', { class: 'seq' });
    const draw = () => {
      chips.replaceChildren(...F.map((f) => h('button', { type: 'button', class: ctx.gFilter === f ? 'chipon' : 'chip', 'aria-pressed': String(ctx.gFilter === f), onClick: () => { ctx.gFilter = f; draw(); } }, f)));
      const q = ctx.gQ.trim().toLowerCase(); const rows = st.filter((s) => (ctx.gFilter === 'Semua' || T.statusOf(s) === ctx.gFilter) && (!q || s.name.toLowerCase().includes(q) || s.nis.includes(q)));
      list.replaceChildren(...(rows.length ? rows.map((s) => row(ctx, s, `NIS ${s.nis}${s.visit?.at ? ', ' + fmtDay(s.visit.at) : ''}`)) : [h('div', { style: 'padding:20px 0;text-align:center;color:var(--mut);font-size:13px' }, 'Tidak ada murid yang cocok.')]));
    };
    const q = h('input', { class: 'inp', type: 'search', placeholder: 'Cari nama atau NIS', 'aria-label': 'Cari murid', value: ctx.gQ, onInput: (e) => { ctx.gQ = e.target.value; draw(); } }); draw();
    return { wide: true, title: `Kelas ${ctx.g.className}`, extra: logoutBtn(ctx), nav: nav(ctx, 'g-murid'), body: [h('h1', {}, 'Murid'), q, chips, list], actions: [] };
  },

  'g-detail'(ctx) {
    const C = ctx.g, s = C.students.find((x) => x.id === ctx.gId); if (!s) { ctx.go('g-murid'); return { body: [], actions: [] }; }
    const a = s.address;
    const profil = h('div', { class: 'card' }, h('div', { style: 'display:flex;align-items:center;gap:12px' }, h('span', { class: 'av big' }, initials(s.name)), h('div', {}, h('h2', {}, s.name), h('div', { class: 'sub', style: 'margin:0' }, `NIS ${s.nis}, ${s.religion ?? 'agama belum diisi'}`))),
      h('div', {}, kv('Status', tag(T.statusOf(s))), kv('Alamat', addrText(a)), kv('Lokasi', a?.lat != null ? 'Sudah ditandai' : 'Belum ditandai'), s.family ? kv('Pekerjaan orang tua', s.family.job || '-') : null, s.family ? kv('Tanggungan', s.family.dependents ?? '-') : null, s.family ? kv('Rencana setelah lulus', T.PLAN[s.family.plan] ?? '-') : null, s.family?.detail ? kv(T.DETAIL_LABEL[s.family.plan] ?? 'Bidang', s.family.detail) : null),
      a ? mapsLink(C, T.mapsTo(a), 'Petunjuk arah di Google Maps') : null);

    // jadwal tersedia + penjadwalan
    const err = errBox(); const date = h('input', { class: 'inp', type: 'date', 'aria-label': 'Tanggal kunjungan', value: s.visit?.at ? new Date(s.visit.at).toLocaleDateString('sv') : '' });
    const time = h('input', { class: 'inp', type: 'time', 'aria-label': 'Jam kunjungan', value: s.visit?.at ? new Date(s.visit.at).toTimeString().slice(0, 5) : (s.slots[0]?.from ?? '09:00') });
    let warned = false; const save = h('button', { type: 'button', class: 'btn main', style: 'flex:none;width:100%' }, s.visit?.status === 'terjadwal' ? 'Ubah jadwal' : 'Jadwalkan kunjungan');
    save.addEventListener('click', async () => {
      if (!date.value || !time.value) return show(err, 'Isi tanggal dan jam.');
      const when = new Date(`${date.value}T${time.value}`); if (when < new Date()) return show(err, 'Waktu kunjungan sudah lewat.');
      const wd = when.getDay() === 0 ? 7 : when.getDay(); const ok = s.slots.some((x) => x.n === wd && time.value >= x.from && time.value < x.to);
      if (!ok && !warned) { warned = true; save.textContent = 'Tetap jadwalkan'; return show(err, 'Di luar waktu yang dipilih keluarga. Ketuk lagi untuk tetap menjadwalkan.'); }
      busy(save, true); try { await T.scheduleVisit(C, s, when.toISOString()); ctx.go('g-detail'); } catch (e) { busy(save, false, 'Jadwalkan kunjungan'); show(err, e.message); }
    });
    [date, time].forEach((i) => i.addEventListener('input', () => { warned = false; show(err, ''); save.textContent = s.visit?.status === 'terjadwal' ? 'Ubah jadwal' : 'Jadwalkan kunjungan'; }));
    const note = h('input', { class: 'inp', type: 'text', placeholder: 'Catatan kunjungan (opsional)' }); const ferr = errBox();
    const fin = s.visit?.status === 'terjadwal' ? h('div', { style: 'display:flex;flex-direction:column;gap:12px;padding-top:6px' }, note, h('button', { type: 'button', class: 'btn soft', onClick: async (e) => { try { await T.finishVisit(C, s, note.value); ctx.go('g-detail'); } catch (x) { show(ferr, x.message); } } }, 'Tandai kunjungan selesai'), ferr) : null;
    const jadwal = h('div', { class: 'card' }, h('h2', {}, 'Kunjungan'), h('div', { class: 'lsub' }, 'Waktu yang dipilih keluarga'),
      h('div', {}, s.slots.length ? s.slots.map((x) => kv(NAMA[x.n], `${x.from}–${x.to}`)) : h('div', { class: 'sub' }, 'Keluarga belum memilih waktu.')),
      s.visit?.at ? h('div', { class: 'note' }, `${s.visit.status === 'selesai' ? 'Selesai' : 'Terjadwal'}: ${fmtDay(s.visit.at)}, ${fmtTime(s.visit.at)}`) : null,
      s.visit?.status === 'selesai' ? null : h('div', { class: 'grid2f' }, h('label', { class: 'lbl' }, 'Tanggal', date), h('label', { class: 'lbl' }, 'Jam', time)),
      s.visit?.status === 'selesai' ? null : save, err, fin);

    // verifikasi dua lapis
    const items = [...S1.map(([k, l]) => [k, l]), ...S2.map(([k, l]) => [k, l])].filter(([k]) => s.answers[k]);
    const valText = (k, x) => { const base = { ada: 'Ada', tidak_ada: 'Tidak ada' }[x.value] ?? (S2.find((o) => o[0] === k)?.[2].find((o) => slug(o) === x.value)) ?? x.value; const t = TIDY.find((o) => o[1] === x.tidy)?.[0]; return t ? `${base}, ${t.toLowerCase()}` : base; };
    const verr = errBox();
    const ver = h('div', { class: 'card wide' }, h('h2', {}, 'Penilaian diri murid dan pengamatan Anda'), h('div', { class: 'sub', style: 'margin:0' }, 'Bandingkan jawaban murid dengan kenyataan saat kunjungan. Jawaban murid tidak berubah.'),
      s.surveyDone ? h('div', { class: 'vlist' }, ...items.map(([k, label]) => {
        const w = h('div', { class: 'seq', role: 'radiogroup', 'aria-label': `Pengamatan ${label}` }); const dr = () => w.replaceChildren(...[['Sesuai', 'sesuai'], ['Berbeda', 'berbeda']].map(([t, v]) => h('button', { type: 'button', class: 'pill' + (s.wali[k] === v ? ' on' : ''), role: 'radio', 'aria-checked': String(s.wali[k] === v), onClick: async () => { const prev = s.wali[k]; try { await T.setMatch(C, s, k, v); dr(); } catch (e) { s.wali[k] = prev; show(verr, e.message); } } }, t))); dr();
        return h('div', { class: 'vrow' }, h('div', {}, h('div', { style: 'font-weight:700' }, label), h('div', { class: 'sub', style: 'margin:0' }, valText(k, s.answers[k]))), w); })) : h('div', { class: 'sub' }, 'Murid belum mengirim survey.'), verr);

    // galeri foto bukti (opsional dari murid)
    const names = Object.fromEntries(S1.map(([k, l]) => [k, l])); const grid = h('div', { class: 'gal' }); const urls = [];
    const lb = h('div', { class: 'lb', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Foto diperbesar' }); const lbi = h('img', { alt: '' }); const lbc = h('button', { type: 'button', class: 'btn invo', onClick: () => { lb.hidden = true; } }, 'Tutup');
    lb.append(lbi, lbc); lb.addEventListener('click', (e) => { if (e.target === lb) lb.hidden = true; });
    const onEsc = (e) => { if (e.key === 'Escape') lb.hidden = true; }; document.addEventListener('keydown', onEsc); ctx.cleanup.push(() => { document.removeEventListener('keydown', onEsc); urls.forEach((u) => u.startsWith('blob:') && URL.revokeObjectURL(u)); });
    const cells = (s.photos ?? []).map((p, i) => { const label = `${names[p.key] ?? p.key} (foto ${i + 1})`; const b = h('button', { type: 'button', class: 'th', 'aria-label': `Perbesar ${label}`, disabled: true }, h('span', { class: 'spin' })); const cap = h('div', { class: 'thc' }, names[p.key] ?? p.key); grid.append(h('div', { class: 'thw' }, b, cap)); return { p, b, label }; });
    (async () => { for (let i = 0; i < cells.length; i += 4) await Promise.all(cells.slice(i, i + 4).map(async ({ p, b, label }) => { try { const u = await T.photoUrl(p); urls.push(u); b.replaceChildren(h('img', { src: u, alt: label, loading: 'lazy' })); b.disabled = false; b.addEventListener('click', () => { lbi.src = u; lbi.alt = label; lb.hidden = false; lbc.focus(); }); } catch { b.replaceChildren('Tidak tersedia'); b.classList.add('bad'); } })); })();
    const galeri = h('div', { class: 'card wide' }, h('h2', {}, `Foto bukti dari murid${s.photos?.length ? ` (${s.photos.length})` : ''}`), h('div', { class: 'sub', style: 'margin:0' }, 'Opsional bagi murid. Foto hanya terlihat oleh Anda dan pihak sekolah yang berwenang.'), s.photos?.length ? grid : h('div', { class: 'sub' }, 'Murid belum mengunggah foto.'), lb);

    // ekonomi (hanya guru)
    const L = ['Sangat mampu', 'Mampu', 'Kurang mampu', 'Tidak mampu']; const eerr = errBox(); const enote = h('input', { class: 'inp', type: 'text', placeholder: 'Catatan (opsional)', value: s.econ?.note ?? '' }); const ew = h('div', { class: 'seq', role: 'radiogroup', 'aria-label': 'Kondisi ekonomi' });
    const de = () => ew.replaceChildren(...L.map((t, i) => h('button', { type: 'button', class: 'pill' + (s.econ?.level === i + 1 ? ' on' : ''), role: 'radio', 'aria-checked': String(s.econ?.level === i + 1), onClick: async () => { const prev = s.econ; try { await T.setEcon(C, s, i + 1, enote.value); de(); show(eerr, ''); } catch (e) { s.econ = prev; show(eerr, e.message); } } }, t))); de();
    enote.addEventListener('change', async () => { if (s.econ) try { await T.setEcon(C, s, s.econ.level, enote.value); } catch (e) { show(eerr, e.message); } });
    const eco = h('div', { class: 'card' }, h('h2', {}, 'Kondisi ekonomi'), h('div', { class: 'sub', style: 'margin:0' }, 'Hanya Anda dan pihak sekolah yang berwenang yang melihat ini. Murid tidak pernah melihatnya.'), ew, enote, eerr);

    // reset PIN
    let armed = false; const rerr = errBox(); const rb = h('button', { type: 'button', class: 'btn ghost', style: 'flex:none;width:100%' }, 'Reset PIN murid');
    rb.addEventListener('click', async () => { if (!armed) { armed = true; rb.textContent = 'Ketuk lagi untuk benar-benar mereset PIN'; return setTimeout(() => { armed = false; rb.textContent = 'Reset PIN murid'; }, 5000); } busy(rb, true); try { await T.resetPin(s); busy(rb, false, 'PIN direset. Murid aktivasi ulang dengan nama ibu dan tanggal lahir.'); show(rerr, ''); } catch (e) { busy(rb, false, 'Reset PIN murid'); show(rerr, e.message); } });
    const acc = h('div', { class: 'card' }, h('h2', {}, 'Akun murid'), h('div', { class: 'sub', style: 'margin:0' }, 'Dipakai jika murid lupa PIN.'), rb, rerr);

    return { wide: true, title: s.name, extra: logoutBtn(ctx), nav: nav(ctx, 'g-murid'), body: [h('button', { type: 'button', class: 'linkb', onClick: () => ctx.go('g-murid') }, 'Kembali ke daftar murid'), h('div', { class: 'dash two' }, profil, jadwal, ver, galeri, eco, acc)], actions: [] };
  },

  'g-prospek'(ctx) {
    const P = T.prospek(ctx.g.students); const n = P.total, pct = (v) => (n ? Math.round((v / n) * 100) : 0);
    const sum = h('div', { class: 'card wide' }, h('h2', {}, 'Rencana setelah lulus'), h('div', { class: 'sub', style: 'margin:0' }, `${P.answered} dari ${n} murid sudah menjawab.`),
      ...['kerja', 'kuliah', 'wirausaha', 'belum_tahu'].map((k) => h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, h('div', { style: 'display:flex;justify-content:space-between;font-size:13px' }, h('span', { style: 'font-weight:700' }, T.PLAN[k]), h('span', { style: 'color:var(--mut)' }, `${P.plans[k].length} murid (${pct(P.plans[k].length)}%)`)), h('div', { class: 'bar' }, h('i', { style: `width:${pct(P.plans[k].length)}%` })))));
    const grp = (k) => h('div', { class: 'card' }, h('h2', {}, `${T.PLAN[k]}: ${T.DETAIL_LABEL[k].toLowerCase()}`),
      P.groups[k].length ? h('div', { class: 'list' }, ...P.groups[k].map((g) => h('div', { class: 'pgrp' }, h('div', { style: 'display:flex;justify-content:space-between;gap:8px' }, h('span', { style: 'font-weight:700' }, g.label), h('span', { class: 'tag' }, `${g.n} murid`)), h('div', { class: 'seq' }, ...g.students.map((s) => h('button', { type: 'button', class: 'chip', onClick: () => { ctx.gId = s.id; ctx.go('g-detail'); } }, s.name)))))) : h('div', { class: 'sub' }, 'Belum ada murid yang memilih ini.'));
    const none = P.none.length ? h('div', { class: 'card wide' }, h('h2', {}, `Belum menjawab (${P.none.length})`), h('div', { class: 'seq' }, ...P.none.map((s) => h('button', { type: 'button', class: 'chip', onClick: () => { ctx.gId = s.id; ctx.go('g-detail'); } }, s.name)))) : null;
    return { wide: true, title: `Kelas ${ctx.g.className}`, extra: logoutBtn(ctx), nav: nav(ctx, 'g-prospek'), body: [h('div', {}, h('h1', {}, 'Prospek lulusan'), h('div', { class: 'sub' }, 'Dari jawaban murid. Nama bidang yang sama ditulis berbeda huruf besar-kecilnya dihitung satu.')), h('div', { class: 'dash' }, sum, grp('kerja'), grp('kuliah'), grp('wirausaha'), none)], actions: [] };
  },

  'g-rute'(ctx) {
    const st = ctx.g.students; const sched = st.filter((s) => s.visit?.status === 'terjadwal' && s.visit.at).sort((a, b) => a.visit.at.localeCompare(b.visit.at));
    const near = st.filter((s) => !s.visit && s.address).map((s) => ({ s, d: T.km(T.SCHOOL, s.address) })).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));
    const all = T.mapsRoute(sched);
    const r1 = h('div', { class: 'card' }, h('h2', {}, 'Kunjungan terjadwal'), h('div', { class: 'sub', style: 'margin:0' }, 'Urut menurut tanggal. Rute gabungan maksimal 10 titik dan hanya memuat rumah yang sudah ditandai.'),
      sched.length ? h('div', { class: 'list' }, ...sched.map((s, i) => h('div', { class: 'lrow static' }, h('span', { class: 'av' }, String(i + 1)), h('span', { class: 'lmain' }, h('span', { class: 'lname' }, s.name), h('span', { class: 'lsub' }, `${fmtDay(s.visit.at)}, pukul ${fmtTime(s.visit.at)}`)), h('a', { class: 'tag', href: T.mapsTo(s.address), target: '_blank', rel: 'noopener', 'aria-label': `Arah ke rumah ${s.name}` }, 'Arah')))) : h('div', { class: 'sub' }, 'Belum ada kunjungan terjadwal.'),
      all ? mapsLink(null, all, 'Buka seluruh rute di Google Maps', 'main') : null);
    const r2 = h('div', { class: 'card' }, h('h2', {}, 'Belum dijadwalkan, terdekat dari sekolah'), h('div', { class: 'sub', style: 'margin:0' }, 'Jarak lurus dari sekolah, sebagai bantuan memilih urutan.'),
      near.length ? h('div', { class: 'list' }, ...near.map(({ s, d }) => row(ctx, s, `${d != null ? d.toFixed(1).replace('.', ',') + ' km' : 'Lokasi belum ditandai'}, ${s.address.desa}`))) : h('div', { class: 'sub' }, 'Semua murid sudah terjadwal.'));
    return { wide: true, title: `Kelas ${ctx.g.className}`, extra: logoutBtn(ctx), nav: nav(ctx, 'g-rute'), body: [h('h1', {}, 'Rute kunjungan'), h('div', { class: 'dash' }, r1, r2)], actions: [] };
  },
};
