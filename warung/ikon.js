'use strict';
/* Semua gambar digambar sendiri untuk aplikasi ini. */
const wajah = (x, y) => `<g stroke="none"><circle cx="${x - 6}" cy="${y}" r="1.9" fill="#4a382c"/><circle cx="${x + 6}" cy="${y}" r="1.9" fill="#4a382c"/>
  <ellipse cx="${x - 10}" cy="${y + 4}" rx="2.8" ry="1.8" fill="#f0826a" opacity=".6"/><ellipse cx="${x + 10}" cy="${y + 4}" rx="2.8" ry="1.8" fill="#f0826a" opacity=".6"/></g>
  <path d="M${x - 2.6} ${y + 2.6}q2.6 3 5.2 0" fill="none" stroke-width="1.7"/>`;
const svg = isi => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#5b4636" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${isi}</svg>`;
const karung = (w, ikat) => svg(`<path fill="${w}" d="M18 20Q13 40 15 54q17 6 34 0 2-14-3-34z"/><path fill="${ikat}" d="M18 20q14 6 28 0l3-9q-17 6-34 0z"/>${wajah(32, 38)}`);
const botol = (w, tutup) => svg(`<path fill="${tutup}" d="M26 5h12v8H26z"/><path fill="${w}" d="M26 13h12v6q9 4 9 13v22q0 5-5 5H22q-5 0-5-5V32q0-9 9-13z"/><path d="M22 33q0-5 4-8" stroke="#fff" opacity=".8"/>${wajah(32, 42)}`);
const bungkus = (w, pita) => svg(`<path fill="${w}" d="M14 10l4 3 5-3 4 3 5-3 5 3 4-3 5 3 4-3v44l-4-3-5 3-4-3-5 3-5-3-4 3-5-3-4 3z"/><path fill="${pita}" stroke="none" d="M15 18h34v9H15z"/>${wajah(32, 38)}`);
const GAMBAR = {
  beras: karung('#fbf1da', '#e3c78d'), gula: karung('#ffffff', '#f3a9bd'), tepung: karung('#f3ead9', '#9cc6e6'),
  telur: svg(`<path fill="#fbd9b0" d="M32 8c12 0 20 19 20 30a20 18 0 0 1-40 0C12 27 20 8 32 8z"/><path d="M22 24q3-7 7-9" stroke="#fff" opacity=".8"/>${wajah(32, 38)}`),
  minyak: botol('#f8cc52', '#5f9e54'), teh: botol('#d98e4f', '#d8543a'), air: botol('#b5e2f2', '#3f8fc0'), kecap: botol('#8a5a44', '#d8543a'),
  mie: svg(`<path d="M41 20 53 5M46 22 60 9"/><path fill="#fbdf8b" d="M12 31q1-12 11-10 5-8 12-2 8-5 11 2 6 1 6 10z"/><path fill="#e56b4c" d="M8 31h48q-2 23-16 26H24Q10 54 8 31z"/>${wajah(32, 41)}`),
  kerupuk: svg(`<path fill="#ffeec4" d="M32 8q7-3 11 4 9 0 9 9 7 6 2 13 2 9-7 11-3 9-12 7-7 6-12-1-10 1-11-8-8-4-4-12-4-8 4-12 1-9 10-8 4-6 10-3z"/>${wajah(31, 30)}`),
  kopi: svg(`<path d="M23 16q-4-4 0-9M34 16q-4-4 0-9"/><path d="M47 30q11-1 10 8-1 8-12 7"/><path fill="#fff6e4" d="M12 23h35v18q0 15-14 15h-7q-14 0-14-15z"/><path fill="#a4683f" d="M12 23h35v5H12z"/>${wajah(29.5, 39)}`),
  susu: svg(`<path fill="#fff" d="M16 24 24 8h16l8 16v32H16z"/><path fill="#8ec9ea" d="M16 24 24 8h16l8 16z"/>${wajah(32, 39)}`),
  sabun: svg(`<circle cx="47" cy="13" r="5" fill="#d9f0fa"/><circle cx="36" cy="9" r="3" fill="#d9f0fa"/><rect x="8" y="21" width="48" height="33" rx="14" fill="#f8bccb"/>${wajah(32, 36)}`),
  deterjen: bungkus('#a8d4f3', '#fff'), snack: bungkus('#fbd35f', '#e56b4c'), sachet: bungkus('#f2b98c', '#fff'),
  gas: svg(`<path d="M22 20v-9h20v9"/><path fill="#94cf7e" d="M14 30q0-11 18-11t18 11v17q0 10-18 10T14 47z"/><path d="M20 31q1-5 7-6" stroke="#fff" opacity=".8"/>${wajah(32, 39)}`),
  roti: svg(`<path fill="#f0b46c" d="M13 31Q6 28 9 20q4-9 23-9t23 9q3 8-4 11v20q0 4-4 4H17q-4 0-4-4z"/>${wajah(32, 36)}`),
  es: svg(`<path fill="#efb872" d="M20 34h24L32 60z"/><path fill="#f9bfd0" d="M14 34q-3-7 4-10Q18 8 32 8t14 16q7 3 4 10z"/>${wajah(32, 23)}`),
  sayur: svg(`<path fill="#7dbb64" d="M31 18Q26 6 16 9q1 10 15 9zM33 18q3-14 15-12 0 12-15 12z"/><path fill="#f3914f" d="M14 26q18-13 36 0 3 16-18 33Q11 42 14 26z"/>${wajah(32, 32)}`),
  rokok: svg('<path fill="#fff6e4" d="M20 12h6v14h-6zM29 7h6v19h-6zM38 12h6v14h-6z"/><path fill="#e2b377" stroke="none" d="M21 13h4v4h-4zM30 8h4v4h-4zM39 13h4v4h-4z"/><path fill="#d8543a" d="M14 22h36v34H14z"/><path fill="#fff6e4" d="M14 32h36v12H14z"/>'),
  kotak: svg(`<path fill="#e2b377" d="M9 23h46v31H9z"/><path fill="#f0cd98" d="M9 23l6-11h34l6 11z"/><path d="M32 12v11"/>${wajah(32, 37)}`),
};
// Urutan penting: yang lebih khusus lebih dulu.
const KATA = [
  [/rokok|\broko\b|sampoerna|djarum|gudang garam|surya|marlboro|magnum|dji sam soe|filter|kretek/, 'rokok'],
  [/krupuk|kerupuk|rempeyek|emping/, 'kerupuk'], [/es krim|es lilin|ice cream/, 'es'], [/telu?r/, 'telur'], [/beras|ketan/, 'beras'], [/gula/, 'gula'], [/tepung|terigu|garam/, 'tepung'],
  [/minyak/, 'minyak'], [/kecap|saus|sambal|cuka/, 'kecap'], [/mie\b|mi\b|indomie|sedap|bihun|sarimi|bakso/, 'mie'], [/kopi|energen|cappu/, 'kopi'], [/susu|yogh?urt|milo/, 'susu'], [/teh|sirup|jus|soda|cola|sprite|fanta/, 'teh'],
  [/deterjen|rinso|daia|pewangi|molto|so klin/, 'deterjen'], [/sabun|sampo|shampo|odol|pasta gigi|sunlight/, 'sabun'], [/air\b|aqua|galon|mineral/, 'air'], [/gas|elpiji|lpg/, 'gas'], [/roti|kue|biskuit|donat|wafer/, 'roti'],
  [/sayur|wortel|cabai|cabe|bawang|tomat|kentang|buah|pisang/, 'sayur'], [/snack|chiki|keripik|kripik|permen|coklat|kacang/, 'snack'], [/bumbu|masako|royco|sachet/, 'sachet'],
];
const ikonBarang = nama => GAMBAR[(KATA.find(([r]) => r.test(String(nama).toLowerCase())) || [0, 'kotak'])[1]];

