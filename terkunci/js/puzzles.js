// Mesin teka-teki. puz(cfg, selesai) membuka panel; tiap jenis ada di PZ.
const COLORS = ['#b8402f', '#3c6ea8', '#dcb13f', '#4f8a4c', '#e9e0cc', '#7b4a9c'];
const CNAME = ['Merah|Red', 'Biru|Blue', 'Kuning|Yellow', 'Hijau|Green', 'Putih|White', 'Ungu|Purple'];
const NOTE = [262, 330, 392, 494, 587];
let pzTimers = [];
const later = (fn, ms) => pzTimers.push(setTimeout(fn, ms));

function puz(cfg, done) {
  pzTimers.forEach(clearTimeout); pzTimers = [];
  let over = false;
  modal(`<h2>${L(cfg.title)}</h2>${cfg.note ? `<p class="note">${L(cfg.note)}</p>` : ''}<div id="pz" class="pz-${cfg.type}"></div><p id="pzmsg" role="status"></p>`, 'puzzle');
  const box = $('#pz');
  const ok = () => {
    if (over) return; over = true; S.stats.puz++; sfx('solve'); box.classList.add('ok'); $('#pzmsg').textContent = L('Terpecahkan!|Solved!');
    later(() => { closeModal(); done(); if (S.run && scr.p === 'game') draw(); save(1); }, 900);
  };
  const bad = () => { S.stats.fail++; sfx('bad'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); $('#pzmsg').textContent = L('Belum tepat. Coba lagi.|Not right. Try again.'); save(); };
  PZ[cfg.type](box, cfg, ok, bad);
}

