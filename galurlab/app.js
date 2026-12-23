'use strict';
(async () => {
const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (v, d = 1) => Number(v).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const tanda = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), d);
const kelas = v => v > 0 ? 'baik' : v < 0 ? 'buruk' : '';
const simpan = { baca(k, d) { try { return JSON.parse(localStorage.getItem('ml-' + k)) ?? d } catch { return d } }, tulis(k, v) { try { localStorage.setItem('ml-' + k, JSON.stringify(v)) } catch {} } };
const RANK = { all: 'Semua rank', epic: 'Epic', legend: 'Legend', mythic: 'Mythic', honor: 'Mythical Honor', glory: 'Mythical Glory' };
const ROLE = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'], LANE = MATERI.lane;
const isi = $('#isi'), tip = $('#tip'), dlg = $('#pilih');

/* tema */
const gelap = () => { const t = document.documentElement.dataset.tema; return t ? t === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches };
const labelTema = () => $('#tema span').textContent = gelap() ? 'Mode terang' : 'Mode gelap';
$('#tema').onclick = () => { const t = gelap() ? 'terang' : 'gelap'; document.documentElement.dataset.tema = t; try { localStorage.setItem('ml-tema', t) } catch {} labelTema() };
labelTema();

/* data */
const ambil = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r.json() };
let D, ITEM;
try { [D, ITEM] = await Promise.all([ambil('data/inti.json'), ambil('data/item.json')]) }
catch { isi.innerHTML = '<h1>Data gagal dimuat</h1><p>Periksa koneksi internet, lalu muat ulang halaman ini.</p>'; return }
const H = D.hero, bySlug = Object.fromEntries(H.map((h, i) => [h.s, (h.i = i, h)])), item = Object.fromEntries(ITEM.map(i => [i.s, i]));
$('#asal').textContent = `Statistik diukur ${new Date(D.diukur + 'T00:00').toLocaleDateString('id-ID', { dateStyle: 'long' })}, patch ${D.patch}. Diperbarui otomatis setiap minggu.${Date.now() - new Date(D.diukur) > 21 * 864e5 ? ' Data ini sudah lebih dari tiga minggu, jadi angkanya bisa berbeda dengan patch terbaru.' : ''}`;
let rank = simpan.baca('rank', 'all'); if (!RANK[rank]) rank = 'all';
const kosong = [50, 0, 0], st = (h, r = rank) => h.k[r] || kosong;
const skor = {}, tier = {};
for (const r in RANK) {
  const a = H.map(h => { const [w, p, b] = st(h, r); return [h.i, (w - 50) * p / (p + .3) + b * .06] }).sort((x, y) => y[1] - x[1]);
  skor[r] = Object.fromEntries(a);
  tier[r] = Object.fromEntries(a.map(([i], n) => [i, n < H.length * .1 ? 'S' : n < H.length * .35 ? 'A' : n < H.length * .7 ? 'B' : 'C']));
}
const T = h => `<span class="tier ${tier[rank][h.i]}" title="Tier ${tier[rank][h.i]}">${tier[rank][h.i]}</span>`;
const muka = h => `gambar/hero/${h.s}.webp`;
const lanes = h => h.l.map(l => LANE[l]).join(', ');
const pilihRank = () => `<label>Rank<select data-rank>${Object.entries(RANK).map(([k, v]) => `<option value="${k}"${k === rank ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
const opsi = (id, label, semua, o) => `<label>${label}<select id="${id}"><option value="">${semua}</option>${o.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
const barisHero = (h, kanan, sub) => `<li><a href="#/hero/${h.s}"><img src="${muka(h)}" alt="" loading="lazy" width="40" height="40"><span><strong>${esc(h.n)}</strong><small>${sub ?? lanes(h)}</small></span><span class="angka">${kanan}</span></a></li>`;

/* tooltip */
const bukaTip = (x, y, j, t) => { tip.textContent = ''; const b = document.createElement('b'); b.textContent = j; tip.append(b, t); tip.hidden = false; const w = tip.offsetWidth; tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, x + 12)) + 'px'; tip.style.top = Math.max(6, y - tip.offsetHeight - 12) + 'px' };
const tutupTip = () => tip.hidden = true;
addEventListener('scroll', tutupTip, { passive: true });

/* pemilih hero / item */
function pilih(judul, daftar, dipakai = []) {
  return new Promise(ok => {
    dlg.innerHTML = `<div class="kpl"><input type="search" placeholder="${judul}" aria-label="${judul}"><button type="button">Tutup</button></div><div class="pilihan"></div>`;
    const inp = $('input', dlg), kotak = $('.pilihan', dlg);
    const gbr = () => { const q = inp.value.toLowerCase(); const a = daftar.filter(d => !dipakai.includes(d.id) && d.n.toLowerCase().includes(q));
      kotak.innerHTML = a.map(d => `<button type="button" data-id="${d.id}"><img src="${d.g}" alt="" loading="lazy">${esc(d.n)}</button>`).join('') || '<p>Tidak ada yang cocok.</p>' };
    let hasil = null; gbr(); inp.oninput = gbr;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.pilihan button', dlg)?.click() } };
    dlg.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { hasil = b.dataset.id; dlg.close() } else if (e.target === dlg || e.target.closest('.kpl button')) dlg.close() };
    dlg.onclose = () => ok(hasil);
    dlg.showModal(); inp.focus();
  });
}
const daftarHero = H.map(h => ({ id: h.s, n: h.n, g: muka(h) }));
const itemJadi = ITEM.filter(i => i.h >= 1800 || i.s === 'sky-piercer' || (i.c === 'Movement' && i.h > 300));
const daftarItem = itemJadi.map(i => ({ id: i.s, n: i.n, g: `gambar/item/${i.s}.webp` }));

/* ---------- build menurut tipe musuh ---------- */
const cache = {}, TIPE = MATERI.tipe, SELALU = new Set(MATERI.pemulih);
let tipe = simpan.baca('tipe', 'tipis'), keSim = false; if (!TIPE[tipe]) tipe = 'tipis';
const muatHero = async s => cache[s] ??= await ambil(`data/hero/${s}.json`);
const golongan = h => SELALU.has(h.s) ? 'sustain' : h.u[0] >= 7 ? 'tebal' : h.u[0] <= 4 ? 'tipis' : '';
const pasif = k => ((item[k]?.p || '').match(/[A-Z][A-Za-z' ]{2,22}(?=:)/g) || []);
const jenisItem = (h, inti) => {
  const n = c => inti.filter(k => item[k]?.c.includes(c)).length, ada = (...a) => a.some(k => inti.includes(k)), r = h.r[0];
  if (ada('flask-of-the-oasis')) return 'penyembuh';
  if ((r === 'Tank' || r === 'Support') && n('Defense') >= 2) return 'tank';
  const sihir = h.d === 'Magic' || (h.d === 'Mixed' && n('Magic') >= n('Attack'));
  if (r === 'Fighter' || r === 'Tank') return sihir ? 'petarungSihir' : ada('corrosion-scythe', 'demon-hunter-sword', 'golden-staff') ? 'pukulan' : 'petarung';
  if (sihir) return 'sihir';
  if (ada('berserker-s-fury', 'haas-claws', 'windtalker', 'great-dragon-spear')) return 'crit';
  return ada('corrosion-scythe', 'demon-hunter-sword', 'golden-staff', 'malefic-gun') ? 'pukulan' : 'skill';
};
/* Inti = build pemenang yang tercatat. Tambahan = item penangkal, tanpa pasif bernama sama karena tidak menumpuk. */
function buildTipe(h, d, l, t) {
  const semua = (d.b[l]?.[rank] || []).filter(x => x.w >= 45); if (!semua.length) return null;
  const cocok = new Set(Object.values(MATERI.tambahan).flatMap(x => x[t]));
  const nilai = x => (x.w - 50) * x.p / (x.p + 3) + 1.5 * x.i.filter(([k]) => cocok.has(k)).length;
  const b = [...semua].sort((x, y) => nilai(y) - nilai(x))[0], g = d.pg[l]?.[rank], inti = b.i.map(([k, n]) => k || n), j = jenisItem(h, inti);
  const pakai = new Set(inti.flatMap(pasif)), isi = [...inti], plus = [];
  for (const k of [...MATERI.tambahan[j][t], ...MATERI.cadangan[j]]) { if (isi.length >= 5) break; if (!item[k] || isi.includes(k) || pasif(k).some(p => pakai.has(p))) continue; isi.push(k); plus.push(k); pasif(k).forEach(p => pakai.add(p)) }
  const sp = g?.i.find(([k]) => item[k]?.c === 'Movement') || [j === 'sihir' ? 'arcane-boots' : j === 'crit' || j === 'pukulan' ? 'swift-boots' : 'tough-boots', null];
  const atas = new Set([...semua.filter(x => x !== b).flatMap(x => x.i), ...(g?.i || [])].map(x => x[0]));
  return { b, inti, plus, sp, atas, j };
}
function pasangTipe(el, h, d, lane) {
  const ln = Object.keys(d.b); let l = ln.includes(lane) ? lane : ln[0];
  const segar = () => {
    const t = TIPE[tipe], o = buildTipe(h, d, l, tipe), contoh = H.filter(x => x !== h && golongan(x) === tipe).sort((a, b) => st(b)[1] - st(a)[1]).slice(0, 6);
    const brs = (k, ket, catatan) => `<li>${item[k] ? `<img src="gambar/item/${k}.webp" alt="" width="46" height="46" loading="lazy">` : '<span class="kos">?</span>'}<div><b>${esc(item[k]?.n || k)}</b> <span class="cap ${ket === 'Tambahan' ? 'tb' : ''}">${ket}</span><small>${esc(MATERI.alasan[k] || 'Bagian dari build pemenang hero ini.')}${catatan || ''}</small></div></li>`;
    el.innerHTML = `<div class="tab3" role="group" aria-label="Tipe musuh">${Object.entries(TIPE).map(([k, x]) => `<button type="button" data-t="${k}" aria-pressed="${k === tipe}"><svg class="ik" viewBox="0 0 24 24" aria-hidden="true">${x.ik}</svg><span>${x.n}</span></button>`).join('')}</div>
    ${ln.length > 1 ? `<div class="pil">${ln.map(x => `<button type="button" data-l="${x}" aria-pressed="${x === l}">${LANE[x]}</button>`).join('')}</div>` : ''}
    <div class="dua rapat"><section class="panel"><h3>${esc(h.n)} ${t.judul}</h3>${o ? `<p class="redup kecil">Item inti menang ${num(o.b.w)}% dan dipakai ${num(o.b.p)}% di ${LANE[l]}, ${RANK[rank]}. Beli berurutan dari atas.</p>
    <ol class="urut">${brs(o.sp[0], 'Sepatu', o.sp[1] ? ` Efek tambahan: ${esc(o.sp[1])}.` : '')}${o.inti.map(k => brs(k, 'Inti')).join('')}${o.plus.map(k => brs(k, 'Tambahan', o.atas.has(k) ? ' Juga muncul di build lain hero ini.' : '')).join('')}</ol>
    <button type="button" class="utama" data-sim>Hitung di simulator</button>` : '<p>Belum ada build yang cukup sering menang di rank ini. Coba pilih rank lain.</p>'}</section>
    <section class="panel"><h3>Kenali musuhnya</h3><p>${t.ciri}</p><ul class="wajah">${contoh.map(x => `<li><a href="#/hero/${x.s}"><img src="${muka(x)}" alt="" width="44" height="44" loading="lazy">${esc(x.n)}</a></li>`).join('')}</ul><h3>Cara bermain saat war</h3><ol>${t.war.map(x => `<li>${x}</li>`).join('')}</ol><p><b>Kesalahan umum:</b> ${t.salah}</p></section></div>
    <div class="catat"><p>Win rate hanya berlaku untuk item inti melawan semua musuh. Data per tipe musuh belum tersedia. Item tambahan adalah saran situs ini berdasarkan efek itemnya.</p></div>`;
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { tipe = b.dataset.t; simpan.tulis('tipe', tipe); segar(); $(`[data-t=${tipe}]`, el).focus({ preventScroll: true }) }
      else if (b.dataset.l) { l = b.dataset.l; segar(); $(`[data-l=${l}]`, el).focus({ preventScroll: true }) }
      else if ('sim' in b.dataset) { sim.h = h.s; sim.i = [o.sp[0], ...o.inti, ...o.plus].filter(k => item[k]).slice(0, 6); sim.t = t.uji; simpan.tulis('sim', sim); keSim = true;
        const tuju = '#/build/' + h.s; if (location.hash === tuju) rute(); else location.hash = tuju } };
  };
  segar();
}
/* tabel teks menjadi kartu di layar sempit */
const kartu = () => $$('.teks table, table.kt').forEach(t => { t.classList.add('kt'); const j = $$('thead th', t).map(x => x.textContent); $$('tbody tr', t).forEach(r => [...r.children].forEach((c, i) => c.dataset.j = j[i] || '')) });

/* ---------- beranda ---------- */
function peta(dalam) {
  const dua = p => p.flatMap(([x, y]) => [[x, y, 1], [y, x, 0]]);
  const turret = dua([[9, 74], [9, 54], [9, 34], [20, 80], [30, 70], [40, 60], [28, 91], [48, 91], [68, 91]]);
  return `<svg viewBox="0 0 100 100" role="img" aria-label="Peta Land of Dawn dengan posisi lima role">
  <rect width="100" height="100" fill="var(--tanah)"/><path d="M-4 -4L104 104" stroke="var(--sungai)" stroke-width="13"/>
  <g fill="none" stroke="var(--jalan)" stroke-width="5.5" stroke-linejoin="round"><path d="M9 91V9H91"/><path d="M9 91H91V9"/><path d="M9 91L91 9"/></g>
  ${turret.map(([x, y, k]) => `<rect x="${x - 1.5}" y="${y - 1.5}" width="3" height="3" fill="${k ? '#257de0' : '#c9383a'}"/>`).join('')}
  <circle cx="9" cy="91" r="6" fill="#257de0"/><circle cx="91" cy="9" r="6" fill="#c9383a"/>
  ${[[29, 29, 'Turtle'], [71, 71, 'Lord']].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f4c04e" stroke="#13211f" stroke-width=".6"/><text x="${x}" y="${y + 7}" fill="var(--tinta)">${n}</text>`).join('')}
  ${dalam ?? Object.keys(LANE).map(l => `<g class="unit" data-l="${l}"><circle r="4.6" fill="var(--muka)" stroke="var(--tinta)" stroke-width=".8"/><image href="gambar/lain/lane-${l.toLowerCase()}.webp" x="-3.4" y="-3.4" width="6.8" height="6.8"/></g>`).join('')}</svg>`;
}
function beranda() {
  const urut = f => [...H].sort((a, b) => f(b) - f(a)).slice(0, 5);
  isi.innerHTML = `<div class="depan"><section><h1>Paham teorinya, lalu menangkan match-nya.</h1>
  <p class="pembuka">Cerita dan tugas ${H.length} hero, win rate tiap rank, counter, build, dan latihan yang bisa langsung kamu coba di Mobile Legends.</p>
  <p><a class="tombol utama" href="#/rencana">Buat rencana match</a> <a class="tombol" style="text-decoration:none;color:inherit;display:inline-block" href="#/papan">Papan simulasi</a></p></section>
  <section class="peta" aria-label="Posisi tiap role"><div class="pil" id="fase">${MATERI.fase.map((f, i) => `<button type="button" data-f="${i}">${f.n}</button>`).join('')}</div>${peta()}
  <div class="pil" id="lane">${Object.entries(LANE).map(([k, v]) => `<button type="button" data-l="${k}">${v}</button>`).join('')}</div><p id="petunjuk" aria-live="polite"></p></section></div>
  <h2>Meta saat ini</h2><div class="saring">${pilihRank()}</div>
  <div class="tiga"><section class="panel"><h3>Skor meta tertinggi</h3><ul class="baris">${urut(h => skor[rank][h.i]).map(h => barisHero(h, T(h))).join('')}</ul></section>
  <section class="panel"><h3>Paling sering dipakai</h3><ul class="baris">${urut(h => st(h)[1]).map(h => barisHero(h, num(st(h)[1], 2) + '%', `Win rate ${num(st(h)[0])}%`)).join('')}</ul></section>
  <section class="panel"><h3>Paling sering di-ban</h3><ul class="baris">${urut(h => st(h)[2]).map(h => barisHero(h, num(st(h)[2]) + '%', `Win rate ${num(st(h)[0])}%`)).join('')}</ul></section></div>
  <p class="redup kecil">Cara menghitung skor dan tier dijelaskan di <a href="#/belajar/statistik">Membaca statistik</a>.</p>
  <h2>Belajar mulai dari mana?</h2><ul class="alur">${[['#/papan', 'Ajarkan di peta', 'Taruh hero, geser posisinya, lalu putar langkahnya.'], ['#/belajar/peta', 'Kenali posisimu', 'Tugas setiap role dan ukuran keberhasilannya.'], ['#/belajar/objektif', 'Hafalkan jadwalnya', 'Kapan Turtle, Lord, dan buff muncul.'], ['#/build', 'Pahami build', 'Fungsi tiap statistik, kapan membelinya, dan simulatornya.'], ['#/latihan', 'Praktikkan', 'Program empat minggu dan jurnal match.']].map(a => `<li><a href="${a[0]}"><b>${a[1]}</b>${a[2]}</a></li>`).join('')}</ul>`;
  let f = 0, l = simpan.baca('lane', 'Jungle');
  const segar = () => { const F = MATERI.fase[f];
    $$('.unit').forEach(u => { const [x, y] = F.pos[u.dataset.l]; u.style.transform = `translate(${x}px,${y}px) scale(${u.dataset.l === l ? 1.35 : 1})`; $('circle', u).setAttribute('fill', u.dataset.l === l ? '#f4c04e' : 'var(--muka)') });
    $$('#fase button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === f)); $$('#lane button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
    $('#petunjuk').innerHTML = `<b>${F.j}, ${LANE[l]}.</b> ${F.t[l]}` };
  $('#fase').onclick = e => { if (e.target.dataset.f) { f = +e.target.dataset.f; segar() } };
  $('#lane').onclick = e => { if (e.target.dataset.l) { l = e.target.dataset.l; simpan.tulis('lane', l); segar() } };
  segar();
}

/* ---------- daftar hero ---------- */
const saringHero = { q: '', r: '', l: '', u: 'skor' };
function halHero() {
  isi.innerHTML = `<h1>Hero</h1><div class="saring"><label>Cari nama<input type="search" id="q" value="${esc(saringHero.q)}" placeholder="Misalnya Ling"></label>${opsi('fr', 'Role', 'Semua role', ROLE.map(r => [r, r]))}${opsi('fl', 'Lane', 'Semua lane', Object.entries(LANE))}
  <label>Urutkan<select id="fu"><option value="skor">Skor meta</option><option value="n">Nama</option><option value="w">Win rate</option><option value="mudah">Paling mudah</option></select></label>${pilihRank()}</div><p class="redup" id="jml" aria-live="polite"></p><ul class="grid-hero" id="grid"></ul>`;
  $('#fr').value = saringHero.r; $('#fl').value = saringHero.l; $('#fu').value = saringHero.u;
  const segar = () => {
    Object.assign(saringHero, { q: $('#q').value, r: $('#fr').value, l: $('#fl').value, u: $('#fu').value });
    const f = { skor: (a, b) => skor[rank][b.i] - skor[rank][a.i], n: (a, b) => a.n.localeCompare(b.n), w: (a, b) => st(b)[0] - st(a)[0], mudah: (a, b) => a.u[3] - b.u[3] || skor[rank][b.i] - skor[rank][a.i] };
    const a = H.filter(h => h.n.toLowerCase().includes(saringHero.q.trim().toLowerCase()) && (!saringHero.r || h.r.includes(saringHero.r)) && (!saringHero.l || h.l.includes(saringHero.l))).sort(f[saringHero.u]);
    $('#jml').textContent = a.length ? `${a.length} hero` : 'Tidak ada hero yang cocok. Coba hapus salah satu saringan.';
    $('#grid').innerHTML = a.map(h => `<li><a href="#/hero/${h.s}"><img src="gambar/hero/${h.s}-p.webp" alt="" loading="lazy" width="240" height="264"><div><strong>${esc(h.n)} ${T(h)}</strong><small>${h.r.join(', ')}</small><small>${num(st(h)[0])}% menang</small></div></a></li>`).join('');
  };
  $$('#q,#fr,#fl,#fu').forEach(e => e.oninput = segar); segar();
}

/* ---------- grafik ---------- */
function grafikTren(el, t) {
  const v = t.w, n = v.length; if (n < 2) { el.innerHTML = '<p>Data tren belum cukup.</p>'; return }
  const W = 560, HH = 220, L = 44, R = 14, A = 16, B = 28, lo = Math.floor(Math.min(...v) - .5), hi = Math.ceil(Math.max(...v) + .5);
  const x = i => L + i * (W - L - R) / (n - 1), y = w => A + (hi - w) * (HH - A - B) / (hi - lo);
  const tgl = i => { const d = new Date(t.m + 'T00:00'); d.setDate(d.getDate() + i); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) };
  const sb = [lo, (lo + hi) / 2, hi];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${HH}" tabindex="0" role="img" aria-label="Win rate ${n} hari terakhir, dari ${num(v[0])}% ke ${num(v[n - 1])}%">${sb.map(s => `<line class="ks" x1="${L}" x2="${W - R}" y1="${y(s)}" y2="${y(s)}"/><text x="${L - 7}" y="${y(s) + 4}" text-anchor="end">${num(s, Number.isInteger(s) ? 0 : 1)}%</text>`).join('')}
  <text x="${L}" y="${HH - 6}">${tgl(0)}</text><text x="${W - R}" y="${HH - 6}" text-anchor="end">${tgl(n - 1)}</text><polyline class="garis" points="${v.map((w, i) => x(i) + ',' + y(w)).join(' ')}"/><circle class="btg" cx="${x(n - 1)}" cy="${y(v[n - 1])}" r="4.5"/><text class="lb" x="${x(n - 1) - 8}" y="${y(v[n - 1]) + (y(v[n - 1]) < 40 ? 20 : -10)}" text-anchor="end">${num(v[n - 1])}%</text><line class="ks" id="gt" y1="${A}" y2="${HH - B}" visibility="hidden" style="stroke:var(--redup)"/></svg>
  <details><summary>Lihat sebagai tabel</summary><div class="gulir"><table><thead><tr><th>Tanggal</th><th class="n">Win rate</th><th class="n">Pick</th><th class="n">Ban</th></tr></thead><tbody>${v.map((w, i) => `<tr><td>${tgl(i)}</td><td class="n">${num(w)}%</td><td class="n">${num(t.p[i], 2)}%</td><td class="n">${num(t.b[i])}%</td></tr>`).reverse().join('')}</tbody></table></div></details>`;
  const svg = $('svg', el), g = $('#gt', el); let ki = n - 1;
  const tunjuk = i => { ki = i; const b = svg.getBoundingClientRect(), s = b.width / W; g.setAttribute('x1', x(i)); g.setAttribute('x2', x(i)); g.setAttribute('visibility', 'visible'); bukaTip(b.left + x(i) * s, b.top + y(v[i]) * s, num(v[i]) + '% win rate', `${tgl(i)}, pick ${num(t.p[i], 2)}%, ban ${num(t.b[i])}%`) };
  const pergi = () => { tutupTip(); g.setAttribute('visibility', 'hidden') };
  svg.onpointermove = e => { const b = svg.getBoundingClientRect(); tunjuk(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) * W / b.width - L) / (W - L - R) * (n - 1))))) };
  svg.onpointerleave = pergi; svg.onblur = pergi;
  svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); tunjuk(Math.max(0, Math.min(n - 1, ki + d))) } };
}
const DURASI = ['10–12', '12–14', '14–16', '16–18', '18–20', '20+'];
function grafikDurasi(el, v) {
  if (!v?.length) { el.innerHTML = '<p>Data durasi belum tersedia.</p>'; return }
  const W = 560, HH = 220, A = 26, B = 28, m = Math.max(4, ...v.map(w => Math.abs(w - 50))) * 1.1, y = w => A + (50 + m - w) * (HH - A - B) / (2 * m), lb = W / v.length;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="Win rate menurut lama match: ${v.map((w, i) => DURASI[i] + ' menit ' + num(w) + '%').join(', ')}">${v.map((w, i) => { const x = i * lb + lb / 2, a = y(w), t = Math.max(2, Math.abs(a - y(50))), up = w >= 50;
    return `<rect class="btg" x="${x - 17}" y="${up ? a : y(50)}" width="34" height="${t}" rx="4"/><text class="lb" x="${x}" y="${up ? a - 7 : a + 17}" text-anchor="middle">${num(w)}%</text><text x="${x}" y="${HH - 5}" text-anchor="middle">${DURASI[i]}</text>` }).join('')}<line class="dasar" x1="0" x2="${W}" y1="${y(50)}" y2="${y(50)}"/></svg><p class="redup kecil">Lama match dalam menit. Garis putus-putus adalah 50%.</p>`;
}

/* ---------- detail hero ---------- */
async function halDetail(s) {
  const h = bySlug[s]; if (!h) return hilang();
  let d; try { d = await muatHero(s) } catch { isi.innerHTML = '<h1>Data hero gagal dimuat</h1><p>Periksa koneksi, lalu muat ulang halaman.</p>'; return }
  if (location.hash !== '#/hero/' + s) return;
  const [w, p, b] = st(h), c = d.c || [], ln = Object.keys(d.b);
  const hub = (a, k) => a[rank].length ? `<ul class="baris">${a[rank].map(([i, v]) => barisHero(H[i], `<span class="${k ?? kelas(v)}">${tanda(v)}</span>`)).join('')}</ul>` : '<p>Data belum cukup di rank ini.</p>';
  isi.innerHTML = `<p><a href="#/hero">Semua hero</a></p><div class="kepala"><img src="gambar/hero/${s}-p.webp" alt="${esc(h.n)}" width="190" height="309"><div><h1>${esc(h.n)} ${T(h)}</h1><p class="pembuka">${h.r.join(', ')} untuk ${lanes(h)}. Damage ${h.d === 'Mixed' ? 'campuran' : h.d}.</p>
  <div class="meter">${['Ketahanan', 'Serangan', 'Efek skill', 'Kesulitan'].map((n, i) => h.u[i] == null ? '' : `<span>${n}</span><i style="--n:${h.u[i]}" role="img" aria-label="${h.u[i]} dari 10"></i>`).join('')}</div></div></div>
  <div class="saring">${pilihRank()}</div><div class="ubin"><div><span>Win rate</span><b>${num(w)}%</b></div><div><span>Pick rate</span><b>${num(p, 2)}%</b><span>sekitar 1 dari ${p ? Math.max(1, Math.round(10 / p)).toLocaleString('id-ID') : '–'} match</span></div><div><span>Ban rate</span><b>${num(b)}%</b></div><div><span>Tren 30 hari</span><b class="${kelas(h.nk[rank])}">${tanda(h.nk[rank] ?? 0)}</b><span>poin win rate</span></div></div>
  ${p < .1 ? '<div class="catat"><p>Hero ini sangat jarang dipakai di rank ini. Angkanya mudah berubah, jadi jangan dijadikan patokan tunggal.</p></div>' : ''}
  <h2>Cerita dan peran</h2><p class="cerita">${esc(c[0] || 'Cerita hero ini belum ditulis.')}</p>${h.r.map(r => `<p><b>Tugas ${r}:</b> ${MATERI.peran[r] || ''}</p>`).join('')}
  ${c[1] ? `<div class="dua"><section class="panel"><h3>Cara memakai ${esc(h.n)}</h3><p>${esc(c[1])}</p></section><section class="panel"><h3>Cara melawan ${esc(h.n)}</h3><p>${esc(c[2])}</p></section></div>` : ''}
  <h2>Counter dan pasangan</h2><p class="redup">Angka menunjukkan perubahan win rate ${esc(h.n)}, dalam poin.</p><div class="tiga"><section class="panel"><h3>Unggul melawan</h3>${hub(h.lwn)}</section><section class="panel"><h3>Lemah melawan</h3>${hub(h.klh)}</section><section class="panel"><h3>Cocok bersama</h3>${hub(h.kwn)}</section></div>
  <h2>Build menurut tipe musuh</h2><p class="redup">Pilih tipe musuh yang paling banyak di tim lawan.</p><div id="tm"></div>
  <h2>Semua build yang sering menang</h2><div class="pil" id="bl">${ln.map(l => `<button type="button" data-l="${l}">${LANE[l]}</button>`).join('')}</div><div class="panel" id="bd"></div>
  <h2>Skill</h2><div class="panel">${d.sk.map((x, i) => `<div class="skill">${x.ik ? `<img src="gambar/skill/${encodeURIComponent(x.ik)}" alt="" loading="lazy">` : '<span></span>'}<div><h3>${esc(x.n)}</h3><small class="redup">${i ? i === d.sk.length - 1 ? 'Ultimate' : 'Skill ' + i : 'Pasif'}${x.cd?.length ? `, cooldown ${x.cd.map(v => num(v, v % 1 ? 1 : 0)).join('–')} detik` : ''}</small><p>${esc(x.d)}</p></div></div>`).join('')}</div>
  ${d.cb.length ? `<h2>Urutan combo</h2><div class="dua">${d.cb.map(x => `<section class="panel"><h3>${x.t === 'laning' ? 'Saat di lane' : x.t === 'teamfight' ? 'Saat war' : 'Combo'}</h3><ol>${x.l.map(n => `<li>${esc(n)}</li>`).join('')}</ol></section>`).join('')}</div>` : ''}
  <h2>Kapan ${esc(h.n)} kuat?</h2><div class="dua"><section class="panel graf"><h3>Win rate menurut lama match</h3><div id="gd"></div></section><section class="panel graf"><h3>Win rate 30 hari terakhir</h3><div id="gr"></div></section></div>
  <p><a class="tombol utama" href="#/build/${s}">Coba build ${esc(h.n)} di simulator</a></p>`;
  document.title = `${h.n}: counter, build, dan statistik | Galur Lab`;
  const du = d.du[rank]; grafikDurasi($('#gd'), du); d.tr[rank] ? grafikTren($('#gr'), d.tr[rank]) : $('#gr').innerHTML = '<p>Data tren belum tersedia.</p>';
  pasangTipe($('#tm'), h, d);
  let l = ln[0];
  const kunci = n => n.toLowerCase().replace(/'/g, '').replace(/[^a-z]+/g, '-');
  const satu = (x, j) => `<div class="build"><h3>${j}</h3><ul class="items">${x.i.map(([k, n]) => { const o = item[k]; return `<li>${o ? `<img src="gambar/item/${k}.webp" alt="" loading="lazy" title="${esc(o.n)}">` : '<span class="kos">?</span>'}${esc(o ? o.n : n)}${o && n ? ` <span class="redup">(${esc(n)})</span>` : ''}</li>` }).join('')}</ul>
    <div class="lencana">${x.e ? `<span>${x.e.toLowerCase() === 'all' ? '' : `<img src="gambar/lain/${kunci(x.e)}-emblem.webp" alt="">`}Emblem ${x.e.toLowerCase() === 'all' ? 'umum' : esc(x.e)}</span>` : ''}${x.t.map(t => `<span><img src="gambar/lain/${kunci(t)}.webp" alt="">${esc(t)}</span>`).join('')}${x.s ? `<span><img src="gambar/lain/spell-${kunci(x.s)}.webp" alt="">Spell ${esc(x.s)}</span>` : ''}</div></div>`;
  const segar = () => { $$('#bl button').forEach(e => e.setAttribute('aria-pressed', e.dataset.l === l)); const a = (d.b[l]?.[rank] || []).filter(x => x.w >= 45), g = d.pg[l]?.[rank];
    $('#bd').innerHTML = (a.map((x, i) => satu(x, `Pilihan ${i + 1}: menang ${num(x.w)}%, dipakai ${num(x.p)}%`)).join('') + (g ? satu(g, 'Build lengkap dari pemain peringkat atas') + (g.x ? `<p class="redup kecil">${g.x} item di build aslinya sudah tidak ada di game, jadi tidak ditampilkan. Isi slotnya sesuai tipe musuh di atas.</p>` : '') : '')) || '<p>Belum ada data build di rank ini.</p>' };
  $('#bl').onclick = e => { if (e.target.dataset.l) { l = e.target.dataset.l; segar() } }; segar();
  $$('.lencana img').forEach(i => i.onerror = () => i.remove());
}

/* ---------- statistik ---------- */
const ss = { r: '', l: '', k: 'skor', a: -1 };
function halStatistik() {
  isi.innerHTML = `<h1>Statistik hero</h1><p class="pembuka">Bandingkan win rate, pick rate, dan ban rate. Belum terbiasa? Baca dulu <a href="#/belajar/statistik">cara membaca statistik</a>.</p>
  <div class="saring">${pilihRank()}${opsi('fr', 'Role', 'Semua role', ROLE.map(r => [r, r]))}${opsi('fl', 'Lane', 'Semua lane', Object.entries(LANE))}</div>
  <section class="panel graf"><h3>Win rate dan pick rate</h3><p class="redup kecil">Kanan berarti populer, atas berarti sering menang. Arahkan atau sentuh titik untuk melihat hero.</p><div id="sb"></div></section><div class="dua" id="nt"></div><h2>Tabel lengkap</h2><div class="gulir" id="tb"></div>`;
  $('#fr').value = ss.r; $('#fl').value = ss.l;
  const kol = { n: ['Hero', h => h.n], skor: ['Tier', h => skor[rank][h.i]], w: ['Win', h => st(h)[0]], p: ['Pick', h => st(h)[1]], b: ['Ban', h => st(h)[2]], t: ['Tren 30 hari', h => h.nk[rank] ?? 0] };
  const segar = () => {
    ss.r = $('#fr').value; ss.l = $('#fl').value;
    const a = H.filter(h => h.k[rank] && (!ss.r || h.r.includes(ss.r)) && (!ss.l || h.l.includes(ss.l)));
    sebar($('#sb'), a);
    const nt = [...a].sort((x, y) => (y.nk[rank] ?? 0) - (x.nk[rank] ?? 0)), brs = x => x.map(h => barisHero(h, `<span class="${kelas(h.nk[rank])}">${tanda(h.nk[rank] ?? 0)}</span>`, `Win rate sekarang ${num(st(h)[0])}%`)).join('');
    $('#nt').innerHTML = a.length ? `<section class="panel"><h3>Sedang naik</h3><ul class="baris">${brs(nt.slice(0, 5))}</ul></section><section class="panel"><h3>Sedang turun</h3><ul class="baris">${brs(nt.slice(-5).reverse())}</ul></section>` : '';
    const f = kol[ss.k][1]; a.sort((x, y) => (ss.k === 'n' ? f(x).localeCompare(f(y)) : f(x) - f(y)) * ss.a);
    $('#tb').innerHTML = a.length ? `<table><thead><tr>${Object.entries(kol).map(([k, [n]]) => `<th class="${k === 'n' || k === 'skor' ? '' : 'n'}" ${ss.k === k ? `aria-sort="${ss.a > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-k="${k}">${n}${ss.k === k ? ss.a > 0 ? ' ▲' : ' ▼' : ''}</button></th>`).join('')}<th class="sembunyi">Role</th></tr></thead><tbody>${a.map(h => { const [w, p, b] = st(h); return `<tr><td><a class="h" href="#/hero/${h.s}"><img src="${muka(h)}" alt="" loading="lazy" width="32" height="32">${esc(h.n)}</a></td><td>${T(h)}</td><td class="n">${num(w)}%</td><td class="n">${num(p, 2)}%</td><td class="n">${num(b)}%</td><td class="n ${kelas(h.nk[rank])}">${tanda(h.nk[rank] ?? 0)}</td><td class="sembunyi">${h.r.join(', ')}</td></tr>` }).join('')}</tbody></table>` : '<p style="padding:0 16px">Tidak ada hero dengan role dan lane itu.</p>';
  };
  $('#tb').onclick = e => { const k = e.target.dataset?.k; if (!k) return; ss.a = ss.k === k ? -ss.a : k === 'n' ? 1 : -1; ss.k = k; segar(); $(`#tb [data-k=${k}]`).focus() };
  $('#fr').oninput = $('#fl').oninput = segar; segar();
}
function sebar(el, a) {
  if (!a.length) { el.innerHTML = ''; return }
  const kc = innerWidth < 720, W = kc ? 420 : 1000, HH = kc ? 400 : 460, L = 42, R = 14, A = 14, B = 40;
  const ps = a.map(h => Math.max(.01, st(h)[1])), ws = a.map(h => st(h)[0]), x0 = Math.log(Math.min(...ps) * .85), x1 = Math.log(Math.max(...ps) * 1.2), y0 = Math.floor(Math.min(...ws, 49) - .5), y1 = Math.ceil(Math.max(...ws, 51) + .5);
  const x = p => L + (Math.log(Math.max(.01, p)) - x0) / (x1 - x0) * (W - L - R), y = w => A + (y1 - w) / (y1 - y0) * (HH - A - B);
  const st2 = Math.max(1, Math.ceil((y1 - y0) / 7)), yt = []; for (let v = 50 - Math.floor((50 - y0) / st2) * st2; v <= y1; v += st2) yt.push(v);
  const xt = [.01, .02, .05, .1, .2, .5, 1, 2, 4].filter(v => Math.log(v) >= x0 && Math.log(v) <= x1);
  const pt = a.map(h => ({ h, x: x(st(h)[1]), y: y(st(h)[0]) }));
  const label = [], taruh = (q) => { const w = q.h.n.length * 6.6 + 8, kiri = q.x + w + 10 > W - R, k = { x: kiri ? q.x - w - 6 : q.x + 7, y: q.y - 7, w, h: 14 }; if (label.some(l => k.x < l.x + l.w && l.x < k.x + k.w && k.y < l.y + l.h && l.y < k.y + k.h) || pt.some(o => o !== q && o.x > k.x - 4 && o.x < k.x + k.w + 4 && o.y > k.y - 4 && o.y < k.y + k.h + 4)) return; label.push({ ...k, n: q.h.n, kiri, ax: kiri ? q.x - 9 : q.x + 9, ay: q.y + 4 }) };
  const pt2 = [...pt].sort((p, q) => Math.hypot((q.x - W / 2) / W, (q.y - HH / 2) / HH) - Math.hypot((p.x - W / 2) / W, (p.y - HH / 2) / HH)); pt2.slice(0, 40).forEach(q => label.length < (kc ? 9 : 18) && taruh(q));
  el.innerHTML = `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="Sebaran ${a.length} hero menurut pick rate dan win rate. Angka lengkap ada di tabel di bawah.">${yt.map(v => `<line class="${v === 50 ? 'dasar' : 'ks'}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}${xt.map(v => `<text x="${L + (Math.log(v) - x0) / (x1 - x0) * (W - L - R)}" y="${HH - 22}" text-anchor="middle">${String(v).replace('.', ',')}%</text>`).join('')}<text x="${(W + L) / 2}" y="${HH - 5}" text-anchor="middle">Pick rate (skala logaritma)</text>${pt.map((q, i) => `<circle class="ttk" data-i="${i}" cx="${q.x}" cy="${q.y}" r="5"/>`).join('')}${label.map(l => `<text class="lb" x="${l.ax}" y="${l.ay}" text-anchor="${l.kiri ? 'end' : 'start'}">${esc(l.n)}</text>`).join('')}</svg>`;
  const svg = $('svg', el); let on;
  const cari = e => { const b = svg.getBoundingClientRect(), k = W / b.width, mx = (e.clientX - b.left) * k, my = (e.clientY - b.top) * k; let m, j = 40 * k; pt.forEach((q, i) => { const d = Math.hypot(q.x - mx, q.y - my); if (d < j) { j = d; m = i } }); return m };
  const mati = () => { on?.classList.remove('on'); on = null; tutupTip(); svg.style.cursor = '' };
  svg.onpointermove = svg.onpointerdown = e => { const i = cari(e); mati(); if (i == null) return; on = $(`[data-i="${i}"]`, svg); on.classList.add('on'); svg.style.cursor = 'pointer'; const h = pt[i].h, [w, p, b] = st(h); bukaTip(e.clientX, e.clientY, h.n, `Win ${num(w)}%, pick ${num(p, 2)}%, ban ${num(b)}%`) };
  svg.onpointerleave = e => e.pointerType === 'mouse' && mati();
  svg.onclick = e => { const i = cari(e); if (i != null && e.pointerType === 'mouse') { mati(); location.hash = '#/hero/' + pt[i].h.s } };
}

/* ---------- draft ---------- */
const dr = simpan.baca('draft', { m: [], t: [], l: '' });
dr.m = dr.m.filter(s => bySlug[s]); dr.t = dr.t.filter(s => bySlug[s]);
/* keunggulan a atas b: gabungkan data dari kedua sisi, ambil yang paling kuat */
function unggul(a, b) {
  const cari = (l, i) => l[rank].find(x => x[0] === i)?.[1], v = [cari(a.lwn, b.i), cari(a.klh, b.i), -cari(b.lwn, a.i), -cari(b.klh, a.i)].filter(Number.isFinite);
  return v.sort((x, y) => Math.abs(y) - Math.abs(x))[0] ?? 0;
}
const serasi = (a, b) => Math.max(0, a.kwn[rank].find(x => x[0] === b.i)?.[1] ?? 0, b.kwn[rank].find(x => x[0] === a.i)?.[1] ?? 0);
function halDraft() {
  const slot = (k, n) => `<div class="slot">${Array.from({ length: n }, (_, i) => { const h = bySlug[dr[k][i]]; return h ? `<button type="button" data-k="${k}" data-x="${i}" aria-label="Hapus ${esc(h.n)}"><img src="${muka(h)}" alt="">${esc(h.n)}</button>` : `<button type="button" data-k="${k}" aria-label="Tambah hero"><span class="plus">+</span>Tambah</button>` }).join('')}</div>`;
  isi.innerHTML = `<h1>Alat bantu draft</h1>${pindah('draft')}<p class="pembuka">Masukkan hero musuh dan timmu. Rekomendasi muncul beserta alasannya, supaya kamu belajar polanya.</p>
  <div class="dua"><section class="panel lawan"><h3>Tim musuh</h3>${slot('m', 5)}</section><section class="panel kawan"><h3>Timmu, tanpa dirimu</h3>${slot('t', 4)}</section></div>
  <div class="saring">${opsi('dl', 'Posisimu', 'Semua lane', Object.entries(LANE))}${pilihRank()}<button type="button" id="ks">Kosongkan</button></div><div class="dua"><section class="panel"><h3>Rekomendasi pick</h3><div id="rk"></div></section><section class="panel"><h3>Periksa komposisi</h3><div id="kp"></div></section></div>`;
  $('#dl').value = dr.l;
  const musuh = dr.m.map(s => bySlug[s]), tim = dr.t.map(s => bySlug[s]);
  const hitung = () => {
    dr.l = $('#dl').value; simpan.tulis('draft', dr);
    if (!musuh.length && !tim.length) { $('#rk').innerHTML = '<p>Tambahkan minimal satu hero untuk melihat rekomendasi.</p>'; $('#kp').innerHTML = '<p>Tambahkan hero timmu untuk memeriksa keseimbangannya.</p>'; return }
    const a = H.filter(h => !dr.m.includes(h.s) && !dr.t.includes(h.s) && (!dr.l || h.l.includes(dr.l))).map(h => {
      const u = musuh.map(m => [m, unggul(h, m)]).filter(x => x[1]), c = tim.map(t => [t, serasi(h, t)]).filter(x => x[1]), [w, p] = st(h);
      return { h, u, c, v: u.reduce((s, x) => s + x[1], 0) + c.reduce((s, x) => s + x[1], 0) * .7 + (w - 50) * p / (p + .3) * .5 } }).filter(x => x.u.some(y => y[1] > 0) || x.c.length).sort((x, y) => y.v - x.v).slice(0, 8);
    $('#rk').innerHTML = a.length ? `<ul class="baris">${a.map(({ h, u, c, v }) => barisHero(h, `<span class="${kelas(v)}">${tanda(v)}</span>`, [...u.sort((x, y) => y[1] - x[1]).map(x => `<span class="${kelas(x[1])}">${x[1] > 0 ? 'unggul' : 'lemah'} lawan ${esc(x[0].n)} ${tanda(x[1])}</span>`), ...c.map(x => `cocok dengan ${esc(x[0].n)} ${tanda(x[1])}`)].join(', '))).join('')}</ul><p class="redup kecil">Skor = selisih melawan musuh + 0,7 × kecocokan + setengah kekuatan umum. Data hanya memuat enam relasi terkuat tiap hero, jadi hero yang tidak muncul belum tentu buruk.</p>` : '<p>Belum ada relasi kuat yang tercatat untuk kombinasi ini. Coba lane atau rank lain.</p>';
    const cek = []; const fisik = tim.filter(h => h.d === 'Physical').length, sihir = tim.filter(h => h.d !== 'Physical').length;
    if (tim.length) {
      const depan = tim.some(h => h.r.includes('Tank') || h.u[0] >= 7);
      cek.push([fisik && sihir, fisik && sihir ? 'Jenis damage sudah bervariasi.' : `Semua damage ${sihir ? 'Magic' : 'Physical'}. Pilih hero dengan damage ${sihir ? 'Physical' : 'Magic'}.`], [depan, depan ? 'Sudah ada garis depan.' : 'Belum ada garis depan. Pertimbangkan Tank atau Fighter tebal.']);
      if (dr.t.length === 4) { const ada = new Set(tim.flatMap(h => h.l)), kr = Object.keys(LANE).filter(l => !ada.has(l)); cek.push([kr.length <= 1, kr.length > 1 ? `Tidak ada yang terbiasa di ${kr.map(l => LANE[l]).join(' dan ')}.` : kr.length ? `Posisi yang tersisa: ${LANE[kr[0]]}.` : 'Semua lane bisa diisi.']) }
    }
    if (musuh.length) { const f = musuh.filter(h => h.d === 'Physical').length; cek.push([true, `Musuh: ${f} Physical dan ${musuh.length - f} Magic atau campuran. ${f > musuh.length / 2 ? 'Utamakan Physical Defense.' : f < musuh.length / 2 ? 'Utamakan Magic Defense.' : 'Pertahanan perlu seimbang.'}`]) }
    const hit = Object.keys(TIPE).reverse().map(k => [k, musuh.filter(h => golongan(h) === k).length]).sort((a, b) => b[1] - a[1])[0], saranTipe = hit[1] ? `<p>Tipe musuh terbanyak: <b>${TIPE[hit[0]].n.toLowerCase()}</b> (${hit[1]} hero).</p><p><a class="tombol utama" data-bt="${hit[0]}" href="#/build">Lihat build penangkalnya</a></p>` : '';
    $('#kp').innerHTML = `<ul>${cek.map(([k, t]) => `<li><b class="${k ? 'baik' : 'buruk'}">${k ? 'Aman:' : 'Perhatikan:'}</b> ${esc(t)}</li>`).join('')}</ul>${saranTipe}`;
    $('[data-bt]')?.addEventListener('click', e => { tipe = e.currentTarget.dataset.bt; simpan.tulis('tipe', tipe) });
  };
  $('#dl').oninput = hitung; $('#ks').onclick = () => { dr.m = []; dr.t = []; simpan.tulis('draft', dr); halDraft() };
  $$('.slot').forEach(e => e.onclick = async ev => { const b = ev.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (b.dataset.x) dr[k].splice(+b.dataset.x, 1); else { const p = await pilih('Cari hero', daftarHero, [...dr.m, ...dr.t]); if (!p) return; dr[k].push(p) }
    simpan.tulis('draft', dr); halDraft() });
  hitung();
}

/* ---------- rencana match ---------- */
const pindah = a => `<div class="pil dwi">${[['draft', 'Cari pick'], ['rencana', 'Rencana'], ['papan', 'Simulasi']].map(([k, n]) => `<a href="#/${k}" ${k === a ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
const rc = simpan.baca('rencana', { h: '', l: '' }); if (!bySlug[rc.h]) rc.h = '';
const LIFEBANE = ['sea-halberd', 'dominance-ice', 'glowing-wand'];
async function halRencana() {
  const h = bySlug[rc.h], musuh = dr.m.map(s => bySlug[s]).filter(m => m !== h), n = Object.fromEntries(Object.keys(TIPE).map(k => [k, musuh.filter(m => golongan(m) === k).length]));
  const tombol = (x, a) => x ? `<button type="button" data-${a} aria-label="Ganti ${esc(x.n)}"><img src="${muka(x)}" alt="">${esc(x.n)}</button>` : `<button type="button" data-${a} aria-label="Tambah hero"><span class="plus">+</span>Tambah</button>`;
  isi.innerHTML = `<h1>Rencana match</h1>${pindah('rencana')}<p class="pembuka">Isi hero-mu dan hero musuh setelah draft selesai. Baca hasilnya saat loading.</p>
  <div class="dua isi-rc"><section class="panel kawan"><h3>Hero-mu</h3><div class="slot satu">${tombol(h, 'aku')}</div><div class="pil" id="rl"></div></section><section class="panel lawan"><h3>Tim musuh</h3><div class="slot">${Array.from({ length: 5 }, (_, i) => musuh[i] ? tombol(musuh[i], `m="${musuh[i].s}"`) : tombol(null, 'm=""')).join('')}</div></section></div>
  <div class="saring">${pilihRank()}<button type="button" id="ks">Musuh baru</button></div><div id="ro"></div>`;
  isi.querySelector('.isi-rc').onclick = async e => { const b = e.target.closest('button'); if (!b || b.dataset.l) return;
    if ('aku' in b.dataset) { const p = await pilih('Cari hero-mu', daftarHero, dr.m); if (!p) return; rc.h = p; rc.l = '' }
    else if (b.dataset.m) dr.m = dr.m.filter(s => s !== b.dataset.m);
    else { const p = await pilih('Cari hero musuh', daftarHero, [...dr.m, rc.h]); if (!p) return; dr.m = [...musuh.map(m => m.s), p]; dr.t = dr.t.filter(s => s !== p) }
    simpan.tulis('rencana', rc); simpan.tulis('draft', dr); const y = scrollY; await halRencana(); scrollTo(0, y) };
  $('#ks').onclick = () => { dr.m = []; simpan.tulis('draft', dr); halRencana() };
  const ro = $('#ro');
  if (!h || !musuh.length) { ro.innerHTML = `<p class="muat">${h ? 'Tambahkan minimal satu hero musuh.' : 'Pilih hero-mu untuk memulai.'}</p>`; return }
  ro.innerHTML = '<p class="muat">Menyusun rencana…</p>';
  let d, dm; try { [d, ...dm] = await Promise.all([h, ...musuh].map(x => muatHero(x.s))) } catch { if (ro.isConnected) ro.innerHTML = '<p>Data hero gagal dimuat. Periksa koneksi, lalu coba lagi.</p>'; return }
  if (!ro.isConnected) return;
  const ln = Object.keys(d.b); if (!ln.includes(rc.l)) rc.l = ln[0];
  $('#rl').innerHTML = ln.map(x => `<button type="button" data-l="${x}" aria-pressed="${x === rc.l}">${LANE[x]}</button>`).join('');
  $('#rl').onclick = e => { if (e.target.dataset.l) { rc.l = e.target.dataset.l; simpan.tulis('rencana', rc); const y = scrollY; halRencana().then(() => scrollTo(0, y)) } };
  /* ancaman: relasi langsung dulu, lalu kekuatan umum hero itu */
  const a = musuh.map((m, i) => ({ m, d: dm[i], v: unggul(h, m) })), bahaya = [...a].sort((x, y) => (x.v - skor[rank][x.m.i] * .3) - (y.v - skor[rank][y.m.i] * .3)).slice(0, 2);
  const nilai = x => x.m.u[1] - x.m.u[0] + x.v * .6, sasaran = [...a].sort((x, y) => nilai(y) - nilai(x))[0], tembok = [...a].sort((x, y) => y.m.u[0] - x.m.u[0])[0];
  const depan = h.r[0] === 'Tank' || h.r[0] === 'Support', jarak = h.r[0] === 'Marksman' || h.r[0] === 'Mage';
  const t = Object.keys(TIPE).reverse().sort((x, y) => n[y] - n[x])[0], tp = n[t] ? t : 'tebal', o = buildTipe(h, d, rc.l, tp);
  const fisik = musuh.filter(m => m.d === 'Physical').length, sihir = musuh.length - fisik;
  if (o && /^(tough|warrior)-boots$/.test(o.sp[0]) && fisik !== sihir) { const s = fisik > sihir ? 'warrior-boots' : 'tough-boots'; if (s !== o.sp[0]) o.sp = [s, o.sp[1]] }
  const semua = o ? [[o.sp[0], 'Sepatu'], ...o.inti.map(k => [k, 'Inti']), ...o.plus.map(k => [k, 'Tambahan'])] : [], anti = semua.some(([k]) => LIFEBANE.includes(k));
  const pulih = musuh.filter(m => SELALU.has(m.s));
  const du = d.du[rank], du0 = v => v?.[0], du1 = v => v?.[v.length - 1], beda = v => du1(v) - du0(v), dn = dm.map(x => x.du[rank]).filter(x => x?.length), bm = dn.length ? dn.reduce((s, v) => s + beda(v), 0) / dn.length : 0;
  const tempo = !du?.length ? null : beda(du) - bm > 3 ? ['Main sabar', 'Hero-mu menguat lebih banyak daripada musuh kalau match berjalan lama. Hindari war yang tidak perlu di awal.'] : beda(du) - bm < -3 ? ['Main cepat', 'Musuh menguat lebih banyak daripada hero-mu kalau match berjalan lama. Ambil Turtle dan turret selagi unggul.'] : ['Tempo seimbang', 'Hero-mu dan musuh menguat dengan laju yang mirip. Objektif yang menentukan, bukan lama match.'];
  const cb = d.cb.find(x => x.t === 'teamfight') || d.cb[0], tot = a.reduce((s, x) => s + x.v, 0);
  const kartuM = x => `<li><a href="#/hero/${x.m.s}"><img src="${muka(x.m)}" alt="" width="46" height="46"></a><div><b>${esc(x.m.n)}</b> <span class="angka ${kelas(x.v)}">${x.v ? tanda(x.v) : ''}</span><small>${esc(x.d.c?.[2] || 'Jaga jarak dan pelajari skill utamanya.')}</small></div></li>`;
  ro.innerHTML = `<div class="ringkas"><div><span>Relasi dengan musuh</span><b class="${kelas(tot)}">${tot ? tanda(tot) : 'Netral'}</b><small>${tot > 2 ? 'Matchup menguntungkan.' : tot < -2 ? 'Matchup sulit. Bermain bersama tim.' : 'Tidak ada pihak yang jelas unggul.'}</small></div><div><span>Target utama</span><b>${esc(sasaran.m.n)}</b><small>${depan ? 'Tandai untuk core-mu, lalu kunci dengan CC.' : jarak ? 'Serang saat ia masuk jangkauan aman.' : 'Masuk setelah skill kaburnya terpakai.'}</small></div><div><span>Tempo</span><b>${tempo ? tempo[0] : 'Belum ada data'}</b><small>${tempo ? `Win rate ${num(du0(du))}% di match ${DURASI[0]} menit, ${num(du1(du))}% di ${DURASI[du.length - 1]} menit.` : ''}</small></div></div>
  <div class="dua"><section class="panel"><h3>Paling berbahaya bagimu</h3><ol class="urut">${bahaya.map(kartuM).join('')}</ol>${musuh.length > 1 && tembok.m !== sasaran.m ? `<p><b>Jangan habiskan skill untuk ${esc(tembok.m.n)}.</b> Dia yang paling tebal di tim musuh.</p>` : ''}</section>
  <section class="panel"><h3>Cara bermain ${esc(h.n)}</h3><p>${esc(d.c?.[1] || MATERI.peran[h.r[0]])}</p>${cb ? `<p><b>Combo war:</b> ${cb.l.map(esc).join(' → ')}</p>` : ''}${tempo ? `<p>${tempo[1]}</p>` : ''}</section></div>
  <section class="panel rcb"><h3>Build: ${TIPE[tp].judul.replace('melawan ', 'lawan ')}</h3>${o ? `<p class="redup kecil">Item inti menang ${num(o.b.w)}% melawan semua musuh. Tambahan adalah saran situs ini. Musuh: ${fisik} Physical, ${sihir} Magic atau campuran.</p><ul class="items enam">${semua.map(([k, j]) => `<li>${item[k] ? `<img src="gambar/item/${k}.webp" alt="" title="${esc(MATERI.alasan[k] || '')}">` : '<span class="kos">?</span>'}${esc(item[k]?.n || k)}<span class="cap ${j === 'Tambahan' ? 'tb' : ''}">${j}</span></li>`).join('')}</ul>${pulih.length ? `<p>${anti ? `<b>Anti-heal sudah ada</b> untuk melawan ${pulih.map(m => esc(m.n)).join(', ')}.` : `<b>Tim perlu satu anti-heal</b> untuk melawan ${pulih.map(m => esc(m.n)).join(', ')}, misalnya ${h.d === 'Magic' ? 'Glowing Wand' : depan ? 'Dominance Ice' : 'Sea Halberd'}.`}</p>` : ''}<button type="button" class="utama" id="rs">Hitung di simulator</button> <button type="button" id="rp">Simulasikan di peta</button>` : '<p>Belum ada build yang cukup sering menang di rank ini. Coba pilih rank lain.</p>'}</section>
  <h2>Target per menit di ${LANE[rc.l]}</h2><ol class="waktu">${MATERI.fase.map(f => `<li><b>${f.n}</b><span><strong>${f.j}</strong>${f.t[rc.l]}</span></li>`).join('')}</ol>
  <p class="redup kecil">Angka relasi adalah perubahan win rate ${esc(h.n)} dalam poin, hanya dari maksimal enam relasi terkuat tiap hero. Urutan ancaman dan target memakai rumus situs ini, jadi sesuaikan dengan siapa yang sedang unggul di match-mu.</p>`;
  if (o) $('#rp').onclick = () => { pp ??= bersihPapan(simpan.baca('papan', null)); if (pp.u.length) urung.push(JSON.stringify(pp));
    const P = MATERI.fase[0].pos, sisa = new Set(Object.keys(P)), merah = musuh.map(m => { const l = m.l.find(x => sisa.has(x)) || [...sisa][0]; sisa.delete(l); return [P[l][1], P[l][0]] });
    pp = bersihPapan({ u: ['b.' + h.s, ...musuh.map(m => 'm.' + m.s)], f: [{ p: [P[rc.l], ...merah], g: [], n: '' }] }); simpan.tulis('papan', pp); location.hash = '#/papan' };
  if (o) $('#rs').onclick = () => { sim.h = h.s; sim.i = semua.map(x => x[0]).filter(k => item[k]).slice(0, 6); sim.t = TIPE[tp].uji; simpan.tulis('sim', sim); tipe = tp; simpan.tulis('tipe', tp); keSim = true; location.hash = '#/build/' + h.s };
}

/* ---------- papan simulasi ---------- */
const WARNA = { e: '#f4c04e', b: '#4c9bf0', m: '#e8585a' }, MAKS = 12;
const bulat = v => Math.round(Math.min(98, Math.max(2, v)) * 10) / 10;
/* data dari tautan atau penyimpanan selalu dibersihkan: hero harus dikenal, angka dibatasi */
function bersihPapan(o) {
  const u = [], idx = [], ada = new Set(), n = { b: 0, m: 0 }, ttk = a => Array.isArray(a) && Number.isFinite(a[0]) && Number.isFinite(a[1]) ? [bulat(a[0]), bulat(a[1])] : null;
  (Array.isArray(o?.u) ? o.u : []).forEach((x, i) => { const [t, s] = String(x).split('.'); if ((t === 'b' || t === 'm') && bySlug[s] && !ada.has(s) && n[t] < 5) { ada.add(s); n[t]++; u.push(t + '.' + s); idx.push(i) } });
  const f = (Array.isArray(o?.f) ? o.f : []).slice(0, MAKS).map(x => ({ p: idx.map(i => ttk(x?.p?.[i]) || [50, 50]), g: (Array.isArray(x?.g) ? x.g : []).filter(Array.isArray).slice(0, 40).flatMap(([j, w, a, z]) => (j === 'p' || j === 'a') && WARNA[w] && ttk(a) && ttk(z) ? [[j, w, ttk(a), ttk(z)]] : []), n: String(x?.n ?? '').slice(0, 200) }));
  return { u, f: f.length ? f : [{ p: idx.map(() => [50, 50]), g: [], n: '' }] };
}
const kodePapan = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const bacaKode = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
let pp = null, putar = 0; const urung = [];
function halPapan(kode) {
  clearInterval(putar); putar = 0;
  pp ??= bersihPapan(simpan.baca('papan', null));
  let pesan = '';
  if (kode) { try { const o = bersihPapan(bacaKode(kode)); if (pp.u.length) urung.push(JSON.stringify(pp)); pp = o; simpan.tulis('papan', pp); pesan = urung.length ? 'Papan dari tautan dibuka. Tekan Urungkan untuk kembali ke papanmu.' : 'Papan dari tautan dibuka.' } catch { pesan = 'Tautan papan ini rusak atau terpotong.' } history.replaceState(null, '', '#/papan') }
  let i = 0, alat = 'geser', warna = 'e', pilihan = null;
  isi.innerHTML = `<h1>Papan simulasi</h1>${pindah('papan')}<p class="pembuka">Taruh hero di peta, geser posisinya, lalu simpan sebagai langkah. Putar semua langkah untuk menjelaskan rotasi atau war.</p>
  <div class="papan"><section>
    <div class="alat"><div class="pil" id="pa" role="group" aria-label="Alat">${[['geser', 'Geser'], ['p', 'Panah'], ['a', 'Area']].map(([k, n]) => `<button type="button" data-a="${k}">${n}</button>`).join('')}</div><div class="warna" id="pw" role="group" aria-label="Warna gambar">${[['e', 'Kuning'], ['b', 'Biru'], ['m', 'Merah']].map(([k, n]) => `<button type="button" data-w="${k}" aria-label="${n}" style="--w:${WARNA[k]}"></button>`).join('')}</div><button type="button" id="pu">Urungkan</button></div>
    <div class="peta lapangan">${peta('<g id="pg0"></g><g id="pg2"></g><g id="pg1"></g>')}</div>
    <div class="langkah"><button type="button" class="utama" id="pp"></button><div class="pil" id="pl" role="group" aria-label="Langkah"></div></div>
    <label class="catatan"><span>Catatan <b id="pn"></b></span><textarea id="pc" rows="2" maxlength="200" placeholder="Misalnya: roamer buka vision dulu, jungler menunggu di belakang"></textarea></label>
  </section><section>
    <p id="ps" class="redup" role="status"></p>
    <div class="panel kawan"><h3>Tim biru</h3><div class="slot" data-t="b"></div></div><div class="panel lawan"><h3>Tim merah</h3><div class="slot" data-t="m"></div></div>
    <p class="redup kecil">Ketuk hero di daftar untuk menghapusnya dari peta.</p>
    <h3>Mulai dari contoh</h3><div class="pil" id="pk">${MATERI.papan.map((x, k) => `<button type="button" data-k="${k}">${x.n}</button>`).join('')}</div>
    <div class="pil"><button type="button" class="utama" id="pb">Bagikan papan</button><button type="button" id="ph">Hapus gambar</button><button type="button" id="px">Kosongkan papan</button></div>
  </section></div>`;
  const svg = $('.lapangan svg'), kabar = t => $('#ps').textContent = t; kabar(pesan);
  svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Peta. Geser hero, atau pilih hero lalu gunakan tombol panah di keyboard.');
  svg.insertAdjacentHTML('afterbegin', `<defs><clipPath id="bdr"><circle r="4.2"/></clipPath>${Object.entries(WARNA).map(([k, w]) => `<marker id="uj-${k}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${w}"/></marker>`).join('')}</defs>`);
  const G = ['#pg0', '#pg1', '#pg2'].map(x => $(x)), rekam = () => { urung.push(JSON.stringify(pp)); if (urung.length > 40) urung.shift(); $('#pu').disabled = false }, tulis = () => simpan.tulis('papan', pp);
  const bentuk = ([j, w, a, z]) => j === 'p' ? `<path d="M${a}L${z}" stroke="${WARNA[w]}" stroke-width="1.5" stroke-linecap="round" fill="none" marker-end="url(#uj-${w})"/>` : `<circle cx="${a[0]}" cy="${a[1]}" r="${Math.max(3, Math.hypot(z[0] - a[0], z[1] - a[1]))}" fill="${WARNA[w]}" fill-opacity=".22" stroke="${WARNA[w]}" stroke-width=".8"/>`;
  const gambar = sementara => { G[1].innerHTML = [...pp.f[i].g, ...(sementara ? [sementara] : [])].map(bentuk).join('') };
  const jejak = () => { const s = pp.f[i - 1]; G[0].innerHTML = s ? pp.u.map((x, k) => { const a = s.p[k], z = pp.f[i].p[k]; return Math.hypot(a[0] - z[0], a[1] - z[1]) > 3 ? `<path d="M${a}L${z}" stroke="${WARNA[x[0]]}" stroke-width=".9" stroke-dasharray="1.6 1.6" stroke-opacity=".85"/><circle cx="${a[0]}" cy="${a[1]}" r="1.3" fill="${WARNA[x[0]]}"/>` : '' }).join('') : '' };
  const taruh = () => $$('.pion', svg).forEach((e, k) => { const [x, y] = pp.f[i].p[k]; e.style.transform = `translate(${x}px,${y}px)`; e.classList.toggle('on', pilihan === pp.u[k]) });
  const pion = () => { G[2].innerHTML = pp.u.map((x, k) => { const [t, s] = x.split('.'), h = bySlug[s]; return `<g class="pion" data-i="${k}" tabindex="0" role="button" aria-label="${esc(h.n)}, tim ${t === 'b' ? 'biru' : 'merah'}"><circle r="6.2" fill="transparent"/><circle class="cc" r="4.9" fill="${t === 'b' ? '#257de0' : '#c9383a'}"/><image href="${muka(h)}" x="-4.2" y="-4.2" width="8.4" height="8.4" clip-path="url(#bdr)"/></g>` }).join('');
    $$('.papan .slot').forEach(el => { const t = el.dataset.t, a = pp.u.filter(x => x[0] === t); el.innerHTML = Array.from({ length: 5 }, (_, k) => { const h = a[k] && bySlug[a[k].slice(2)]; return h ? `<button type="button" data-h="${a[k]}" aria-label="Hapus ${esc(h.n)}"><img src="${muka(h)}" alt="">${esc(h.n)}</button>` : '<button type="button" aria-label="Tambah hero"><span class="plus">+</span>Tambah</button>' }).join('') }) };
  const kendali = () => { $('#pl').innerHTML = pp.f.map((_, k) => `<button type="button" data-f="${k}" aria-pressed="${k === i}" aria-label="Langkah ${k + 1}">${k + 1}</button>`).join('') + (pp.f.length < MAKS ? '<button type="button" data-f="+">+ Langkah</button>' : '') + (pp.f.length > 1 ? '<button type="button" data-f="-" aria-label="Hapus langkah ini">Hapus</button>' : '');
    $('#pp').textContent = putar ? 'Berhenti' : 'Putar'; $('#pp').disabled = pp.f.length < 2; $('#pn').textContent = `langkah ${i + 1}`; $('#pc').value = pp.f[i].n; $('#pu').disabled = !urung.length };
  const mode = () => { $$('#pa button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === alat)); $$('#pw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === warna)); svg.classList.toggle('gambar', alat !== 'geser') };
  const langkah = k => { i = Math.max(0, Math.min(pp.f.length - 1, k)); taruh(); jejak(); gambar(); kendali() };
  const semua = () => { pion(); langkah(i); mode() };
  const henti = () => { if (putar) { clearInterval(putar); putar = 0; kendali() } };
  const titik = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [bulat(q.x), bulat(q.y)] };

  /* geser hero atau menggambar; satu jari saja */
  let tarik = null;
  svg.addEventListener('touchstart', e => { if (alat !== 'geser' || e.target.closest('.pion')) e.preventDefault() }, { passive: false });
  svg.onpointerdown = e => { if (tarik || e.button) return; const q = titik(e);
    if (alat === 'geser') { const el = e.target.closest('.pion'); if (!el) { pilihan = null; taruh(); return } henti(); const k = +el.dataset.i, a = pp.f[i].p[k]; pilihan = pp.u[k]; tarik = { id: e.pointerId, k, el, dx: a[0] - q[0], dy: a[1] - q[1], lama: JSON.stringify(pp), pindah: 0 }; el.classList.add('tarik'); taruh() }
    else { henti(); tarik = { id: e.pointerId, a: q, z: q } }
    svg.setPointerCapture(e.pointerId) };
  svg.onpointermove = e => { if (!tarik || e.pointerId !== tarik.id) return; const q = titik(e);
    if (tarik.el) { pp.f[i].p[tarik.k] = [bulat(q[0] + tarik.dx), bulat(q[1] + tarik.dy)]; tarik.pindah = 1; taruh(); jejak() } else { tarik.z = q; gambar([alat, warna, tarik.a, q]) } };
  const lepas = e => { if (!tarik || e.pointerId !== tarik.id) return; const t = tarik; tarik = null;
    if (t.el) { t.el.classList.remove('tarik'); if (t.pindah) { urung.push(t.lama); if (urung.length > 40) urung.shift(); tulis(); kendali() } }
    else { if (e.type === 'pointerup' && Math.hypot(t.z[0] - t.a[0], t.z[1] - t.a[1]) > 3) { rekam(); pp.f[i].g.push([alat, warna, t.a, t.z]); tulis() } gambar() } };
  svg.onpointerup = svg.onpointercancel = lepas;
  svg.onkeydown = e => { const el = e.target.closest('.pion'), d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!el || !d) return; e.preventDefault(); henti(); rekam(); const a = pp.f[i].p[+el.dataset.i]; pp.f[i].p[+el.dataset.i] = [bulat(a[0] + d[0]), bulat(a[1] + d[1])]; tulis(); taruh(); jejak() };

  $('#pa').onclick = e => { if (e.target.dataset.a) { alat = e.target.dataset.a; mode(); kabar({ geser: '', p: 'Tarik jari di peta untuk membuat panah.', a: 'Tarik dari titik tengah untuk membuat area.' }[alat]) } };
  $('#pw').onclick = e => { if (e.target.dataset.w) { warna = e.target.dataset.w; if (alat === 'geser') alat = 'p'; mode() } };
  $('#pu').onclick = () => { if (!urung.length) return; henti(); pp = JSON.parse(urung.pop()); tulis(); semua(); kabar('') };
  $('#pl').onclick = e => { const k = e.target.dataset.f; if (k == null) return; henti();
    if (k === '+') { rekam(); pp.f.splice(i + 1, 0, { p: pp.f[i].p.map(a => [...a]), g: [], n: '' }); tulis(); langkah(i + 1); kabar(`Langkah ${i + 1} dibuat. Geser hero ke posisi berikutnya.`) }
    else if (k === '-') { rekam(); pp.f.splice(i, 1); tulis(); langkah(i) } else langkah(+k) };
  $('#pp').onclick = () => { if (putar) return henti(); let k = 0; langkah(0); putar = setInterval(() => { if (!svg.isConnected) { clearInterval(putar); putar = 0; return } if (++k >= pp.f.length) return henti(); langkah(k) }, 2200); kendali() };
  let ketik = 0; $('#pc').onfocus = () => { henti(); ketik = 0 }; $('#pc').oninput = e => { if (!ketik) { rekam(); ketik = 1 } pp.f[i].n = e.target.value; tulis() };
  $$('.papan .slot').forEach(el => el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; henti(); const t = el.dataset.t;
    if (b.dataset.h) { rekam(); const k = pp.u.indexOf(b.dataset.h); pp.u.splice(k, 1); pp.f.forEach(f => f.p.splice(k, 1)) }
    else { const s = await pilih(`Cari hero tim ${t === 'b' ? 'biru' : 'merah'}`, daftarHero, pp.u.map(x => x.slice(2))); if (!s || !svg.isConnected) return; rekam();
      const P = MATERI.fase[0].pos, tempat = l => t === 'b' ? P[l] : [P[l][1], P[l][0]], bebas = l => pp.f[0].p.every(a => Math.hypot(a[0] - tempat(l)[0], a[1] - tempat(l)[1]) > 6);
      const l = [...bySlug[s].l, ...Object.keys(P)].find(bebas), q = l ? tempat(l) : [50, 50]; pp.u.push(t + '.' + s); pp.f.forEach(f => f.p.push([...q])) }
    tulis(); semua() });
  $('#pk').onclick = e => { const k = e.target.dataset.k; if (k == null) return; henti(); rekam(); pp = bersihPapan(MATERI.papan[k].d); i = 0; tulis(); semua(); kabar('Contoh dibuka. Tekan Putar untuk melihatnya.') };
  $('#ph').onclick = () => { if (!pp.f[i].g.length) return kabar('Belum ada panah atau area di langkah ini.'); rekam(); pp.f[i].g = []; tulis(); gambar(); kendali() };
  $('#px').onclick = () => { henti(); rekam(); pp = bersihPapan(null); i = 0; tulis(); semua(); kabar('Papan dikosongkan. Tekan Urungkan untuk mengembalikannya.') };
  $('#pb').onclick = async () => { const url = location.href.split('#')[0] + '#/papan/' + kodePapan(pp);
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Papan simulasi Galur Lab', url }); else { await navigator.clipboard.writeText(url); kabar('Tautan disalin. Kirim ke temanmu.') } } catch (x) { if (x.name !== 'AbortError') prompt('Salin tautan ini:', url) } };
  semua();
}

/* ---------- build ---------- */
const sim = simpan.baca('sim', { h: 'miya', v: 15, i: [], t: 'tank' });
sim.i = sim.i.filter(s => item[s]); if (!bySlug[sim.h]) sim.h = 'miya';
const TARGET = { core: ['Core tipis (HP 5.000, defense 50)', 5000, 50], fighter: ['Fighter (HP 8.000, defense 120)', 8000, 120], tank: ['Tank tebal (HP 11.000, defense 220)', 11000, 220] };
/* "+60 Physical Attack, +10% Cooldown Reduction" -> pasangan [atribut, angka] */
const bonus = t => (t || '').split(', ').map(b => /^\+([\d.]+)(%?) ([\w ]+)/.exec(b)).filter(Boolean).map(m => [m[2] + m[3].trim(), +m[1]]);
function hitungBuild() {
  const h = bySlug[sim.h], n = (sim.v - 1) / 14, s = h.st, L = (a, b) => a + (b - a) * n, x = {}, unik = new Set(); let harga = 0;
  for (const k of sim.i) { const o = item[k]; harga += o.h; bonus(o.b).forEach(([a, v]) => x[a] = (x[a] || 0) + v); if (!unik.has(k)) { bonus(o.u).forEach(([a, v]) => x[a] = (x[a] || 0) + v); unik.add(k) } }
  const g = k => x[k] || 0, sihir = h.d === 'Magic';
  let penP = 0; if (unik.has('malefic-roar') || unik.has('malefic-gun')) penP = 30;
  const o = { harga, sihir, hp: L(s[0], s[1]) + g('HP'), pa: L(s[2], s[3]) + g('Physical Attack') + (sihir ? 0 : g('Adaptive Attack')), mp: g('Magic Power') + (sihir ? g('Adaptive Attack') : 0), pd: L(s[4], s[5]) + g('Physical Defense'), md: L(s[6], s[7]) + g('Magic Defense'), ms: (s[8] + g('Movement Speed')) * (1 + g('%Movement Speed') / 100), as: g('%Attack Speed'), cr: Math.min(100, g('%Crit Chance')), cd: 200 + g('%Crit Damage'), cdr: Math.min(unik.has('enchanted-talisman') ? 45 : 40, g('%Cooldown Reduction')), penP, penF: g('Physical Penetration'), mpenP: g('%Magic Penetration'), mpenF: g('Magic Penetration'), ls: g('%Lifesteal') + g('%Hybrid Lifesteal') };
  if (unik.has('holy-crystal')) o.mp *= 1 + (21 + 14 * n) / 100;
  o.ehp = o.hp * (120 + o.pd) / 120; o.ehm = o.hp * (120 + o.md) / 120;
  const [, hp, df] = TARGET[sim.t], lolos = (p, f) => 120 / (120 + Math.max(-60, df * (1 - p / 100) - f));
  o.lf = lolos(o.penP, o.penF); o.lm = lolos(o.mpenP, o.mpenF); o.ba = o.pa * (1 + o.cr / 100 * (o.cd / 100 - 1)) * o.lf; o.sk = (300 + 1.2 * o.mp) * o.lm; o.thp = hp;
  return o;
}
function halBuild(s) {
  if (s && bySlug[s] && sim.h !== s) { sim.h = s; sim.i = [] }
  const F = [['Physical Attack', 'Menguatkan Basic Attack dan skill fisik.', 'Selalu berguna untuk hero fisik, paling terasa di awal.'], ['Magic Power', 'Menguatkan skill sihir dan sebagian heal.', 'Item pertama mage, sebelum penetrasi.'], ['Attack Speed', 'Mempercepat Basic Attack.', 'Untuk hero dengan efek setiap pukulan, seperti Karrie atau Moskov.'], ['Crit Chance dan Crit Damage', 'Peluang memukul dua kali lipat.', 'Beli bersamaan dengan Physical Attack. Crit tanpa Attack kurang terasa.'], ['Penetrasi', 'Mengabaikan sebagian pertahanan.', 'Penetrasi angka tetap untuk target tipis, persen untuk target tebal.'], ['Cooldown Reduction', 'Skill lebih sering siap.', 'Batas umumnya 40%. Lebih dari itu terbuang.'], ['Lifesteal dan Spell Vamp', 'Memulihkan HP dari damage.', 'Lifesteal untuk Basic Attack, Spell Vamp untuk skill.'], ['HP', 'Menahan semua jenis damage.', 'Dasar semua pertahanan. Lengkapi dengan defense.'], ['Physical dan Magic Defense', 'Mengurangi persentase damage masuk.', 'Lihat siapa musuh yang paling sakit, lalu pilih jenisnya.'], ['Movement Speed', 'Lebih cepat rotasi dan menghindar.', 'Penting untuk roam dan mage tanpa dash.']];
  const tombolHero = `<button type="button" class="gh"><img src="${muka(bySlug[sim.h])}" alt="" width="34" height="34" style="border-radius:50%">${esc(bySlug[sim.h].n)}, ganti hero</button>`;
  isi.innerHTML = `<h1>Build: arti, fungsi, dan simulasi</h1><p class="pembuka">Build adalah urutan item yang kamu beli. Build yang bagus menjawab dua pertanyaan: apa yang membuat heromu kuat, dan apa yang membuat musuh berbahaya.</p>
  <h2>Tiga aturan menyusun build</h2><ol><li><b>Item 1–2 mengikuti hero.</b> Beli item yang langsung menghidupkan kit heromu.</li><li><b>Item 3–4 mengikuti musuh.</b> Buka papan skor dan tangkal ancaman terbesar.</li><li><b>Item 5–6 menutup kelemahan.</b> Umumnya satu item bertahan dan satu penetrasi.</li></ol>
  <h2>Build menurut tipe musuh</h2><p class="redup">Contoh untuk ${esc(bySlug[sim.h].n)}. Pilih hero lain untuk melihat build-nya.</p><div class="saring">${tombolHero}${pilihRank()}</div><div id="tm"><p class="muat">Memuat build…</p></div>
  <h2 id="sim">Simulator build</h2><div class="dua"><section class="panel"><div class="saring" style="margin-top:0">${tombolHero}</div><label class="redup" style="display:block">Level <b id="lv">${sim.v}</b><input type="range" id="sv" min="1" max="15" value="${sim.v}"></label>
  <div class="slot">${Array.from({ length: 6 }, (_, i) => { const o = item[sim.i[i]]; return o ? `<button type="button" data-x="${i}" aria-label="Hapus ${esc(o.n)}"><img src="gambar/item/${o.s}.webp" alt="">${esc(o.n)}</button>` : '<button type="button" aria-label="Tambah item"><span class="plus">+</span>Item</button>' }).join('')}</div><label class="isian" style="display:block"><span class="redup kecil">Uji melawan</span><select id="st">${Object.entries(TARGET).map(([k, v]) => `<option value="${k}"${k === sim.t ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label><button type="button" id="sk">Kosongkan item</button></section><section class="panel"><h3>Hasil</h3><div id="hs" aria-live="polite"></div></section></div>
  <h2>Fungsi setiap statistik</h2><div class="gulir"><table class="kt"><thead><tr><th>Statistik</th><th>Fungsi</th><th>Kapan diprioritaskan</th></tr></thead><tbody>${F.map(f => `<tr><td><b>${f[0]}</b></td><td>${f[1]}</td><td>${f[2]}</td></tr>`).join('')}</tbody></table></div>
  <h2>Rumus pertahanan</h2><div class="rumus">Damage diterima = damage × 120 ÷ (120 + defense)</div><p>Defense 120 memotong damage menjadi setengah, dan defense 240 menjadi sepertiga. Setiap poin defense menambah HP efektif dengan jumlah yang sama, jadi HP dan defense paling kuat jika dibeli bersama. Penetrasi bekerja dengan menurunkan angka defense di rumus ini.</p>
  <h2>Item penangkal</h2><div class="dua">${MATERI.jenis.map(j => `<section class="panel"><h3>${j[0]}</h3><p class="redup">${j[1]}</p><ul class="items">${j[2].filter(k => item[k]).map(k => `<li><img src="gambar/item/${k}.webp" alt="" loading="lazy">${esc(item[k].n)}</li>`).join('')}</ul><p>${j[3]}</p></section>`).join('')}</div>
  <h2>Katalog item</h2><div class="saring"><label>Cari item<input type="search" id="iq" placeholder="Nama atau efek"></label>${opsi('ic', 'Jenis', 'Semua jenis', [['Attack', 'Attack'], ['Magic', 'Magic'], ['Defense', 'Defense'], ['Movement', 'Sepatu']])}</div><div class="panel" id="kt"></div>`;
  const hasil = () => { const o = hitungBuild(), r = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`, b0 = v => num(v, 0), pct = v => num(v, v % 1 ? 1 : 0) + '%';
    $('#hs').innerHTML = `<table><tbody>${r('Harga total', b0(o.harga) + ' gold')}${r('HP', b0(o.hp))}${r('Physical Attack', b0(o.pa))}${r('Magic Power', b0(o.mp))}${r('Physical Defense', b0(o.pd))}${r('Magic Defense', b0(o.md))}${r('Bonus Attack Speed', pct(o.as))}${r('Crit Chance', pct(o.cr))}${r('Cooldown Reduction', pct(o.cdr))}${r('Movement Speed', b0(o.ms))}${r('<b>HP efektif lawan Physical</b>', `<b>${b0(o.ehp)}</b>`)}${r('<b>HP efektif lawan Magic</b>', `<b>${b0(o.ehm)}</b>`)}${o.sihir ? r('<b>Contoh skill 300 + 120% Magic Power</b>', `<b>${b0(o.sk)}</b>`) + r('Damage yang menembus', pct(Math.round(o.lm * 100))) : r('<b>Rata-rata satu Basic Attack</b>', `<b>${b0(o.ba)}</b>`) + r('Damage yang menembus', pct(Math.round(o.lf * 100))) + r('Pukulan sampai target kalah', b0(Math.ceil(o.thp / o.ba)))}</tbody></table><p class="redup kecil">Perkiraan untuk perbandingan. Efek pasif bersyarat, emblem, dan skill hero tidak dihitung. Nilai per level dianggap naik merata.</p>` };
  const katalog = () => { const q = $('#iq').value.toLowerCase(), c = $('#ic').value; const a = ITEM.filter(i => i.h >= 700 && (!c || i.c.includes(c)) && (i.n + ' ' + i.b + ' ' + i.p + ' ' + i.a).toLowerCase().includes(q)).sort((x, y) => y.h - x.h);
    $('#kt').innerHTML = a.map(i => `<div class="skill"><img src="gambar/item/${i.s}.webp" alt="" loading="lazy"><div><h3>${esc(i.n)}</h3><small class="redup">${num(i.h, 0)} gold${i.b || i.u ? '. ' + esc([i.b, i.u].filter(Boolean).join(', ')) : ''}</small>${i.p ? `<p>${esc(i.p)}</p>` : ''}${i.a ? `<p><b>Aktif:</b> ${esc(i.a)}</p>` : ''}</div></div>`).join('') || '<p>Tidak ada item yang cocok.</p>' };
  const ulang = () => { simpan.tulis('sim', sim); const y = scrollY, a = $('#tm').offsetHeight; halBuild(); $('#tm').style.minHeight = a + 'px'; scrollTo(0, y) };
  $$('.gh').forEach(e => e.onclick = async () => { const p = await pilih('Cari hero', daftarHero); if (p) { sim.h = p; ulang() } });
  $('#sv').oninput = e => { sim.v = +e.target.value; $('#lv').textContent = sim.v; simpan.tulis('sim', sim); hasil() };
  $('#st').oninput = e => { sim.t = e.target.value; simpan.tulis('sim', sim); hasil() };
  $('#sk').onclick = () => { sim.i = []; ulang() };
  $('.slot').onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) sim.i.splice(+b.dataset.x, 1); else { const sepatu = sim.i.some(k => item[k].c === 'Movement'); const p = await pilih('Cari item', daftarItem.filter(d => !(sepatu && item[d.id].c === 'Movement')), sim.i); if (!p) return; sim.i.push(p) } ulang() };
  $('#iq').oninput = $('#ic').oninput = katalog; hasil(); katalog(); kartu();
  const siapa = sim.h; muatHero(siapa).then(d => { const el = $('#tm'); if (el && sim.h === siapa && location.hash.startsWith('#/build')) pasangTipe(el, bySlug[siapa], d); if (keSim) { keSim = false; setTimeout(() => $('#sim')?.scrollIntoView(), 60) } }).catch(() => { const el = $('#tm'); if (el) el.innerHTML = '<p>Data build gagal dimuat. Periksa koneksi, lalu muat ulang halaman.</p>' });
}