const kucing = mata => `<svg class="kucing" viewBox="0 0 160 150" aria-hidden="true" fill="none" stroke="#5b4636" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M122 122q24-2 20-24-2-10 6-14" stroke-width="9" stroke="#5b4636"/><path d="M122 122q24-2 20-24-2-10 6-14" stroke="#f2a65a" stroke-width="4"/>
  <path fill="#f2a65a" d="M38 142q-4-50 42-52 46 2 42 52z"/><path fill="#fff3dd" d="M56 100q24 12 48 0l5 42H51z"/><path fill="#6aa85a" d="M56 114h48l5 28H51z"/><path fill="#fbd35f" d="M70 121h20v11q-10 6-20 0z"/>
  <path fill="#f2a65a" d="M36 62 34 24l22 14q24-8 48 0l22-14-2 38q2 38-44 38T36 62z"/><path fill="#f9c9b6" stroke="none" d="M40 34l10 7-9 9zM120 34l-10 7 9 9z"/>
  <path d="M80 36v10M69 38l2 8M91 38l-2 8" stroke="#c9702f"/><ellipse cx="80" cy="76" rx="17" ry="12" fill="#fff3dd" stroke="none"/>
  ${mata === 'senang' ? '<path d="M53 65q6-8 12 0M95 65q6-8 12 0"/>' : '<g fill="#4a382c" stroke="none"><circle cx="59" cy="64" r="4.4"/><circle cx="101" cy="64" r="4.4"/></g><g fill="#fff" stroke="none"><circle cx="60.500" cy="62.500" r="1.500"/><circle cx="102.500" cy="62.500" r="1.500"/></g>'}
  <path fill="#d8705c" d="M76 70h8l-4 4z" stroke-width="2"/><path d="M73 78q4 5 7 0 3 5 7 0"/><g fill="#f0826a" stroke="none" opacity=".55"><ellipse cx="50" cy="75" rx="6" ry="4"/><ellipse cx="110" cy="75" rx="6" ry="4"/></g>
  <path d="M40 72l-15-3M40 79l-14 3M120 72l15-3M120 79l14 3" stroke-width="2"/>
  <path fill="#7dbb64" d="M80 36Q70 14 92 6q10 18-12 30z"/><path d="M81 34q2-12 8-20" stroke-width="2"/></svg>`;

