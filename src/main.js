import './styles.css';
import { h } from './lib/ui.js';
import { stepBar } from './lib/ui.js';
import * as api from './lib/api.js';
import { screens as login } from './screens/login.js';
import { screens as onboard } from './screens/onboard.js';
import { screens as survey } from './screens/survey.js';
import { screens as home } from './screens/home.js';
import { screens as guru } from './screens/guru.js';
import { screens as adminScreens } from './screens/admin.js';
import * as A from './lib/admin.js';
import * as T from './lib/teacher.js';
import { CONFIG_ERROR } from './lib/supabaseClient.js';

const SCREENS = { ...login, ...onboard, ...survey, ...home, ...guru, ...adminScreens };
const root = document.getElementById('root');

const ctx = {
  screen: 'ident', me: null, edit: false, fresh: false, cleanup: [],
  f: {}, login: null, newPin: null, flash: null,
  address: {}, slots: {}, slotNote: '', answers: {}, family: { job: '', dependents: '', plan: '', detail: '', note: '' }, photos: {},
  go(s) { if (s === 'home') this.edit = false; this.screen = s; render(); window.scrollTo(0, 0); },
  settings: { ...A.DEFAULT_SETTINGS },
  async afterGuruLogin() { const [g, me] = await Promise.all([T.loadClass(), A.myProfile().catch(() => null)]); this.g = g; this.me = me; this.adm = null; this.go('g-home'); },
  async logoutGuru() { await T.guruLogout(); this.g = null; this.me = null; this.adm = null; this.imp = null; this.go('ident'); },
  async resetDemo() { await T.resetGuruDemo(); A.resetAdminDemo(); await api.resetDemo(); location.reload(); },
  setTheme(v) { try { if (v === 'system') { localStorage.removeItem('hv-theme'); delete document.documentElement.dataset.theme; } else { localStorage.setItem('hv-theme', v); document.documentElement.dataset.theme = v; } } catch {} render(); },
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
const NAVI = {
  'g-home': '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
  'g-murid': '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 19a5 5 0 0 0-2.5-4.3"/>',
  'g-rute': '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
  'g-prospek': '<path d="M3 20h18M7 16V10M12 16V6M17 16v-4"/>',
  'g-data': '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>',
};
const NAV_ACTIVE = { 'g-detail': 'g-murid', 'g-kelas': 'g-data', 'g-muridx': 'g-data', 'g-guru': 'g-data' };
const GEAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
function guruNav() {
  const active = NAV_ACTIVE[ctx.screen] ?? ctx.screen;
  const items = [['g-home', 'Beranda'], ['g-murid', 'Murid'], ['g-rute', 'Rute'], ['g-prospek', 'Prospek'], ...(ctx.me?.role === 'admin' ? [['g-data', 'Data']] : [])];
  return h('nav', { class: 'nav', 'aria-label': 'Menu guru' }, items.map(([id, label]) => h('button', { type: 'button', class: 'navb' + (active === id ? ' on' : ''), 'aria-current': active === id ? 'page' : null, onClick: () => ctx.go(id) },
    h('span', { class: 'navi', html: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAVI[id]}</svg>` }), h('span', {}, label))));
}
function render() {
  ctx.cleanup.splice(0).forEach((f) => f());
  const fn = SCREENS[ctx.screen] ?? SCREENS.ident; const s = fn(ctx);
  const isGuru = ctx.screen.startsWith('g-') && ctx.g;
  const school = ctx.settings?.school_name || 'SMK Brantas Karangkates';
  if (isGuru) { s.nav = guruNav(); s.extra = h('button', { type: 'button', class: 'iconb' + (ctx.screen === 'g-set' ? ' on' : ''), 'aria-label': 'Pengaturan', title: 'Pengaturan', onClick: () => ctx.go('g-set'), html: GEAR }); }
  const dark = getTheme() === 'dark';
  const top = h('div', { class: 'top' }, h('div', { class: 'toprow' }, h('span', { class: 'brand' }, s.hero ? '' : (s.title ?? school)), h('div', { style: 'display:flex;gap:8px;align-items:center' }, s.extra ?? null, h('button', { type: 'button', class: 'iconb', onClick: toggleTheme, 'aria-label': dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap', title: dark ? 'Mode terang' : 'Mode gelap', html: dark ? SUN : MOON }))), s.steps ? stepBar(...s.steps) : null);
  const hero = s.hero ? h('div', { class: 'hero' }, h('div', { style: 'font-size:14px;font-weight:700;opacity:.9;margin-bottom:auto' }, school), h('div', { class: 'big' }, 'Home Visit'), h('div', { style: 'font-size:14px;opacity:.85;margin-top:6px' }, 'Sekolah dan rumah, lebih dekat.')) : null;
  const acts = (s.actions ?? []).filter(Boolean);
  const shell = h('main', { class: 'shell', id: 'main' }, top, s.nav ?? null, h('div', { class: 'content' }, hero, ...s.body), acts.length ? h('div', { class: 'actions' }, ...acts) : null);
  const side = h('aside', { class: 'side', 'aria-hidden': 'true' }, h('div', { style: 'font-size:13px;font-weight:700;opacity:.85' }, school), h('div', { class: 'big' }, 'Home Visit'), h('div', { style: 'font-size:16px;opacity:.85;max-width:340px' }, 'Kunjungan wali kelas ke rumah murid, dijadwalkan sesuai waktu keluarga.'));
  root.replaceChildren(h('div', { class: 'app' + (s.wide ? ' wide' : '') + (s.nav ? ' hasnav' : '') }, s.wide ? null : side, shell));
  const f = root.querySelector('input:not([type=hidden]),textarea'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus({ preventScroll: true });
}

if (CONFIG_ERROR) { root.replaceChildren(h('div', { class: 'app' }, h('main', { class: 'shell' }, h('div', { class: 'content' }, h('div', { class: 'card' }, h('h1', {}, 'Konfigurasi belum lengkap'), h('div', { class: 'err', role: 'alert' }, CONFIG_ERROR)))))); } else (async () => { try { ctx.settings = await A.getSettings().catch(() => ctx.settings); if ((await T.currentRole()) === 'guru') return await ctx.afterGuruLogin(); const me = await api.getMe(); if (me) await ctx.afterLogin(); else render(); } catch { render(); } })();