/* ---------- belajar ---------- */
function halBelajar(id) {
  const b = MATERI.bab.find(x => x.id === id) || MATERI.bab[0], n = MATERI.bab[MATERI.bab.indexOf(b) + 1];
  isi.innerHTML = `<h1>Belajar</h1><div class="buku"><nav class="bab" aria-label="Bab">${MATERI.bab.map(x => `<a href="#/belajar/${x.id}" ${x === b ? 'aria-current="page"' : ''}>${x.j}</a>`).join('')}<a href="#/build">Build</a></nav><article class="teks"><h2>${b.j}</h2>${b.h}<p><a class="tombol utama" href="${n ? '#/belajar/' + n.id : '#/latihan'}">Lanjut: ${n ? n.j : 'Latihan'}</a></p></article></div>`;
  document.title = b.j + ' | Galur Lab'; kartu(); $('.bab [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
}

/* ---------- latihan ---------- */
const wilson = (k, n, z = 1.96) => { const p = k / n, d = 1 + z * z / n, c = p + z * z / 2 / n, e = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n / n); return [(c - e) / d * 100, (c + e) / d * 100] };
function halLatihan() {
  const cek = simpan.baca('cek', {}), jr = simpan.baca('jurnal', []);
  isi.innerHTML = `<h1>Latihan</h1><p class="pembuka">Satu kebiasaan per minggu lebih baik daripada mencoba semuanya sekaligus. Progres tersimpan di perangkat ini saja.</p><p id="pg" aria-live="polite"></p>
  <div class="dua">${MATERI.latihan.map(([j, t], a) => `<section class="panel"><h3>${j}</h3><ul class="tugas">${t.map(([n, k], i) => `<li><label><input type="checkbox" data-c="${a}-${i}" ${cek[`${a}-${i}`] ? 'checked' : ''}><span><b>${n}</b><small>${k}</small></span></label></li>`).join('')}</ul></section>`).join('')}</div>
  <h2>Jurnal match</h2><section class="panel"><form class="isian" id="fj"><label>Hero<select name="h" required><option value="">Pilih hero</option>${[...H].sort((a, b) => a.n.localeCompare(b.n)).map(h => `<option value="${h.s}">${esc(h.n)}</option>`).join('')}</select></label><label>Hasil<select name="w"><option value="1">Menang</option><option value="0">Kalah</option></select></label><label>Kematian<input name="d" type="number" min="0" max="40" value="3" required inputmode="numeric"></label><label>Pelajaran<input name="c" maxlength="120" placeholder="Misalnya: mati di semak"></label><button class="utama">Simpan match</button></form><div id="jl"></div></section>
  <h2>Kalkulator win rate</h2><section class="panel"><form class="isian" id="fk"><label>Total match<input name="n" type="number" min="1" max="100000" value="200" inputmode="numeric"></label><label>Win rate sekarang (%)<input name="w" type="number" min="0" max="100" step="0.1" value="48" inputmode="decimal"></label><label>Target (%)<input name="t" type="number" min="1" max="99" step="0.1" value="52" inputmode="decimal"></label></form><p class="hasil" id="kh" aria-live="polite"></p></section>`;
  const pg = () => { const n = $$('[data-c]').length, k = $$('[data-c]:checked').length; $('#pg').innerHTML = `<b>${k} dari ${n}</b> latihan selesai.` };
  $$('[data-c]').forEach(e => e.onchange = () => { cek[e.dataset.c] = e.checked; simpan.tulis('cek', cek); pg() }); pg();
  const jurnal = () => {
    if (!jr.length) { $('#jl').innerHTML = '<p class="redup">Belum ada catatan. Isi setelah match berikutnya selesai.</p>'; return }
    const k = jr.filter(x => x.w).length, [a, b] = wilson(k, jr.length), per = {}; jr.forEach(x => { const p = per[x.h] ??= [0, 0, 0]; p[0]++; p[1] += x.w; p[2] += x.d });
    $('#jl').innerHTML = `<div class="ubin"><div><span>Match</span><b>${jr.length}</b></div><div><span>Win rate</span><b>${num(k / jr.length * 100)}%</b></div><div><span>Rentang wajar (95%)</span><b>${num(a, 0)}–${num(b, 0)}%</b></div><div><span>Rata-rata kematian</span><b>${num(jr.reduce((s, x) => s + x.d, 0) / jr.length)}</b></div></div>${b - a > 30 ? '<p class="redup">Rentangnya masih lebar. Catat lebih banyak match sebelum menyimpulkan.</p>' : ''}
    <h3 style="margin-top:20px">Per hero</h3><div class="gulir"><table><thead><tr><th>Hero</th><th class="n">Match</th><th class="n">Win rate</th><th class="n">Rata-rata pemain</th><th class="n">Kematian</th></tr></thead><tbody>${Object.entries(per).filter(([s]) => bySlug[s]).sort((x, y) => y[1][0] - x[1][0]).map(([s, p]) => `<tr><td><a class="h" href="#/hero/${s}">${esc(bySlug[s].n)}</a></td><td class="n">${p[0]}</td><td class="n">${num(p[1] / p[0] * 100, 0)}%</td><td class="n">${num(st(bySlug[s])[0])}%</td><td class="n">${num(p[2] / p[0])}</td></tr>`).join('')}</tbody></table></div>
    <h3 style="margin-top:20px">Catatan terakhir</h3><ul class="baris">${jr.map((x, i) => [x, i]).slice(-10).reverse().map(([x, i]) => bySlug[x.h] ? `<li><div class="b"><img src="${muka(bySlug[x.h])}" alt=""><span><strong>${esc(bySlug[x.h].n)}, ${x.w ? 'menang' : 'kalah'}, ${x.d} kematian</strong><small>${esc(x.c)}</small></span><button type="button" data-hp="${i}" aria-label="Hapus catatan ${esc(bySlug[x.h].n)}">Hapus</button></div></li>` : '').join('')}</ul>` };
  $('#jl').onclick = e => { const i = e.target.dataset.hp; if (i != null) { jr.splice(+i, 1); simpan.tulis('jurnal', jr); jurnal() } };
  $('#fj').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); jr.push({ h: f.get('h'), w: +f.get('w'), d: +f.get('d'), c: f.get('c').trim() }); simpan.tulis('jurnal', jr); e.target.c.value = ''; jurnal() };
  const kal = () => { const f = $('#fk'), n = +f.n.value, w = +f.w.value / 100, t = +f.t.value / 100, el = $('#kh');
    if (!(n > 0) || !(w >= 0 && w <= 1) || !(t > 0 && t < 1)) { el.textContent = 'Isi total match, win rate 0–100, dan target 1–99.'; return }
    if (w >= t) { el.textContent = 'Targetmu sudah tercapai. Naikkan targetnya.'; return }
    const m = Math.ceil((t - w) * n / (1 - t) - 1e-9), wr = t + .05, l = wr < 1 ? Math.ceil((t - w) * n / (wr - t) - 1e-9) : null;
    el.innerHTML = `Kamu perlu <b>${num(m, 0)} kemenangan beruntun</b>.${l ? ` Lebih realistis: sekitar <b>${num(l, 0)} match</b> dengan win rate ${num(wr * 100)}%.` : ''}` };
  $('#fk').oninput = kal; $('#fk').onsubmit = e => e.preventDefault(); kal(); jurnal();
}

