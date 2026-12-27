// Pustaka gambar: semua grafis game digambar sebagai SVG bergaya tinta tangan.
const K = '#1b1613';
let sd = 1;
const seed = n => { sd = Math.abs(Math.round(n * 97 + 11)) % 2147483647 || 1; };
const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const jit = a => (rn() - .5) * 2 * a;
const r1 = v => Math.round(v * 10) / 10;

// Poligon dengan garis sedikit goyang
function poly(p, f, w = 3, o = '') {
  seed(p.reduce((a, q) => a + q[0] * 3 + q[1] * 7, 0));
  let d = `M${p[0]}`;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(2.4, L * .02);
    d += `Q${r1((a[0] + b[0]) / 2 + jit(k))} ${r1((a[1] + b[1]) / 2 + jit(k))} ${b}`;
  });
  return `<path d="${d}Z" fill="${f}" stroke="${w ? K : 'none'}" stroke-width="${w}" stroke-linejoin="round" ${o}/>`;
}
const R = (x, y, w, h, f, s = 3, o = '') => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, s, o);
const E = (x, y, a, b, f, s = 3, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s ? K : 'none'}" stroke-width="${s}" ${o}/>`;
const P = (d, f, s = 3, o = '') => `<path d="${d}" fill="${f}" stroke="${s ? K : 'none'}" stroke-width="${s}" stroke-linejoin="round" stroke-linecap="round" ${o}/>`;
const Ln = (d, w = 3, c = K, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const Sh = (x, y, w, h, a = .18) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" opacity="${a}"/>`;
const Tx = (x, y, t, s = 24, c = K, o = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="middle" ${o}>${t}</text>`;
const hatch = (x, y, w, h, n = 6) => { let d = ''; for (let i = 0; i < n; i++) { const a = x + w * i / n; d += `M${r1(a + w / n)} ${y}L${r1(a)} ${y + h}`; } return Ln(d, 1.6, K, 'opacity=".35"'); };
const grain = (x, y, w, h, n = 3) => { seed(x + y * 3 + w); let d = ''; for (let i = 0; i < n; i++) { const b = y + h * (i + .5 + jit(.25)) / n; d += `M${x + 8} ${r1(b)}q${w * .3} ${r1(jit(5))} ${w - 16} ${r1(jit(3))}`; } return Ln(d, 1.4, K, 'opacity=".28"'); };

// Grup yang bisa diketuk
const G = (id, label, inner, hit) => `<g data-h="${id}" tabindex="0" role="button" aria-label="${L(label)}">${inner}${hit ? `<rect x="${hit[0]}" y="${hit[1]}" width="${hit[2]}" height="${hit[3]}" fill="transparent"/>` : ''}</g>`;

const DEFS = `<defs>
<pattern id="p-leaf" width="64" height="80" patternUnits="userSpaceOnUse"><path d="M32 74Q30 40 34 8M32 50Q14 46 12 28Q28 30 32 48M33 34Q50 30 52 12Q36 14 33 32" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="3"/></pattern>
<pattern id="p-stripe" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="20" height="44" fill="#000" fill-opacity=".07"/><path d="M32 0V44" stroke="#fff" stroke-opacity=".12" stroke-width="2"/></pattern>
<pattern id="p-tile" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M0 0H54M0 0V54" stroke="#000" stroke-opacity=".2" stroke-width="3"/><path d="M4 5H48" stroke="#fff" stroke-opacity=".25" stroke-width="2"/></pattern>
<pattern id="p-damask" width="60" height="72" patternUnits="userSpaceOnUse"><path d="M30 6Q48 22 30 38Q12 22 30 6M30 38V56M30 50Q14 48 10 60M30 50Q46 48 50 60M0 42Q12 54 0 70M60 42Q48 54 60 70" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="3"/></pattern>
<pattern id="p-brick" width="80" height="52" patternUnits="userSpaceOnUse"><path d="M0 1H80M0 27H80M20 1V27M60 27V52" stroke="#000" stroke-opacity=".28" stroke-width="3"/><path d="M26 7H52M4 33H40" stroke="#fff" stroke-opacity=".08" stroke-width="3"/></pattern>
<pattern id="p-plank" width="120" height="60" patternUnits="userSpaceOnUse"><path d="M0 1H120M0 31H120M30 1V31M90 31V60" stroke="#000" stroke-opacity=".28" stroke-width="3"/><path d="M40 16h50M10 46h60" stroke="#000" stroke-opacity=".12" stroke-width="2"/></pattern>
<pattern id="p-metal" width="110" height="130" patternUnits="userSpaceOnUse"><path d="M0 1H110M1 0V130" stroke="#000" stroke-opacity=".3" stroke-width="3"/><path d="M12 12h.1M98 12h.1M12 118h.1M98 118h.1" stroke="#000" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/></pattern>
<pattern id="p-rock" width="150" height="120" patternUnits="userSpaceOnUse"><path d="M10 20L50 8L84 30L70 62L24 58ZM84 30L134 16M70 62L96 98L140 84M24 58L12 104L58 112" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="3" stroke-linejoin="round"/></pattern>
<pattern id="p-check" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0 0H40V40H0ZM40 40H80V80H40Z" fill="#000" fill-opacity=".07"/></pattern>
<pattern id="p-stars" width="120" height="120" patternUnits="userSpaceOnUse"><path d="M24 20l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM88 76l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM70 20h.1M30 90h.1" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/></pattern>
<radialGradient id="g-vig" cx=".5" cy=".46" r=".68"><stop offset=".45" stop-color="#0a0806" stop-opacity="0"/><stop offset="1" stop-color="#0a0806" stop-opacity=".78"/></radialGradient>
<radialGradient id="g-dark" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="#05070a" stop-opacity=".45"/><stop offset="1" stop-color="#05070a" stop-opacity=".93"/></radialGradient>
<radialGradient id="g-glow"><stop offset="0" stop-color="#fff1b0" stop-opacity=".75"/><stop offset="1" stop-color="#fff1b0" stop-opacity="0"/></radialGradient>
<radialGradient id="g-uv"><stop offset="0" stop-color="#b57bff" stop-opacity=".65"/><stop offset="1" stop-color="#5b2bd0" stop-opacity="0"/></radialGradient>
<linearGradient id="g-night" x2="0" y2="1"><stop offset="0" stop-color="#182a48"/><stop offset="1" stop-color="#5a7488"/></linearGradient>
<linearGradient id="g-water" x2="0" y2="1"><stop offset="0" stop-color="#5a8a86"/><stop offset="1" stop-color="#23494c"/></linearGradient></defs>`;

// Ruangan dasar: dinding belakang, dinding samping, lantai
function room(c, inner, dark) {
  let boards = '';
  for (let i = -5; i <= 13; i++) boards += `M${320 + (i * 80 - 320) * .85} 542L${320 + (i * 80 - 320) * 2.15} 905`;
  return DEFS + `<rect y="-205" width="640" height="1110" fill="${c.side}"/><rect y="-205" width="640" height="1110" fill="url(#p-${c.sp || c.pat})"/>` +
    Sh(0, -205, 46, 1110, .16) + Sh(594, -205, 46, 1110, .1) +
    R(46, -210, 548, 750, c.wall) + `<rect x="46" y="-205" width="548" height="745" fill="url(#p-${c.pat})" pointer-events="none"/>` +
    poly([[-6, 592], [46, 540], [594, 540], [646, 592], [646, 910], [-6, 910]], c.floor) + (c.boards === 0 ? '' : Ln(boards, 1.6, K, 'opacity=".35"')) +
    (c.base ? R(46, 520, 548, 20, c.base, 2.5) + poly([[-6, 570], [46, 520], [46, 540], [-6, 592]], c.base, 2.5) + poly([[646, 570], [594, 520], [594, 540], [646, 592]], c.base, 2.5) : '') +
    (c.lamp === 0 ? (dark ? '' : E(320, 120, 330, 260, 'url(#g-glow)', 0, 'opacity=".32" pointer-events="none"')) : Ln('M320 -210V-92', 5) + P('M320 -100L372 -44H268Z', dark ? '#4a4a40' : '#a63a2b') + E(320, -42, 20, 9, dark ? '#4a4a40' : '#fff1b0', 2.5) + (dark ? '' : E(320, -10, 190, 120, 'url(#g-glow)', 0, 'opacity=".5" pointer-events="none"'))) +
    inner + `<rect y="-205" width="640" height="1110" fill="url(#g-${dark ? 'dark' : 'vig'})" pointer-events="none"/>`;
}
// Latar tampilan dekat (zoom)
const close = (bg, inner, pat) => DEFS + `<rect y="-205" width="640" height="1110" fill="${bg}"/>` + (pat ? `<rect y="-205" width="640" height="1110" fill="url(#p-${pat})"/>` : '') + inner + '<rect y="-205" width="640" height="1110" fill="url(#g-vig)" pointer-events="none"/>';

const shadow = (x, y, w, h = 14) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#000" opacity=".3"/>`;
const frame = (x, y, w, h, f, inner = '', wood = '#c79a3c') => Ln(`M${x + 20} ${y}L${x + w / 2} ${y - 34}L${x + w - 20} ${y}`, 2) + `<g>${Sh(x + 8, y + 8, w, h, .2)}</g>` + R(x, y, w, h, wood) + R(x + 12, y + 12, w - 24, h - 24, f, 2.5) + inner;
function clockArt(x, y, r, h, m, rim = '#d9bf5a') {
  const a = (h % 12 + m / 60) * Math.PI / 6, b = m * Math.PI / 30; let t = '';
  for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6, k = i % 3 ? .87 : .8; t += `M${r1(x + Math.sin(q) * r * .8 * k / .87)} ${r1(y - Math.cos(q) * r * .8 * k / .87)}L${r1(x + Math.sin(q) * r * .8)} ${r1(y - Math.cos(q) * r * .8)}`; }
  const s = r * .22;
  return E(x + 5, y + 7, r, r, '#000', 0, 'opacity=".22"') + E(x, y, r, r, rim) + E(x, y, r * .87, r * .87, '#f1e8d4', 2.5) + Ln(t, r * .035) +
    [[12, 0, -1], [3, 1, 0], [6, 0, 1], [9, -1, 0]].map(q => Tx(r1(x + q[1] * r * .55), r1(y + q[2] * r * .55 + s * .35), q[0], s)).join('') +
    Ln(`M${x} ${y}L${r1(x + Math.sin(a) * r * .42)} ${r1(y - Math.cos(a) * r * .42)}`, r * .075) + Ln(`M${x} ${y}L${r1(x + Math.sin(b) * r * .66)} ${r1(y - Math.cos(b) * r * .66)}`, r * .045) + E(x, y, r * .06, r * .06, '#a63a2b', 2);
}
function door(x, y, w, h, f, o = {}) {
  const k = o.knob || '#d9b13c';
  return Sh(x + 8, y - 8, w + 14, h + 8, .2) + R(x - 16, y - 16, w + 32, h + 16, o.frame || '#5d3a22') + R(x, y, w, h, f) +
    (o.steel ? R(x + 14, y + 20, w - 28, h * .3, 'rgba(255,255,255,.12)', 2.5) + R(x + 14, y + h * .55, w - 28, h * .36, 'rgba(0,0,0,.1)', 2.5) :
      R(x + 20, y + 24, w / 2 - 28, h * .38, 'rgba(0,0,0,.14)', 2.5) + R(x + w / 2 + 8, y + 24, w / 2 - 28, h * .38, 'rgba(0,0,0,.14)', 2.5) + R(x + 20, y + h * .56, w / 2 - 28, h * .36, 'rgba(0,0,0,.14)', 2.5) + R(x + w / 2 + 8, y + h * .56, w / 2 - 28, h * .36, 'rgba(0,0,0,.14)', 2.5) + grain(x, y, w, h, 7)) +
    E(x + w - 20, y + h * .5, 10, 10, k) + (o.hole === 0 ? '' : E(x + w - 20, y + h * .5 + 26, 4.5, 6, K, 0));
}
const flower = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + [0, 72, 144, 216, 288].map(a => `<ellipse cy="-13" rx="9" ry="12" fill="${c}" stroke="${K}" stroke-width="2.5" transform="rotate(${a})"/>`).join('') + E(0, 0, 7, 7, '#3a2a1c', 2) + '</g>';
const plant = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 2, 46)}` + ['M0-60Q-60-90-66-150Q-10-130 0-60', 'M0-60Q60-90 70-140Q12-132 0-60', 'M0-60Q-26-130 4-190Q30-130 0-60', 'M0-60Q-60-60-84-90Q-30-108 0-60', 'M0-60Q60-56 86-84Q34-104 0-60'].map((d, i) => P(d, ['#4f6b45', '#5d7a4e', '#6b8a58'][i % 3])).join('') + poly([[-40, -64], [40, -64], [28, 0], [-28, 0]], '#a4583a') + R(-44, -72, 88, 16, '#b8674a') + '</g>';
const windowArt = (x, y, w, h, wood = '#6b4a30') => R(x - 12, y - 12, w + 24, h + 24, wood) + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#g-night)" stroke="${K}" stroke-width="3"/>` + E(x + w * .7, y + h * .25, 20, 20, '#f4e9bd', 0) + E(x + w * .7 - 8, y + h * .25 - 4, 17, 17, '#24385a', 0) + P(`M${x} ${y + h}V${y + h * .7}q${w * .14}-34 ${w * .26}-4q${w * .12}-44 ${w * .28} 6q${w * .16}-30 ${w * .46} 4V${y + h}Z`, '#13201f', 0) + R(x + w / 2 - 5, y, 10, h, wood, 2.5) + R(x, y + h / 2 - 5, w, 10, wood, 2.5) + R(x - 22, y + h + 10, w + 44, 14, wood);
const book = (x, y, w, h, c, t = '') => R(x, y, w, h, c, 2.5) + R(x, y + h * .14, w, 5, 'rgba(255,255,255,.35)', 0) + R(x, y + h * .8, w, 5, 'rgba(255,255,255,.35)', 0) + (t ? Tx(x + w / 2, y + h * .55, t, w * .5, '#fff8e4') : '');
function books(x, y, w, h, s) { seed(s); const c = ['#7c3b32', '#3f5f5c', '#9a7a3a', '#4b4a63', '#6d5a44', '#8a4f3a']; let o = '', a = x; const z = []; while (a < x + w - 16) { z.push([a, 13 + rn() * 15, h * (.68 + rn() * .3), c[rn() * 6 | 0]]); a += z[z.length - 1][1]; } z.forEach(q => { if (q[0] + q[1] < x + w) o += R(r1(q[0]), r1(y + h - q[2]), r1(q[1]), r1(q[2]), q[3], 2.2); }); return o; }

