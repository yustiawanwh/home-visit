import './styles.css';
import { h } from './lib/ui.js';
import { stepBar } from './lib/ui.js';
import * as api from './lib/api.js';
import { screens as login } from './screens/login.js';
import { screens as onboard } from './screens/onboard.js';
import { screens as survey } from './screens/survey.js';
import { screens as home } from './screens/home.js';
import { screens as guru } from './screens/guru.js';
import * as T from './lib/teacher.js';
import { CONFIG_ERROR } from './lib/supabaseClient.js';

const SCREENS = { ...login, ...onboard, ...survey, ...home, ...guru };
const root = document.getElementById('root');

const ctx = {
  screen: 'ident', me: null, edit: false, fresh: false, cleanup: [],
  f: {}, login: null, newPin: null, flash: null,
  address: {}, slots: {}, slotNote: '', answers: {}, family: { job: '', dependents: '', plan: '', detail: '', note: '' }, photos: {},
  go(s) { if (s === 'home') this.edit = false; this.screen = s; render(); window.scrollTo(0, 0); },
  async afterGuruLogin() { this.g = await T.loadClass(); this.go('g-home'); },
  async afterLogin() {
    const me = await api.getMe(); if (!me) throw new Error('Gagal memuat akun. Coba lagi.');
    this.me = me; this.address = { ...(me.address ?? { jalan: 'Jl. Raya Karangkates', rt: '', desa: 'Karangkates', kec: 'Sumberpucung' }) };
    this.slots = Object.fromEntries(me.slots.map((s) => [s.n, { from: s.from, to: s.to }]));
    this.go(me.onboarded ? (me.surveyDone ? 'home' : 'home') : 'alamat');
  },
};

const getTheme = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
try { const t = localStorage.getItem('hv-theme'); if (t) document.documentElement.dataset.theme = t; } catch {}
const toggleTheme = () => { const t = getTheme() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('hv-theme', t); } catch {} render(); };

const SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
function render() {
  ctx.cleanup.splice(0).forEach((f) => f());
  const fn = SCREENS[ctx.screen] ?? SCREENS.ident; const s = fn(ctx);
  const dark = getTheme() === 'dark';
  const top = h('div', { class: 'top' }, h('div', { class: 'toprow' }, h('span', { class: 'brand' }, s.hero ? '' : (s.title ?? 'SMK Brantas Karangkates')), h('div', { style: 'display:flex;gap:8px;align-items:center' }, s.extra ?? null, h('button', { type: 'button', class: 'iconb', onClick: toggleTheme, 'aria-label': dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap', title: dark ? 'Mode terang' : 'Mode gelap', html: dark ? SUN : MOON }))), s.steps ? stepBar(...s.steps) : null);
  const hero = s.hero ? h('div', { class: 'hero' }, h('div', { style: 'font-size:14px;font-weight:700;opacity:.9;margin-bottom:auto' }, 'SMK Brantas Karangkates'), h('div', { class: 'big' }, 'Home Visit'), h('div', { style: 'font-size:14px;opacity:.85;margin-top:6px' }, 'Sekolah dan rumah, lebih dekat.')) : null;
  const acts = (s.actions ?? []).filter(Boolean);
  const shell = h('main', { class: 'shell', id: 'main' }, top, s.nav ?? null, h('div', { class: 'content' }, hero, ...s.body), acts.length ? h('div', { class: 'actions' }, ...acts) : null);
  const side = h('aside', { class: 'side', 'aria-hidden': 'true' }, h('div', { style: 'font-size:13px;font-weight:700;opacity:.85' }, 'SMK Brantas Karangkates'), h('div', { class: 'big' }, 'Home Visit'), h('div', { style: 'font-size:16px;opacity:.85;max-width:340px' }, 'Kunjungan wali kelas ke rumah murid, dijadwalkan sesuai waktu keluarga.'));
  root.replaceChildren(h('div', { class: 'app' + (s.wide ? ' wide' : '') }, s.wide ? null : side, shell));
  const f = root.querySelector('input:not([type=hidden]),textarea'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus({ preventScroll: true });
}

if (CONFIG_ERROR) { root.replaceChildren(h('div', { class: 'app' }, h('main', { class: 'shell' }, h('div', { class: 'content' }, h('div', { class: 'card' }, h('h1', {}, 'Konfigurasi belum lengkap'), h('div', { class: 'err', role: 'alert' }, CONFIG_ERROR)))))); } else (async () => { try { if ((await T.currentRole()) === 'guru') return await ctx.afterGuruLogin(); const me = await api.getMe(); if (me) await ctx.afterLogin(); else render(); } catch { render(); } })();