const PZ = {
  // Kode angka dan matematika
  code(b, c, ok, bad) {
    let v = '';
    const n = c.ans.length;
    b.innerHTML = `${c.deco || ''}<div class="slots" aria-live="polite">${'<b></b>'.repeat(n)}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`;
    const draw = () => b.querySelectorAll('.slots b').forEach((e, i) => e.textContent = v[i] || '');
    const press = k => {
      if (k === 'C') v = v.slice(0, -1); else if (k === 'OK') { if (v === c.ans) return ok(); bad(); v = ''; } else if (v.length < n) v += k;
      sfx('tick'); draw();
    };
    b.onclick = e => { const k = e.target.closest('[data-k]'); if (k) press(k.dataset.k); };
    b.keyh = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('C'); };
  },
  // Kode warna dan simbol: ketuk slot untuk mengganti
  cycle(b, c, ok, bad) {
    const v = c.ans.map(() => 0), opt = c.mode === 'color' ? COLORS.map((x, i) => [`<i style="background:${x}"></i>`, CNAME[i]]) : SYM.map((x, i) => [symS(i), 'Simbol|Symbol']);
    b.innerHTML = `<div class="cyc">${v.map((x, i) => `<button data-i="${i}"></button>`).join('')}</div><button class="btn" id="cychk">${L('Buka|Open')}</button>`;
    const draw = () => b.querySelectorAll('.cyc button').forEach((e, i) => { e.innerHTML = opt[v[i]][0]; e.setAttribute('aria-label', L(opt[v[i]][1]) + ' ' + (v[i] + 1)); });
    draw();
    b.onclick = e => {
      const k = e.target.closest('[data-i]');
      if (k) { v[k.dataset.i] = (v[k.dataset.i] + 1) % opt.length; sfx('tick'); draw(); }
      else if (e.target.closest('#cychk')) v.join() === c.ans.join() ? ok() : bad();
    };
  },
  // Menyusun gambar: tukar dua potongan
  jigsaw(b, c, ok) {
    const o = [...Array(9).keys()]; seed(c.seed || 5); do { for (let i = 8; i; i--) { const k = rn() * (i + 1) | 0; [o[i], o[k]] = [o[k], o[i]]; } } while (o.some((x, i) => x === i));
    let sel = -1;
    const draw = () => b.innerHTML = `<div class="jig">${o.map((t, i) => `<button data-i="${i}" class="${i === sel ? 'sel' : ''}" aria-label="${L('Potongan|Piece')} ${t + 1}"><svg viewBox="${t % 3 * 100} ${(t / 3 | 0) * 100} 100 100">${c.pic}</svg></button>`).join('')}</div>`;
    draw();
    b.onclick = e => {
      const k = e.target.closest('[data-i]'); if (!k) return; const i = +k.dataset.i;
      if (sel < 0) sel = i; else { [o[sel], o[i]] = [o[i], o[sel]]; sel = -1; }
      sfx('tick'); draw(); if (o.every((x, q) => x === q)) ok();
    };
  },
  // Menyetel jarum jam
  clock(b, c, ok, bad) {
    let h = 12, m = 0;
    b.innerHTML = `<svg viewBox="0 0 300 300" class="big"></svg><div class="row"><button class="btn alt" data-a="h">${L('Putar jam|Turn hour')}</button><button class="btn alt" data-a="m">${L('Putar menit|Turn minutes')}</button><button class="btn" data-a="ok">${L('Pasang|Set')}</button></div>`;
    const draw = () => b.firstChild.innerHTML = clockArt(150, 150, 138, h, m); draw();
    b.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'ok') return h % 12 === c.h && m === c.m ? ok() : bad(); a === 'h' ? h = h % 12 + 1 : m = (m + 5) % 60; sfx('tick'); draw(); };
  },
  // Tebak pola: beberapa babak
  pattern(b, c, ok, bad) {
    let r = 0;
    const draw = () => { const q = c.rounds[r]; b.innerHTML = `<p class="cnt">${r + 1} / ${c.rounds.length}</p><div class="seq">${q.s.map(x => `<b>${x}</b>`).join('')}<b class="q">?</b></div><div class="opts">${q.c.map(x => `<button data-v="${x}">${x}</button>`).join('')}</div>`; }; draw();
    b.onclick = e => { const k = e.target.closest('[data-v]'); if (!k) return; if (+k.dataset.v !== c.rounds[r].a) { bad(); r = 0; return draw(); } sfx('tick'); $('#pzmsg').textContent = ''; if (++r === c.rounds.length) { r--; ok(); } else draw(); };
  },
  // Urutan suara: dengarkan lalu ulangi (ada kilatan cahaya untuk yang bermain tanpa suara)
  sound(b, c, ok, bad) {
    let at = 0, busy = false;
    const n = c.pads || 4;
    b.innerHTML = `<div class="${c.piano ? 'piano' : 'pads'}">${[...Array(n).keys()].map(i => `<button data-i="${i}" style="--c:${COLORS[i]}" aria-label="${L('Nada|Note')} ${i + 1}"></button>`).join('')}</div><button class="btn" id="hear">${L('Dengarkan|Listen')}</button>`;
    const pad = i => b.querySelector(`[data-i="${i}"]`);
    const hit = i => { tone(NOTE[i], .45, c.piano ? 'triangle' : 'sine', .3, 1); pad(i).classList.add('on'); later(() => pad(i)?.classList.remove('on'), 330); };
    b.onclick = e => {
      if (e.target.closest('#hear')) { if (busy) return; busy = true; at = 0; $('#pzmsg').textContent = L('Dengarkan baik-baik...|Listen closely...'); c.mel.forEach((i, k) => later(() => hit(i), 300 + k * 560)); later(() => { busy = false; $('#pzmsg').textContent = L('Sekarang ulangi.|Now repeat it.'); }, 400 + c.mel.length * 560); return; }
      const k = e.target.closest('[data-i]'); if (!k || busy) return; const i = +k.dataset.i; hit(i);
      if (i === c.mel[at]) { if (++at === c.mel.length) ok(); } else { at = 0; bad(); }
    };
  },
  // Tuas: tiap tuas ikut menggerakkan tetangganya
  levers(b, c, ok) {
    const v = Array(5).fill(1); const flip = i => [i - 1, i, i + 1].forEach(k => { if (k >= 0 && k < 5) v[k] ^= 1; }); c.press.forEach(flip);
    const draw = () => b.innerHTML = `<div class="lev">${v.map((x, i) => `<button data-i="${i}" class="${x ? 'on' : ''}" aria-pressed="${!!x}" aria-label="${L('Tuas|Lever')} ${i + 1}"><i></i><svg viewBox="0 0 60 130">${R(18, 10, 24, 110, '#2a2622', 3)}${x ? Ln('M30 65L30 28', 9, '#9aa09a') + E(30, 24, 13, 13, '#a63a2b') : Ln('M30 65L30 102', 9, '#9aa09a') + E(30, 106, 13, 13, '#a63a2b')}</svg></button>`).join('')}</div>`; draw();
    b.onclick = e => { const k = e.target.closest('[data-i]'); if (!k) return; flip(+k.dataset.i); sfx('lever'); draw(); if (v.every(x => x)) ok(); };
  },
  // Logika urutan: ketuk dua kartu untuk menukar
  order(b, c, ok, bad) {
    const o = [...c.start]; let sel = -1;
    const draw = () => b.innerHTML = `<div class="ends"><span>${L(c.ends[0])}</span><span>${L(c.ends[1])}</span></div><div class="ord">${o.map((x, i) => `<button data-i="${i}" class="${i === sel ? 'sel' : ''}">${c.cards[x]}</button>`).join('')}</div><button class="btn" id="ochk">${L('Periksa urutan|Check the order')}</button>`; draw();
    b.onclick = e => { if (e.target.closest('#ochk')) return o.join() === c.ans.join() ? ok() : bad(); const k = e.target.closest('[data-i]'); if (!k) return; const i = +k.dataset.i; if (sel < 0) sel = i; else { [o[sel], o[i]] = [o[i], o[sel]]; sel = -1; } sfx('tick'); draw(); };
  },
  // Pipa: putar sampai air mengalir dari kiri atas ke kanan bawah
  pipes(b, c, ok) {
    const N = c.n || 4, rot = m => (m << 1 | m >> 3) & 15, D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
    seed(c.seed); let path;
    const walk = (x, y, seen) => { seen = [...seen, y * N + x]; if (x === N - 1 && y === N - 1) return seen; for (const d of D.map(d => [rn(), d]).sort((a, z) => a[0] - z[0]).map(q => q[1])) { const a = x + d[0], e = y + d[1]; if (a < 0 || e < 0 || a >= N || e >= N || seen.includes(e * N + a)) continue; const r = walk(a, e, seen); if (r) return r; } return null; };
    do path = walk(0, 0, []); while (path.length > N * 3);
    const m = [...Array(N * N)].map(() => [3, 5, 7][rn() * 3 | 0]);
    path.forEach((p, i) => { let k = i ? 0 : 8; if (i === path.length - 1) k |= 2; for (const q of [path[i - 1], path[i + 1]]) if (q !== undefined) k |= q - p === 1 ? 2 : q - p === -1 ? 8 : q - p === N ? 4 : 1; m[p] = k; });
    const flow = () => { const w = new Set(); if (!(m[0] & 8)) return w; const st = [0]; w.add(0); while (st.length) { const p = st.pop(), x = p % N, y = p / N | 0; for (const d of D) { const a = x + d[0], e = y + d[1], q = e * N + a; if (m[p] & d[2] && a >= 0 && e >= 0 && a < N && e < N && m[q] & d[3] && !w.has(q)) { w.add(q); st.push(q); } } } return w; };
    const won = () => flow().has(N * N - 1) && m[N * N - 1] & 2;
    do for (let i = 0; i < m.length; i++) for (let k = rn() * 4 | 0; k--;) m[i] = rot(m[i]); while (won());
    const draw = () => { const w = flow(); b.innerHTML = `<div class="ends"><span>${L('Masuk: kiri atas|In: top left')}</span><span>${L('Keluar: kanan bawah|Out: bottom right')}</span></div><div class="pip" style="grid-template-columns:repeat(${N},1fr)">${m.map((k, i) => { const d = D.filter(q => k & q[2]).map(q => `M50 50L${50 + q[0] * 50} ${50 + q[1] * 50}`).join(''); return `<button data-i="${i}" aria-label="${L('Pipa|Pipe')} ${i + 1}"><svg viewBox="0 0 100 100">${Ln(d, 40)}${Ln(d, 28, w.has(i) ? '#5aa0b0' : '#9c7a52')}</svg></button>`; }).join('')}</div>`; }; draw();
    b.onclick = e => { const k = e.target.closest('[data-i]'); if (!k) return; m[k.dataset.i] = rot(m[k.dataset.i]); sfx('lever'); draw(); if (won()) ok(); };
  },
  // Cari benda tersembunyi
  find(b, c, ok) {
    const ids = Object.keys(ITEMS).filter(k => k !== 'flashon' && k !== 'lit' && k !== 'uv' && !c.t.includes(k)); seed(c.seed);
    // hindari kembaran target: satu jenis kunci/tabung saja boleh jadi target
    const all = [...ids, ...ids].slice(0, 30 - c.t.length).concat(c.t).map(x => [rn(), x]).sort((a, z) => a[0] - z[0]).map(q => q[1]);
    const cells = all.map((id, i) => [id, 44 + i % 6 * 82 + jit(9), 52 + (i / 6 | 0) * 92 + jit(9), rn() * 360]), got = new Set();
    b.innerHTML = `<svg viewBox="0 0 500 480" class="fnd">${R(4, 4, 492, 472, '#5a4634')}${[0, 1, 2, 3, 4].map(i => R(4, 92 + i * 92, 492, 8, '#7a5a3c', 2.5)).join('')}${cells.map(q => `<g data-id="${q[0]}">${icon(q[0], r1(q[1]), r1(q[2]), 62, r1(q[3]))}<rect x="${r1(q[1] - 36)}" y="${r1(q[2] - 38)}" width="72" height="76" fill="transparent"/></g>`).join('')}</svg><div class="tgt">${c.t.map(t => `<span data-t="${t}">${L(ITEMS[t][0])}</span>`).join('')}</div>`;
    b.onclick = e => { const g = e.target.closest('[data-id]'); if (!g) return; const id = g.dataset.id; if (!c.t.includes(id)) return sfx('tick'); if (got.has(id)) return; got.add(id); g.style.opacity = .12; b.querySelector(`[data-t="${id}"]`).classList.add('got'); sfx('pick'); if (got.size === c.t.length) ok(); };
  }
};

