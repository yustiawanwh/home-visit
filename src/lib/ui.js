export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list' && k !== 'role') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
const svg = (d, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  check: (s, w) => svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', s, w),
  lock: (s) => svg('<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>', s),
  pin: (s) => svg('<path d="M12 21c-5-5.2-7-8.4-7-11.2a7 7 0 0 1 14 0c0 2.8-2 6-7 11.2z"/><circle cx="12" cy="9.8" r="2.4"/>', s),
  camera: (s) => svg('<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', s),
  arrow: (s) => svg('<path d="M5 12h14M13 6l6 6-6 6"/>', s),
};
export const ic = (name, s, w) => h('span', { html: icon[name](s, w), style: 'display:inline-flex' });
export const stepBar = (i, n) => h('div', { class: 'steps', role: 'img', 'aria-label': `Langkah ${i + 1} dari ${n}` }, Array.from({ length: n }, (_, k) => h('div', { class: 'seg' + (k <= i ? ' on' : '') })));
export const busy = (btn, on, label) => { btn.disabled = on; btn.replaceChildren(...(on ? [h('span', { class: 'spin' }), 'Memproses…'] : [label])); };
