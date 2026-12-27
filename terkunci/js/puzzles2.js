// Jenis puzzle tambahan untuk level 6-50, dan pembuat isinya (GEN) berdasarkan angka benih.
const rng = s => { let a = (s * 7919 + 13) % 2147483647 || 1; for (let i = 0; i < 5; i++) a = a * 16807 % 2147483647; return () => (a = a * 16807 % 2147483647) / 2147483647; };
const shuf = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const k = r() * (i + 1) | 0; [a[i], a[k]] = [a[k], a[i]]; } return a; };
const cell = (b, fn) => b.onclick = e => { const k = e.target.closest('[data-i]'); if (k) fn(+k.dataset.i); };

Object.assign(PZ, {
  // Lampu 3x3: tiap lampu ikut mengubah tetangganya
  lights(b, c, ok) {
    const v = Array(9).fill(1), fl = i => { const x = i % 3, y = i / 3 | 0; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const a = x + d[0], e = y + d[1]; if (a >= 0 && e >= 0 && a < 3 && e < 3) v[e * 3 + a] ^= 1; }); }; c.press.forEach(fl);
    const draw = () => b.innerHTML = `<div class="lit3">${v.map((x, i) => `<button data-i="${i}" class="${x ? 'on' : ''}" aria-pressed="${!!x}" aria-label="${L('Lampu|Light')} ${i + 1}"></button>`).join('')}</div>`; draw();
    cell(b, i => { fl(i); sfx('lever'); draw(); if (v.every(x => x)) ok(); });
  },
  // Mencocokkan pasangan kartu
  memory(b, c, ok) {
    const up = new Set(), got = new Set(); let lock = false;
    const draw = () => b.innerHTML = `<div class="mem">${c.cards.map((x, i) => `<button data-i="${i}" class="${got.has(i) ? 'got' : ''}" aria-label="${up.has(i) || got.has(i) ? L(ITEMS[x][0]) : L('Kartu|Card') + ' ' + (i + 1)}">${up.has(i) || got.has(i) ? svgI(x) : ''}</button>`).join('')}</div>`; draw();
    cell(b, i => {
      if (lock || up.has(i) || got.has(i)) return; up.add(i); sfx('tick'); draw(); if (up.size < 2) return;
      const [p, q] = [...up]; if (c.cards[p] === c.cards[q]) { got.add(p); got.add(q); up.clear(); draw(); if (got.size === c.cards.length) ok(); } else { lock = true; later(() => { up.clear(); lock = false; draw(); }, 750); }
    });
  },
  // Labirin
  maze(b, c, ok) {
    const N = c.n, r = rng(c.seed), w = Array(N * N).fill(0), D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]], seen = new Set([0]), st = [0]; let p = 0;
    while (st.length) { const q = st[st.length - 1], o = shuf(D, r).find(d => { const x = q % N + d[0], y = (q / N | 0) + d[1]; return x >= 0 && y >= 0 && x < N && y < N && !seen.has(y * N + x); }); if (!o) { st.pop(); continue; } const t = q + o[0] + o[1] * N; w[q] |= o[2]; w[t] |= o[3]; seen.add(t); st.push(t); }
    let d = ''; w.forEach((k, i) => { const x = i % N * 40, y = (i / N | 0) * 40; if (!(k & 1)) d += `M${x} ${y}h40`; if (!(k & 8)) d += `M${x} ${y}v40`; if (!(k & 2)) d += `M${x + 40} ${y}v40`; if (!(k & 4)) d += `M${x} ${y + 40}h40`; });
    const draw = () => { b.querySelector('.me').setAttribute('transform', `translate(${p % N * 40 + 20} ${(p / N | 0) * 40 + 20})`); };
    b.innerHTML = `<svg class="maze" viewBox="-4 -4 ${N * 40 + 8} ${N * 40 + 8}"><rect width="${N * 40}" height="${N * 40}" fill="#fff9e8"/>${`<rect x="${N * 40 - 34}" y="${N * 40 - 34}" width="28" height="28" fill="#4f8a4c"/>`}${Ln(d, 5)}<g class="me">${E(0, 0, 12, 12, '#a63a2b')}</g></svg><div class="dpad">${['up', 'left', 'right', 'down'].map((k, i) => `<button data-i="${[0, 3, 1, 2][i]}" class="${k}" aria-label="${L(['Atas|Up', 'Kiri|Left', 'Kanan|Right', 'Bawah|Down'][i])}"><svg viewBox="0 0 100 100"><path d="M50 24L82 72H18Z" fill="currentColor" transform="rotate(${[0, 270, 90, 180][i]} 50 50)"/></svg></button>`).join('')}</div>`; draw();
    // berjalan terus sampai persimpangan supaya tidak perlu banyak ketukan
    const go = i => { let q = D[i], n = 0; while (w[p] & q[2]) { p += q[0] + q[1] * N; n++; if (p === N * N - 1) break; const e = D.filter(z => w[p] & z[2]).length; if (e !== 2 || !(w[p] & q[2])) break; } if (n) sfx('tick'); draw(); if (p === N * N - 1) ok(); };
    cell(b, go); b.keyh = e => { const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (i >= 0) go(i); };
  },
  // Timbangan: pilih anak timbangan sampai beratnya pas
  weigh(b, c, ok, bad) {
    const on = new Set();
    const draw = () => { const s = [...on].reduce((a, i) => a + c.w[i], 0), t = Math.max(-14, Math.min(14, (s - c.t) * 1.6)); b.innerHTML = `<svg class="big" viewBox="0 0 300 170">${R(144, 40, 12, 110, '#8a5632') + R(100, 148, 100, 14, '#8a5632')}<g transform="rotate(${-t} 150 42)">${R(40, 36, 220, 12, '#dcb13f')}${Ln('M60 48L36 100M60 48L84 100M240 48L216 100M240 48L264 100', 3)}${P('M28 100H92Q86 122 60 122Q34 122 28 100Z', '#c9ccc4') + P('M208 100H272Q266 122 240 122Q214 122 208 100Z', '#c9ccc4')}${Tx(60, 95, s, 30)}${Tx(240, 95, c.t, 30, '#a63a2b')}</g></svg><div class="wts">${c.w.map((x, i) => `<button data-i="${i}" class="${on.has(i) ? 'on' : ''}" aria-pressed="${on.has(i)}">${x}</button>`).join('')}</div>`; return s; }; draw();
    cell(b, i => { on.has(i) ? on.delete(i) : on.add(i); sfx('tick'); if (draw() === c.t) ok(); });
  },
  // Menara cakram
  hanoi(b, c, ok) {
    const g = [[...Array(c.n).keys()].map(i => c.n - i), [], []]; let s = -1;
    const draw = () => b.innerHTML = `<div class="han">${g.map((p, i) => `<button data-i="${i}" class="${i === s ? 'sel' : ''}" aria-label="${L('Tiang|Peg')} ${i + 1}: ${p.join(' ')}"><svg viewBox="0 0 100 130">${R(46, 14, 8, 106, '#8a5632') + R(4, 118, 92, 10, '#8a5632') + p.map((d, k) => R(50 - d * 11, 98 - k * 21 - (i === s && k === p.length - 1 ? 12 : 0), d * 22, 20, COLORS[d - 1])).join('')}${i === 2 ? E(50, 8, 5, 5, '#4f8a4c', 2) : ''}</svg></button>`).join('')}</div>`; draw();
    cell(b, i => { if (s < 0) { if (g[i].length) s = i; } else { const d = g[s][g[s].length - 1], t = g[i][g[i].length - 1]; if (i !== s && (!t || t > d)) g[i].push(g[s].pop()); s = -1; } sfx('tick'); draw(); if (g[2].length === c.n) ok(); });
  },
  // Sudoku 4x4
  sudoku(b, c, ok) {
    const v = [...c.g];
    const good = () => { const s = f => [0, 1, 2, 3].every(i => new Set([0, 1, 2, 3].map(j => f(i, j))).size === 4); return v.every(x => x) && s((i, j) => v[i * 4 + j]) && s((i, j) => v[j * 4 + i]) && s((i, j) => v[(i >> 1) * 8 + (i & 1) * 2 + (j >> 1) * 4 + (j & 1)]); };
    const draw = () => b.innerHTML = `<div class="sud">${v.map((x, i) => `<button data-i="${i}" class="${c.g[i] ? 'fix' : ''}" ${c.g[i] ? 'disabled' : ''}>${x || ''}</button>`).join('')}</div>`; draw();
    cell(b, i => { if (c.g[i]) return; v[i] = (v[i] + 1) % 5; sfx('tick'); draw(); if (good()) ok(); });
  },
  // Dua kendi air
  jugs(b, c, ok) {
    const v = [0, 0];
    const draw = () => b.innerHTML = `<div class="jugs">${[0, 1].map(i => `<div><svg viewBox="0 0 100 130">${P('M20 14H80L76 122H24Z', '#fff9e8') + (v[i] ? poly([[24, 120], [76, 120], [79 - 0, 120 - 100 * v[i] / c.cap[i]], [21, 120 - 100 * v[i] / c.cap[i]]], '#5aa0b0', 0) : '') + Ln('M20 14H80L76 122H24Z', 4) + Tx(50, 78, `${v[i]}/${c.cap[i]}`, 30)}</svg><button data-i="${i}">${L('Isi|Fill')}</button><button data-i="${i + 2}">${L('Buang|Empty')}</button><button data-i="${i + 4}">${L('Tuang|Pour')} ${i ? '←' : '→'}</button></div>`).join('')}</div>`; draw();
    cell(b, i => { const k = i % 2; if (i < 2) v[k] = c.cap[k]; else if (i < 4) v[k] = 0; else { const m = Math.min(v[k], c.cap[1 - k] - v[1 - k]); v[k] -= m; v[1 - k] += m; } sfx('tick'); draw(); if (v.includes(c.t)) ok(); });
  },
  // Kata sandi
  word(b, c, ok, bad) {
    let v = ''; const a = L(c.ans);
    b.innerHTML = `<div class="slots">${'<b></b>'.repeat(a.length)}</div><div class="abc">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(k => `<button data-k="${k}">${k}</button>`).join('')}<button data-k="<" aria-label="${L('Hapus|Delete')}">←</button></div>`;
    const press = k => { if (k === '<') v = v.slice(0, -1); else if (v.length < a.length) v += k; sfx('tick'); b.querySelectorAll('.slots b').forEach((e, i) => e.textContent = v[i] || ''); if (v.length === a.length) v === a ? ok() : later(() => { v = ''; b.querySelectorAll('.slots b').forEach(e => e.textContent = ''); bad(); }, 250); };
    b.onclick = e => { const k = e.target.closest('[data-k]'); if (k) press(k.dataset.k); }; b.keyh = e => { if (/^[a-z]$/i.test(e.key)) press(e.key.toUpperCase()); else if (e.key === 'Backspace') press('<'); };
  },
  // Cincin: sejajarkan semua celah ke atas
  rings(b, c, ok) {
    const v = [...c.s], n = v.length;
    const draw = () => b.innerHTML = `<svg class="big" viewBox="0 0 300 300">${E(150, 150, 146, 146, '#5d6a68') + v.map((a, i) => { const r = 128 - i * 34; return `<g transform="rotate(${a * 45} 150 150)">${E(150, 150, r, r, ['#8a5632', '#c79a3c', '#7f9a88', '#a63a2b'][i])}${poly([[138, 150 - r - 2], [162, 150 - r - 2], [156, 150 - r + 26], [144, 150 - r + 26]], '#1b1613', 2)}</g>`; }).join('') + P('M150 26L138 4H162Z', '#efe4c8')}</svg><div class="row">${v.map((x, i) => `<button class="btn alt" data-i="${i}">${L('Cincin|Ring')} ${i + 1}</button>`).join('')}</div>`; draw();
    cell(b, i => { v[i] = (v[i] + 1) % 8; if (i + 1 < n) v[i + 1] = (v[i + 1] + 1) % 8; sfx('lever'); draw(); if (v.every(x => !x)) ok(); });
  },
  // Gambar geser
  slide(b, c, ok) {
    const r = rng(c.seed), o = [0, 1, 2, 3, 4, 5, 6, 7, 8]; let h = 8, last = -1;
    const nb = i => [i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(x => x >= 0 && x < 9);
    for (let k = 0; k < c.k || h === 8; k++) { const q = shuf(nb(h).filter(x => x !== last), r)[0]; o[h] = o[q]; o[q] = 8; last = h; h = q; }
    const draw = z => b.innerHTML = `<div class="jig">${o.map((t, i) => `<button data-i="${i}" ${t === 8 && !z ? 'style="visibility:hidden"' : ''} aria-label="${L('Potongan|Piece')} ${t + 1}"><svg viewBox="${t % 3 * 100} ${(t / 3 | 0) * 100} 100 100">${c.pic()}</svg></button>`).join('')}</div>`; draw();
    cell(b, i => { if (!nb(h).includes(i)) return; o[h] = o[i]; o[i] = 8; h = i; sfx('tick'); const w = o.every((x, q) => x === q); draw(w); if (w) ok(); });
  },
  // Cari yang tidak punya pasangan
  odd(b, c, ok, bad) {
    let r = 0;
    const draw = () => b.innerHTML = `<p class="cnt">${r + 1} / ${c.r.length}</p><div class="odd">${c.r[r].g.map((x, i) => `<button data-i="${i}" aria-label="${L(ITEMS[x][0])}">${svgI(x)}</button>`).join('')}</div>`; draw();
    cell(b, i => { if (c.r[r].g[i] !== c.r[r].a) return bad(); $('#pzmsg').textContent = ''; sfx('pick'); if (++r === c.r.length) { r--; ok(); } else draw(); });
  }
});