// Sandi logika tiga angka: petunjuk dibuat sampai hanya satu jawaban yang mungkin
function cipher(sd0) {
  const all = []; for (let i = 0; i < 1000; i++) { const s = String(i).padStart(3, '0'); if (new Set(s).size === 3) all.push(s); }
  const cmp = (g, s) => { let p = 0, m = 0; for (let i = 0; i < 3; i++) if (g[i] === s[i]) p++; else if (s.includes(g[i])) m++; return [p, m]; };
  for (let k = 0; ; k++) {
    seed(sd0 * 31 + k * 7); const ans = all[rn() * all.length | 0]; let left = all; const cl = [];
    for (let i = 0; i < 60 && left.length > 1 && cl.length < 6; i++) { const g = all[rn() * all.length | 0], r = cmp(g, ans); if (r[0] + r[1] === 3) continue; const n = left.filter(s => cmp(g, s).join() === r.join()); if (n.length < left.length * .7) { left = n; cl.push([g, ...r]); } }
    if (left.length === 1 && cl.length >= 4) return { ans, cl };
  }
}
const clueHtml = cl => `<table class="clue"><tr><th>${L('Tebakan|Guess')}</th><th>${L('Angka benar, posisi benar|Right digit, right place')}</th><th>${L('Angka benar, posisi salah|Right digit, wrong place')}</th></tr>${cl.map(q => `<tr><td><b>${q[0].split('').join(' ')}</b></td><td>${q[1]}</td><td>${q[2]}</td></tr>`).join('')}</table>`;