const kecil = isi => `<svg class="ik" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#5b4636" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${isi}</svg>`;
const IKON = {
  kasir: kecil('<path d="M9 14 13 5M23 14 19 5"/><path fill="#f3b25f" d="M4 13h24l-3 14H7z"/><path d="M12 18v5M16 18v5M20 18v5"/>'),
  barang: kecil('<path fill="#e2a869" d="M5 12h22v15H5z"/><path fill="#f3cf98" d="M5 12l3-6h16l3 6z"/><path fill="#7dbb64" d="M13 12h6v6l-3-2-3 2z"/>'),
  kasbon: kecil('<path fill="#e8745a" d="M7 4h17q2 0 2 2v20q0 2-2 2H7z"/><path fill="#fff6e4" d="M12 9h10v7H12z"/><path d="M7 4v24M14 12.500h6M4 9h5M4 16h5M4 23h5"/>'),
  uang: kecil('<path fill="#7dbb64" d="M4 10h21q3 0 3 3v12q0 3-3 3H7q-3 0-3-3z"/><path fill="#a5d68a" d="M4 10q0-3 3-4l14-2v6z"/><circle cx="22" cy="19" r="3.500" fill="#fbd35f"/>'),
  laporan: kecil('<path fill="#7dbb64" d="M5 18h5v9H5z"/><path fill="#fbd35f" d="M13.500 12h5v15h-5z"/><path fill="#6db9dc" d="M22 6h5v21h-5z"/><path d="M3 28h26"/>'),
  pengaturan: kecil('<path fill="#fbd35f" d="M14 3h4l1 4 3 1 4-2 3 3-2 4 1 3 4 1v0l-4 3-1 3 2 4-3 2-4-2-3 1-1 3h-4l-1-3-3-1-4 2-3-2 2-4-1-3-4-3 4-1 1-3-2-4 3-3 4 2 3-1z" transform="translate(1.600 1.600) scale(.9)"/><circle cx="16" cy="16.500" r="4" fill="#fff6e4"/>'),
  chat: kecil('<path fill="#8ec9ea" d="M7 5h18q4 0 4 4v9q0 4-4 4H15l-7 6v-6H7q-4 0-4-4V9q0-4 4-4z"/><path d="M10 13.500h.1M16 13.500h.1M22 13.500h.1" stroke-width="3.200"/>'),
  cerah: kecil('<circle cx="16" cy="16" r="6.500" fill="#fbd35f"/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M7 7l2 2M23 23l2 2M25 7l-2 2M9 23l-2 2"/>'),
  bulan: kecil('<path fill="#fbe49a" d="M20 5a11.500 11.500 0 1 0 7 15A10 10 0 0 1 20 5z"/>'),
  awan: kecil('<path fill="#dfe9ee" d="M9 25q-6 0-6-5t6-5q1-7 8-7t8 7q5 0 5 5t-6 5z"/>'),
  cerahAwan: kecil('<circle cx="21" cy="11" r="6" fill="#fbd35f"/><path fill="#fff" d="M9 26q-6 0-6-4.500T9 17q1-6 7-6t7 6q5 0 5 4.500T23 26z"/>'),
  hujan: kecil('<path fill="#c3d6e0" d="M9 20q-6 0-6-4.500T9 11q1-7 8-7t8 7q5 0 5 4.500T24 20z"/><path stroke="#3f8fc0" stroke-width="2.400" d="M10 24l-1.500 4M16.500 24 15 28M23 24l-1.500 4"/>'),
  petir: kecil('<path fill="#aebfca" d="M9 19q-6 0-6-4.500T9 10q1-7 8-7t8 7q5 0 5 4.500T24 19z"/><path fill="#fbd35f" d="M17 16l-5 8h4l-2 6 7-9h-4l3-5z"/>'),
  kamera: kecil('<path fill="#8ec9ea" d="M4 10h6l2-4h8l2 4h6v16H4z"/><circle cx="16" cy="17.500" r="5" fill="#fff6e4"/>'),
};