const SAFE = ['candle', 'scis', 'fuse', 'card', 'cable', 'bulb', 'rope', 'match', 'handle', 'battery', 'screw', 'gear', 'hammer', 'saw', 'coin', 'magnet', 'bucket', 'oil', 'bone', 'cheese', 'lens', 'doll', 'bell', 'shell', 'crown', 'rose', 'disc', 'ticket', 'valve', 'feather'];
const pick = (n, r) => shuf(SAFE, r).slice(0, n);
// Isi puzzle mandiri. r = pengacak, t = tingkat kesulitan (0-5)
const GEN = {
  jigsaw: r => ({ note: 'Ketuk dua potongan untuk menukarnya.|Tap two pieces to swap them.', seed: 1 + (r() * 9e4 | 0) }),
  slide: (r, t) => ({ note: 'Geser potongan ke ruang kosong sampai gambarnya utuh.|Slide pieces into the gap until the picture is whole.', seed: 1 + (r() * 9e4 | 0), k: 8 + t * 3 }),
  levers: r => ({ note: 'Naikkan semua tuas. Tiap tuas ikut menggerakkan tetangganya.|Raise every lever. Each one also moves its neighbours.', press: [[1, 3], [0, 3], [1, 2, 4], [0, 2], [2, 3], [0, 1, 3], [1, 4]][r() * 7 | 0] }),
  lights: (r, t) => ({ note: 'Nyalakan semua lampu. Tiap lampu ikut mengubah lampu di sebelahnya.|Light every lamp. Each one also flips those beside it.', press: shuf([0, 1, 2, 3, 4, 5, 6, 7, 8], r).slice(0, 2 + Math.min(3, t)) }),
  pipes: (r, t) => ({ note: 'Ketuk pipa untuk memutarnya sampai alirannya tersambung.|Tap pipes to turn them until the flow connects.', seed: 1 + (r() * 9e4 | 0), n: t > 2 ? 5 : 4 }),
  find: (r, t) => ({ note: 'Temukan semua benda ini.|Find all of these.', t: pick(5 + (t > 2), r), seed: 1 + (r() * 9e4 | 0) }),
  pattern: (r, t) => { const q = m => r() * m | 0, mk = [() => { const a = 2 + q(7), b = 2 + q(4 + t); return [0, 1, 2, 3, 4].map(i => a + b * i * (i + 1) / 2); }, () => { const a = 1 + q(4), b = q(3) - 1, s = [a + 1]; for (let i = 0; i < 4; i++) s.push(s[i] * 2 + b); return s; }, () => { const s = [1 + q(4), 2 + q(5)]; for (let i = 0; i < 4; i++) s.push(s[i] + s[i + 1]); return s; }, () => { const a = 60 + q(40), b = 3 + q(6); return [0, 1, 2, 3, 4].map(i => a - b * i); }, () => { const a = 1 + q(4); return [0, 1, 2, 3, 4].map(i => (a + i) ** 2); }, () => { const a = 3 + q(9), b = 2 + q(5); return [a, a + b, a + b - 1, a + 2 * b - 1, a + 2 * b - 2, a + 3 * b - 2]; }];
    return { note: 'Tentukan angka berikutnya. Sekali salah, ulang dari awal.|Find the next number. One mistake restarts it.', rounds: shuf(mk, r).slice(0, 3).map(f => { const s = f(), a = s.pop(), o = new Set([a]); while (o.size < 4) { const z = a + q(13) - 6; if (z >= 0) o.add(z); } return { s, a, c: shuf([...o], r) }; }) }; },
  sound: (r, t) => ({ note: 'Dengarkan urutannya, lalu ulangi. Tombol juga berkedip.|Hear the sequence, then repeat it. The pads flash too.', pads: t > 1 ? 5 : 4, mel: [...Array(5 + Math.min(3, t >> 1))].map(() => r() * (t > 1 ? 5 : 4) | 0) }),
  order: r => {
    const it = pick(4, r), sol = shuf([0, 1, 2, 3], r), nm = l => it.map(x => ITEMS[x][0].split('|')[l]), perms = []; (function go(a) { if (a.length === 4) perms.push(a); else [0, 1, 2, 3].forEach(x => a.includes(x) || go([...a, x])); })([]);
    const P0 = p => i => p.indexOf(i), cand = []; [0, 1, 2, 3].forEach(a => { cand.push([p => P0(p)(a) !== 0, l => [`${nm(0)[a]} bukan yang pertama.`, `The ${nm(1)[a]} is not first.`][l]], [p => P0(p)(a) !== 3, l => [`${nm(0)[a]} bukan yang terakhir.`, `The ${nm(1)[a]} is not last.`][l]]); [0, 1, 2, 3].forEach(b => { if (a === b) return; cand.push([p => P0(p)(a) + 1 === P0(p)(b), l => [`${nm(0)[a]} tepat di kiri ${nm(0)[b]}.`, `The ${nm(1)[a]} is directly left of the ${nm(1)[b]}.`][l]], [p => P0(p)(a) < P0(p)(b), l => [`${nm(0)[a]} ada di kiri ${nm(0)[b]}, entah seberapa jauh.`, `The ${nm(1)[a]} is somewhere left of the ${nm(1)[b]}.`][l]]); }); });
    let left = perms; const cl = []; for (const q of shuf(cand, r)) { if (!q[0](sol)) continue; const n = left.filter(q[0]); if (n.length < left.length) { left = n; cl.push(q[1]); } if (left.length === 1) break; }
    let start = shuf(sol, r); while (start.join() === sol.join()) start = shuf(sol, r);
    return { note: cl.map(f => f(0)).join(' ') + '|' + cl.map(f => f(1)).join(' '), get cards() { return it.map(x => `${svgI(x)}<span>${L(ITEMS[x][0])}</span>`); }, start, ans: sol, ends: ['Pertama (kiri)|First (left)', 'Terakhir (kanan)|Last (right)'] };
  },
  memory: (r, t) => ({ note: 'Temukan semua pasangan.|Find every pair.', cards: (p => shuf([...p, ...p], r))(pick(t > 2 ? 8 : 6, r)) }),
  maze: (r, t) => ({ note: 'Bawa titik merah ke kotak hijau.|Bring the red dot to the green square.', seed: 1 + (r() * 9e4 | 0), n: 6 + Math.min(3, t) }),
  weigh: (r, t) => { const w = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 14, 17], r).slice(0, 6), k = shuf(w, r).slice(0, 3 + (t > 2)); return { note: 'Pilih anak timbangan sampai kedua sisi seimbang.|Choose weights until both sides balance.', w, t: k.reduce((a, b) => a + b) }; },
  hanoi: (r, t) => ({ note: 'Pindahkan semua cakram ke tiang kanan. Cakram besar tidak boleh di atas yang kecil.|Move every disc to the right peg. A large disc cannot sit on a small one.', n: t > 2 ? 4 : 3 }),
  sudoku: (r, t) => { const m = shuf([1, 2, 3, 4], r), b = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0], g = b.map(x => m[x]); let gone = 0;
    // hanya kosongkan kotak kalau jawabannya tetap satu
    const fit = (k, x) => g.every((y, j) => j === k || y !== x || !((j >> 2) === (k >> 2) || (j & 3) === (k & 3) || ((j >> 3) === (k >> 3) && (j & 3) >> 1 === (k & 3) >> 1)));
    const count = () => { const k = g.indexOf(0); if (k < 0) return 1; let n = 0; for (let x = 1; x < 5; x++) if (fit(k, x)) { g[k] = x; n += count(); g[k] = 0; } return n; };
    for (const i of shuf([...Array(16).keys()], r)) { if (gone === 7 + Math.min(3, t)) break; const o = g[i]; g[i] = 0; if (count() === 1) gone++; else g[i] = o; } return { note: 'Isi angka 1-4. Tidak boleh kembar di baris, kolom, dan kotak 2x2.|Fill in 1-4 with no repeats in any row, column or 2x2 box.', g }; },
  jugs: r => { const [a, b, t] = [[3, 5, 4], [3, 7, 5], [4, 7, 6], [5, 8, 6], [4, 9, 6], [5, 7, 4]][r() * 6 | 0]; return { note: `Sisakan tepat ${t} liter di salah satu kendi.|Leave exactly ${t} litres in either jug.`, cap: [a, b], t }; },
  rings: (r, t) => ({ note: 'Arahkan semua celah ke atas. Tiap cincin ikut memutar cincin di dalamnya.|Point every notch up. Each ring also turns the one inside it.', s: [...Array(t > 2 ? 4 : 3)].map(() => 1 + (r() * 7 | 0)) }),
  odd: (r, t) => ({ note: 'Satu benda tidak punya pasangan. Yang mana?|One object has no pair. Which one?', r: [0, 1, 2].map(k => { const p = pick(6 + k + (t > 2), r), a = p.pop(); return { a, g: shuf([...p, ...p, a], r) }; }) })
};