// ===== Item =====
const st = 'stroke-width="4"';
const keyI = (c, big) => E(30, 32, 20, 20, c, 4) + E(30, 32, big ? 9 : 8, 9, '#0000002e', 3) + P('M43 47L50 40L88 78L80 86L74 80L68 86L60 78L66 72Z', c, 4);
const torchI = (c, lens, beam) => (beam ? P('M66 8L100-10L118 24L92 34Z', beam, 0, 'opacity=".55"') : '') + P('M12 78L52 38L64 50L24 90Q8 94 12 78Z', c, 4) + P('M50 36L68 14L90 36L66 52Z', '#c9ccc4', 4) + P('M68 14L90 36Q92 18 68 14Z', lens, 4) + R(32, 54, 12, 8, '#a63a2b', 3);
const tubeI = c => P('M36 10H64V74Q64 92 50 92Q36 92 36 74Z', '#e6efe9', 4) + P('M38 44H62V74Q62 90 50 90Q38 90 38 74Z', c, 0) + Ln('M44 20V64', 3, '#fff') + R(32, 6, 36, 10, '#8a5632', 4);
const paperI = (inner, c = '#efe2bf') => P('M18 12Q50 6 82 12L86 88Q48 94 14 88Z', c, 4) + inner;
const lines = Ln('M28 30H70M28 44H74M28 58H66M28 72H72', 3, K, 'opacity=".6"');
const candleI = lit => P('M38 40Q50 34 62 40V86H38Z', '#efe6d0', 4) + P('M62 44Q70 52 64 62L62 60Z', '#efe6d0', 3) + E(50, 88, 28, 8, '#b98b3c', 4) + Ln('M50 38V28', 3) + (lit ? E(50, 18, 32, 32, 'url(#g-glow)', 0) + P('M50 30Q36 20 50 2Q64 20 50 30Z', '#f0a83c', 3) : '');
const ITEMS = {
  skey: ['Kunci kecil|Small key', 'Kunci kuningan mungil. Cocok untuk lemari atau laci.|A tiny brass key. Fits a wardrobe or a drawer.', keyI('#d9b13c')],
  battery: ['Baterai|Battery', 'Masih ada dayanya.|It still holds a charge.', `<g transform="rotate(-35 50 50)">${R(14, 34, 62, 32, '#2f4a3c', 4) + R(56, 34, 20, 32, '#d9a63c', 4) + R(76, 43, 9, 14, '#c9ccc4', 4) + Ln('M34 43L28 52H38L32 60', 4, '#f0d060')}</g>`],
  flash: ['Senter mati|Dead flashlight', 'Tempat baterainya kosong.|The battery slot is empty.', torchI('#4b4a63', '#73807c')],
  flashon: ['Senter|Flashlight', 'Menyala terang. Bisa menerangi tempat gelap.|Bright. Good for dark places.', torchI('#4b4a63', '#fff1a8', '#fff1a8')],
  photo: ['Foto robek|Torn photo', 'Potongan foto lama. Mungkin bisa disusun lagi.|Pieces of an old photo. Maybe it can be put back together.', P('M10 20L46 12L40 46L14 50Z', '#e8dcc0', 4) + P('M54 14L90 22L84 52L50 44Z', '#d8c8a4', 4) + P('M14 58L44 54L50 86L18 90Z', '#d8c8a4', 4) + P('M56 54L86 60L80 90L58 84Z', '#e8dcc0', 4) + E(30, 32, 7, 7, '#7c3b32', 3) + E(70, 74, 7, 7, '#3f5f5c', 3)],
  dkey1: ['Kunci pintu|Door key', 'Kunci besar yang berat.|A big, heavy key.', keyI('#b9bdb4', 1)],
  screw: ['Obeng|Screwdriver', 'Untuk membuka sekrup.|For loosening screws.', P('M12 74L40 46L54 60L26 88Q8 92 12 74Z', '#a63a2b', 4) + P('M46 50L80 14L88 14L86 22L52 56Z', '#c9ccc4', 4) + Ln('M20 76L42 54', 3, '#fff', 'opacity=".5"')],
  scis: ['Gunting|Scissors', 'Masih tajam.|Still sharp.', P('M44 54L78 6L84 12L54 60Z', '#c9ccc4', 4) + P('M56 54L22 6L16 12L46 60Z', '#dfe2da', 4) + E(32, 74, 15, 15, 'none', 7) + E(68, 74, 15, 15, 'none', 7) + E(50, 54, 4, 4, '#d9a63c', 3)],
  cable: ['Kabel daya|Power cable', 'Kabel untuk komputer tua.|A cable for an old computer.', Ln('M20 80Q10 40 40 44Q70 50 58 72Q44 92 36 66Q32 30 72 28', 11) + Ln('M20 80Q10 40 40 44Q70 50 58 72Q44 92 36 66Q32 30 72 28', 5, '#5b5f66') + R(68, 16, 18, 24, '#3a3d44', 4) + Ln('M88 22H97M88 34H97', 5)],
  card: ['Kartu akses|Access card', 'Kartu masuk karyawan.|A staff pass.', `<g transform="rotate(-10 50 50)">${R(10, 26, 80, 50, '#6f9aa0', 4) + R(18, 36, 22, 26, '#efe2bf', 3) + Ln('M50 40H80M50 50H76', 4) + R(10, 64, 80, 7, K, 0)}</g>`],
  bulb: ['Bohlam UV|UV bulb', 'Bohlam ungu kecil. Butuh rumah lampu.|A small violet bulb. It needs a housing.', P('M30 58Q18 8 50 8Q82 8 70 58Z', '#9a7ad0', 4) + Ln('M42 50V30L50 40L58 30V50', 3) + R(26, 56, 48, 14, '#c98a3c', 4) + Ln('M40 72V94M60 72V94', 6)],
  torch3: ['Senter tanpa bohlam|Flashlight, no bulb', 'Baterainya penuh tapi bohlamnya hilang.|Full battery, missing bulb.', torchI('#a4583a', '#2a2622')],
  uv: ['Senter UV|UV flashlight', 'Cahaya ungu yang menampakkan tinta rahasia.|Violet light that reveals hidden ink.', torchI('#a4583a', '#c9a0ff', '#b57bff')],
  rtube: ['Reagen merah|Red reagent', 'Tidak berbahaya kalau sendirian.|Harmless on its own.', tubeI('#b8402f')],
  btube: ['Reagen biru|Blue reagent', 'Label: "Jangan dicampur dengan merah."|Label: "Do not mix with red."', tubeI('#3c6ea8')],
  acid: ['Asam ungu|Violet acid', 'Mendesis. Bisa memakan logam.|It hisses. It eats metal.', tubeI('#7b4a9c') + E(50, 40, 4, 4, '#d9c0f0', 2) + E(56, 28, 3, 3, '#d9c0f0', 2)],
  handle: ['Gagang tuas|Lever handle', 'Gagang yang hilang dari sebuah panel.|The missing handle of some panel.', P('M44 40H56V92H44Z', '#8f958e', 4) + E(50, 26, 20, 20, '#a63a2b', 4) + Ln('M40 20Q44 13 52 13', 4, '#e8a090')],
  candle: ['Lilin|Candle', 'Belum menyala.|Not lit.', candleI()],
  match: ['Korek api|Matches', 'Tinggal beberapa batang.|Only a few left.', R(16, 40, 62, 40, '#a63a2b', 4) + R(24, 48, 46, 24, '#efe2bf', 3) + Ln('M30 40L22 12M46 40L46 8M62 40L72 12', 5, '#d8b888') + E(22, 12, 5, 6, '#7c241a', 2) + E(46, 8, 5, 6, '#7c241a', 2) + E(72, 12, 5, 6, '#7c241a', 2)],
  lit: ['Lilin menyala|Lit candle', 'Hangat dan terang.|Warm and bright.', candleI(1)],
  letter: ['Surat keluarga|Family letter', '"Anak-anakku: Damar lahir tepat setelah Citra. Arum lebih muda dari Damar. Bima bukan si bungsu. Dan Citra bukan anak sulung."|"My children: Damar was born right after Citra. Arum is younger than Damar. Bima is not the youngest. And Citra is not the eldest."', paperI(lines)],
  pkey: ['Tuts piano|Piano key', 'Tuts gading yang lepas.|A loose ivory key.', `<g transform="rotate(25 50 50)">${R(36, 8, 28, 84, '#f4ecd8', 4) + Sh(38, 70, 24, 20, .12)}</g>`],
  dkey4: ['Kunci tua|Old key', 'Berkarat, tapi masih kuat.|Rusty, but strong.', keyI('#8a5a3c', 1)],
  rope: ['Tali|Rope', 'Panjang dan kuat.|Long and sturdy.', [0, 1, 2, 3].map(i => E(50, 34 + i * 11, 34, 14, 'none', 12) + `<ellipse cx="50" cy="${34 + i * 11}" rx="34" ry="14" fill="none" stroke="#c9a468" stroke-width="6"/>`).join('')],
  hook: ['Kait besi|Iron hook', 'Butuh sesuatu untuk mengulurnya.|Needs something to lower it with.', Ln('M50 22V56Q50 82 32 80Q18 78 20 62', 14) + Ln('M50 22V56Q50 82 32 80Q18 78 20 62', 7, '#9aa09a') + E(50, 16, 10, 10, '#0000', 6)],
  grap: ['Tali berkait|Hook on a rope', 'Bisa menjangkau tempat dalam.|Reaches deep places.', Ln('M84 6Q60 20 70 34Q78 46 54 48', 11) + Ln('M84 6Q60 20 70 34Q78 46 54 48', 5, '#c9a468') + Ln('M52 48V66Q52 88 34 86Q22 84 24 70', 13) + Ln('M52 48V66Q52 88 34 86Q22 84 24 70', 6, '#9aa09a')],
  crow: ['Linggis|Crowbar', 'Untuk mencongkel.|For prying things open.', Ln('M18 88L70 30Q84 14 70 10Q60 8 56 18', 14) + Ln('M18 88L70 30Q84 14 70 10Q60 8 56 18', 7, '#a63a2b')],
  fuse: ['Sekring|Fuse', 'Sekring keramik 30A.|A 30A ceramic fuse.', `<g transform="rotate(-30 50 50)">${R(26, 34, 48, 32, '#efe6d3', 4) + R(12, 38, 16, 24, '#c98a3c', 4) + R(72, 38, 16, 24, '#c98a3c', 4) + Tx(50, 57, '30A', 18)}</g>`],
  rkey: ['Kunci berkarat|Rusty key', 'Tersembunyi di bawah air selama bertahun-tahun.|Hidden under water for years.', keyI('#9c5a34')],
  note5: ['Catatan sandi|Cipher note', '', paperI(lines + Tx(50, 60, '?', 40, '#a63a2b'))]
};
// Benda rahasia, satu per level
const RELICS = [
  ['Kelinci porselen|Porcelain rabbit', 'Tersembunyi di bawah karpet kamar.|Hidden beneath the bedroom rug.', P('M38 44Q26 6 36 6Q46 8 46 40M54 40Q54 8 64 6Q74 6 62 44', '#f4ecdf', 4) + E(50, 70, 25, 22, '#f4ecdf', 4) + E(50, 48, 18, 16, '#f4ecdf', 4) + E(44, 46, 2.5, 3, K, 0) + E(56, 46, 2.5, 3, K, 0) + P('M47 53H53L50 57Z', '#d08070', 2) + Ln('M40 74Q50 82 60 74', 3, '#5c8aa0')],
  ['Pena emas|Golden pen', 'Terkubur di pot tanaman kantor.|Buried in the office plant pot.', P('M10 90L22 62L74 10L90 26L38 78Z', '#d9b13c', 4) + P('M10 90L22 62L38 78Z', '#f1e8d4', 4) + Ln('M10 90L27 73M58 26L74 42', 3)],
  ['Kumbang ambar|Amber beetle', 'Terawetkan di toples laboratorium.|Preserved in a laboratory jar.', P('M50 6Q90 20 86 58Q80 94 50 94Q18 92 14 56Q14 18 50 6Z', '#d98a2c', 4) + E(50, 56, 17, 22, '#3a2418', 3) + E(50, 32, 9, 8, '#3a2418', 3) + Ln('M50 36V78M34 46L22 40M33 58H20M35 70L24 78M66 46L78 40M67 58H80M65 70L76 78', 3)],
  ['Topi hitam|Black top hat', 'Tertutup sarang laba-laba.|Covered in cobwebs.', E(50, 76, 42, 12, '#2a2530', 4) + P('M26 74L22 18Q50 8 78 18L74 74Q50 82 26 74Z', '#2a2530', 4) + P('M25 58Q50 68 75 58L74 72Q50 80 26 72Z', '#a63a2b', 3) + E(50, 18, 28, 7, '#453d4e', 3)],
  ['Medali kapal|Ship medal', 'Tersimpan di antara toples selai tua.|Kept among the old jam jars.', P('M34 6H66L58 44H42Z', '#3f5f8a', 4) + E(50, 66, 28, 28, '#c98a3c', 4) + P('M32 70H68L60 80H40ZM49 68V48L64 66Z', '#efe2bf', 3)]
];
const icon = (id, x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s / 100}) translate(-50 -50)">${typeof id === 'number' ? RELICS[id][2] : ITEMS[id][2]}</g>`;
const svgI = (id, cls = '') => `<svg viewBox="-4 -4 108 108" class="${cls}" aria-hidden="true">${typeof id === 'number' ? RELICS[id][2] : ITEMS[id][2]}</svg>`;

