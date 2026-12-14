// Pembaca CSV sederhana: koma atau titik koma, tanda kutip ganda, BOM dari Excel.
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  const s = String(text).replace(/^﻿/, '');
  const first = s.split(/\r?\n/, 1)[0] ?? '';
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
  if (!rows.length) return { headers: [], rows: [] };
  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return { headers, rows: rows.slice(1).map((r, i) => ({ _line: i + 2, ...Object.fromEntries(headers.map((k, j) => [k, (r[j] ?? '').trim()])) })) };
}
export const REQUIRED = ['nis', 'nama', 'kelas', 'tanggal_lahir', 'nama_ibu'];
export const TEMPLATE = 'nis;nama;kelas;tanggal_lahir;nama_ibu;jalan;rt_rw;desa;kecamatan;patokan\r\n2024001;Contoh Murid;X TKR 1;17/05/2008;Siti Aminah;Jl. Raya Karangkates;003 / 005;Karangkates;Sumberpucung;Dekat masjid\r\n';