// Petunjuk yang harus dilihat dulu di ruangan: ans = jawaban, art() = gambar dekat, deco/note = tampilan di gembok
const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const rowX = (n, i) => 320 + (i - (n - 1) / 2) * (560 / n);
const paperBg = R(50, 110, 540, 430, '#efe2bf') + Sh(50, 520, 540, 20, .08);
const digits = (n, m, r, lo = 1) => [...Array(n)].map(() => lo + (r() * (m - lo + 1) | 0));
const WORDS = ['KUNCI|LOCKS', 'MALAM|NIGHT', 'PINTU|DOORS', 'BULAN|MOONS', 'TOPI|HATS', 'JAM|CLOCK', 'LARI|ESCAPE', 'KUCING|CATS', 'CAHAYA|LIGHT', 'PULANG|HOME'];
const codeC = (d, art, note, deco) => ({ type: 'code', ans: d.join(''), art, note, deco, sol: d.join(' ') });
const CLUE = {
  count(r) { const d = digits(3, 5, r), c = shuf([0, 1, 2, 3, 4], r).slice(0, 3), pos = shuf([...Array(20).keys()], r), k = r() * 3 | 0; let n = 0; const it = d.flatMap((m, i) => Array(m).fill(c[i])).map(x => { const p = pos[n++]; return [120 + p % 5 * 100 + r() * 24 - 12, 170 + (p / 5 | 0) * 100 + r() * 24 - 12, x]; });
    return codeC(d, () => R(50, 110, 540, 430, '#33524c') + it.map(q => k === 0 ? flower(r1(q[0]), r1(q[1]), COLORS[q[2]], 1.4) : k === 1 ? P(`M${r1(q[0])} ${r1(q[1] - 34)}l10 22 24 3-18 16 5 25-21-12-21 12 5-25-18-16 24-3Z`, COLORS[q[2]]) : P(`M${r1(q[0] - 34)} ${r1(q[1])}q26-34 52 0l18-16v32l-18-16q-26 34-52 0Z`, COLORS[q[2]]) + E(r1(q[0] - 18), r1(q[1] - 4), 3, 3, K, 0)).join(''), 'Ada warna di bawah tiap angka. Hitung jumlahnya.|Each digit has a colour. Count them.', `<div class="dots">${c.map(i => `<i style="background:${COLORS[i]}"></i>`).join('')}</div>`); },
  math(r) { const [a, b, c] = digits(3, 9, r), it = pick(3, r), o = shuf([0, 1, 2], r), v = [a, b, c], rows = [[0, '+', 0, a + a], [0, '+', 1, a + b], r() < .5 ? [1, '+', 2, b + c] : [1, '×', 2, b * c]];
    return codeC(o.map(i => v[i]), () => paperBg + rows.map((q, i) => { const y = 190 + i * 135; return icon(it[q[0]], 150, y, 88) + Tx(232, y + 18, q[1], 52) + icon(it[q[2]], 315, y, 88) + Tx(460, y + 18, '= ' + q[3], 54); }).join(''), 'Tiap gambar mewakili satu angka.|Each picture stands for one digit.', `<div class="pics">${o.map(i => svgI(it[i])).join('')}</div>`); },
  roman(r, t) { const d = digits(3 + (t > 2), 9, r); return codeC(d, () => d.map((x, i) => R(rowX(d.length, i) - 60, 220, 120, 210, '#8f958e') + hatch(rowX(d.length, i) - 50, 390, 100, 30) + Tx(rowX(d.length, i), 345, ROM[x], 52)).join(''), 'Angka biasa, bukan Romawi.|Ordinary digits, not Roman.'); },
  clocks(r, t) { const d = digits(3 + (t > 2), 9, r); return codeC(d, () => d.map((x, i) => clockArt(rowX(d.length, i), 300 + (i % 2) * 50, d.length > 3 ? 64 : 82, x, 0)).join(''), 'Jam menunjukkan angkanya.|The hours tell the digits.'); },
  dice(r, t) { const d = digits(3 + (t > 2), 6, r), pp = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]; return codeC(d, () => d.map((x, i) => `<g transform="translate(${rowX(d.length, i)} 320) rotate(${i % 2 ? 8 : -6})">${R(-56, -56, 112, 112, '#f4ecdf') + pp[x].map(k => E((k % 3 - 1) * 32, ((k / 3 | 0) - 1) * 32, 9, 9, k === 4 && x === 1 ? '#a63a2b' : K, 0)).join('')}</g>`).join(''), 'Dibaca dari kiri ke kanan.|Read left to right.'); },
  shapes(r, t) { const d = digits(3 + (t > 2), 8, r, 3); return codeC(d, () => paperBg + d.map((n, i) => poly([...Array(n).keys()].map(k => [r1(rowX(d.length, i) + Math.sin(k * 2 * Math.PI / n) * 58), r1(320 - Math.cos(k * 2 * Math.PI / n) * 58)]), COLORS[i], 4)).join(''), 'Hitung sisinya.|Count the sides.'); },
  tally(r, t) { const d = digits(3 + (t > 2), 9, r); return codeC(d, () => d.map((n, i) => { const x = rowX(d.length, i) - 40; let s = ''; for (let k = 0; k < n; k++) { const g = k / 5 | 0, m = k % 5, y = 210 + g * 130; s += m === 4 ? `M${x - 12} ${y + 80}L${x + 74} ${y + 14}` : `M${x + m * 20} ${y}L${x + m * 20 + 3} ${y + 92}`; } return Ln(s, 8, '#f1e8d4'); }).join(''), 'Seseorang menghitung hari di dinding.|Someone counted days on the wall.'); },
  mirror(r, t) { const d = digits(3 + (t > 2), 9, r).map(x => x === 8 ? 7 : x); return codeC(d, () => E(320, 320, 270, 190, '#c79a3c') + E(320, 320, 246, 168, '#b9cdc8') + `<g transform="translate(640 0) scale(-1 1)">${Tx(320, 370, d.join(' '), 130, '#33524c')}</g>` + Ln('M150 260L230 200M160 320L270 230', 6, '#fff', 'opacity=".6"'), 'Cermin membalik segalanya.|Mirrors turn everything around.'); },
  cipher(r) { let c; const s = 1 + (r() * 9e4 | 0), g = () => c || (c = cipher(s)); return { type: 'code', get ans() { return g().ans; }, get sol() { return g().ans.split('').join(' '); }, note: 'Tiga angka yang berbeda.|Three different digits.', art: () => paperBg + Tx(150, 170, L('Tebakan|Guess'), 22) + Tx(330, 170, L('Posisi benar|Right place'), 22) + Tx(490, 170, L('Posisi salah|Wrong place'), 22) + g().cl.map((q, i) => Tx(150, 222 + i * 52, q[0].split('').join(' '), 38) + Tx(330, 222 + i * 52, q[1], 38, '#4f6b45') + Tx(490, 222 + i * 52, q[2], 38, '#a63a2b')).join(''), get deco() { return clueHtml(g().cl); } }; },
  color(r, t) { const n = 4 + (t > 2), a = digits(n, 5, r, 0), o = shuf([...Array(n).keys()], r); return { type: 'cycle', mode: 'color', ans: a, sol: a.map(i => CNAME[i]), note: 'Tiap bendera punya jumlah titik. Itu urutannya.|Each flag has dots. That is the order.', art: () => Ln('M40 200Q320 260 600 200', 5) + o.map((k, i) => { const x = rowX(n, i); return P(`M${x - 44} 218H${x + 44}V400L${x} 370L${x - 44} 400Z`, COLORS[a[k]]) + [...Array(k + 1).keys()].map(j => E(x + (j % 3 - Math.min(k, 2) / 2) * 22, 262 + (j / 3 | 0) * 26, 8, 8, '#fff', 2.5)).join(''); }).join('') }; },
  sym(r, t) { const n = 4 + (t > 2), a = digits(n, 5, r, 0), rev = r() < .5; return { type: 'cycle', mode: 'sym', ans: a, sol: null, syms: a, note: 'Arah panah menentukan urutannya.|The arrow gives the direction.', art: () => (rev ? [...a].reverse() : a).map((s, i) => `<g transform="translate(${rowX(n, i) - 42} 260) scale(.84)">${P(SYM[s], 'none', 14)}<path d="${SYM[s]}" fill="none" stroke="#efe2bf" stroke-width="8" stroke-linejoin="round"/></g>`).join('') + Ln(rev ? 'M540 430H100L126 412M100 430L126 448' : 'M100 430H540L514 412M540 430L514 448', 8, '#efe2bf') }; },
  time(r) { const h = 1 + (r() * 12 | 0), m = 5 * (1 + (r() * 11 | 0)), bf = r() < .5, H = bf ? (h - 1 || 12) : h, M = bf ? 60 - m : m; return { type: 'clock', h: H % 12, m: M, sol: `${H}:${String(M).padStart(2, '0')}`, note: 'Pukul berapa seharusnya?|What time should it be?', art: () => paperBg + Tx(320, 250, L('Temui aku|Meet me'), 44) + Tx(320, 320, `${m} ${L(bf ? 'menit sebelum|minutes before' : 'menit setelah|minutes after')}`, 44, '#a63a2b') + Tx(320, 390, `${L('pukul|')} ${h}${L('|  o\'clock')}`, 44) }; },
  word(r) { const w = WORDS[r() * WORDS.length | 0], k = 1 + (r() * 3 | 0), en = s => [...s].map(c => String.fromCharCode(65 + (c.charCodeAt(0) - 65 + k) % 26)).join(' '); return { type: 'word', ans: w, sol: w, note: 'Kata sandinya sudah digeser. Kembalikan hurufnya.|The password was shifted. Shift the letters back.', art: () => paperBg + Tx(320, 270, en(L(w)), 64) + Tx(320, 370, `A → ${String.fromCharCode(65 + k)}`, 48, '#a63a2b') + Tx(320, 430, `B → ${String.fromCharCode(66 + k)}`, 48, '#a63a2b') }; }
};