/* ---------- rute ---------- */
function hilang() { isi.innerHTML = '<h1>Halaman tidak ditemukan</h1><p><a href="#/">Kembali ke beranda</a></p>' }
const JUDUL = { hero: 'Hero', statistik: 'Statistik', draft: 'Alat bantu draft', rencana: 'Rencana match', papan: 'Papan simulasi', build: 'Build', belajar: 'Belajar', latihan: 'Latihan' };
async function rute(awal) {
  tutupTip(); if (dlg.open) dlg.close();
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  $$('.menu a').forEach(e => e.getAttribute('href') === '#/' + (a === 'rencana' || a === 'papan' ? 'draft' : a) ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'));
  document.title = JUDUL[a] ? JUDUL[a] + ' | Galur Lab' : 'Galur Lab';
  const f = { '': beranda, hero: () => b ? halDetail(b) : halHero(), statistik: halStatistik, draft: halDraft, rencana: halRencana, papan: () => halPapan(b), build: () => halBuild(b), belajar: () => halBelajar(b), latihan: halLatihan }[a];
  await (f || hilang)();
  if (awal !== true) { scrollTo(0, 0); isi.focus({ preventScroll: true }) }
}
isi.addEventListener('change', async e => { if ('rank' in e.target.dataset) { rank = e.target.value; simpan.tulis('rank', rank); const y = scrollY; const [a, b] = location.hash.replace(/^#\/?/, '').split('/'); await (a === 'hero' && b ? halDetail(b) : a === 'hero' ? halHero() : a === 'statistik' ? halStatistik() : a === 'draft' ? halDraft() : a === 'rencana' ? halRencana() : a === 'build' ? halBuild() : beranda()); scrollTo(0, y); $('[data-rank]')?.focus({ preventScroll: true }) } });
/* tautan "lompat ke isi" tidak boleh mengubah rute */
$('.lompat').onclick = e => { e.preventDefault(); isi.focus() };
addEventListener('hashchange', rute); rute(true);
})();