// Simbol untuk kunci simbol
const SYM = ['M50 14L88 82H12Z', 'M50 14A36 36 0 1 0 50.1 14Z', 'M62 14A38 38 0 1 0 80 76A32 32 0 1 1 62 14Z', 'M38 12H62V38H88V62H62V88H38V62H12V38H38Z', 'M50 8L62 38H92L68 58L78 90L50 70L22 90L32 58L8 38H38Z', 'M10 50Q50 6 90 50Q50 94 10 50ZM50 36A14 14 0 1 0 50.1 36Z'];
const symS = (i, c = '#efe2bf') => `<svg viewBox="0 0 100 100"><path d="${SYM[i]}" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round"/></svg>`;

// UI ikon
const UI = {
  back: 'M62 18L28 50L62 82', left: 'M64 14L24 50L64 86Z', right: 'M36 14L76 50L36 86Z', x: 'M24 24L76 76M76 24L24 76',
  gear: 'M50 34A16 16 0 1 0 50.1 34ZM50 10V22M50 78V90M10 50H22M78 50H90M22 22L30 30M70 70L78 78M78 22L70 30M30 70L22 78',
  hint: 'M34 62Q20 48 26 30Q34 12 50 12Q66 12 74 30Q80 48 66 62V72H34ZM38 84H62', home: 'M12 50L50 16L88 50M24 42V86H76V42M42 86V62H58V86', level: 'M26 88V14H74V88M16 88H84M62 50V54',
  bag: 'M18 38H82L88 86H12ZM34 38Q34 14 50 14Q66 14 66 38', stat: 'M18 86V54H34V86M42 86V18H58V86M66 86V38H82V86M10 86H90', lock: 'M24 46H76V88H24ZM34 46V32Q34 12 50 12Q66 12 66 32V46M50 62V72', cal: 'M16 24H84V86H16ZM16 42H84M34 12V30M66 12V30',
  star: SYM[4], play: 'M30 16L80 50L30 84Z', check: 'M18 54L42 78L84 24', cup: 'M28 14H72V42Q72 62 50 62Q28 62 28 42ZM28 22H12Q12 46 30 46M72 22H88Q88 46 70 46M50 62V80M32 86H68', book: 'M50 24Q32 12 12 18V78Q32 72 50 84Q68 72 88 78V18Q68 12 50 24ZM50 24V84', replay: 'M80 50A30 30 0 1 1 68 26M70 10V28H52'
};
const ui = (n, f = 'none') => `<svg class="ui" viewBox="0 0 100 100" aria-hidden="true"><path d="${UI[n]}" fill="${f}" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const coin = '<svg class="coin" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="#dcb13f" stroke="#1b1613" stroke-width="8"/><path d="M50 32A10 10 0 0 1 55 51L60 72H40L45 51A10 10 0 0 1 50 32Z" fill="#1b1613"/></svg>';

const heroArt = () => {
  const c = { wall: '#7f9a88', side: '#e6dcc4', floor: '#6d5136', base: '#d4c9a8', pat: 'leaf', sp: 'damask' };
  return `<svg viewBox="0 60 640 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${room(c,
    E(320, 330, 330, 330, 'url(#g-glow)', 0, 'opacity=".55"') +
    R(214, 130, 212, 412, '#54341f') + `<rect x="230" y="146" width="180" height="394" fill="#0e0b0c"/>` +
    P('M322 146H410V540H270Z', '#f0cf6a', 0) + P('M346 540L350 430Q334 436 336 400L340 346Q342 322 364 318V310Q352 302 353 284H342V277H354L357 246H391L394 277H406V284H395Q396 302 384 310V318Q402 322 404 346L408 400Q410 436 396 430L400 540H378L374 452L369 540Z', K, 0) + P('M230 540L322 540L560 700H200Z', '#f0cf6a', 0, 'opacity=".4"') + P('M352 540H396L520 700H440Z', K, 0, 'opacity=".55"') +
    poly([[230, 146], [318, 170], [318, 556], [230, 540]], '#a63a2b') + poly([[244, 176], [304, 192], [304, 330], [244, 324]], 'rgba(0,0,0,.18)', 2.5) + poly([[244, 366], [304, 370], [304, 524], [244, 514]], 'rgba(0,0,0,.18)', 2.5) + E(302, 350, 8, 9, '#dcb13f') +
    clockArt(124, 210, 52, 7, 20) + frame(456, 170, 112, 140, '#2f4a46', E(512, 236, 34, 20, '#f1e8d4', 2.5) + E(512, 236, 14, 15, '#a63a2b', 2.5) + E(512, 236, 6, 8, K, 0) + Ln('M480 214Q512 194 544 214', 3)) +
    R(80, 420, 96, 14, '#8a5632') + R(88, 434, 80, 110, '#8a5632') + R(96, 444, 64, 38, '#a06a40', 2.5) + E(128, 463, 5, 5, '#dcb13f', 2) + R(96, 490, 64, 38, '#a06a40', 2.5) + E(128, 509, 5, 5, '#dcb13f', 2) + `<g transform="translate(93 355) scale(.7)">${candleI(1)}</g>` +
    shadow(512, 566, 48) + P('M482 566Q470 500 496 478Q486 456 490 436L504 448H520L534 436Q538 458 528 478Q554 502 542 566Z', K, 3) + E(505, 462, 4, 5, '#e8d060', 0) + E(519, 462, 4, 5, '#e8d060', 0) + Ln('M542 560Q580 556 570 520', 9)
  )}</svg>`;
};
