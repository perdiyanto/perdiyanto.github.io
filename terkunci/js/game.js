// Mesin permainan: penyimpanan, suara, menu, dan logika ruangan.
const $ = s => document.querySelector(s);
const KEY = 'terkunci-v1';
const fresh = () => ({ t: 0, r: 0, coins: 60, lv: {}, run: null, items: [], rel: [], ach: {}, stats: { win: 0, time: 0, puz: 0, hint: 0, fail: 0 }, daily: { last: '', n: 0, streak: 0 }, set: { sfx: 70, mus: 35, lang: 'id', timer: true } });
const fill = d => { const b = fresh(); if (!d || typeof d !== 'object') return b; return { ...b, ...d, stats: { ...b.stats, ...d.stats }, daily: { ...b.daily, ...d.daily }, set: { ...b.set, ...d.set } }; };
let S = fresh();
try { S = fill(JSON.parse(localStorage.getItem(KEY))); } catch (e) { }
function L(s) { const a = String(s).split('|'); return S.set.lang === 'en' && a[1] !== undefined ? a[1] : a[0]; }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const day = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/* ---------- Simpan ---------- */
let cloud = null, cloudOk = false, pushing = false, dirty = false, pushT;
function save(now) {
  S.t = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  dirty = true; clearTimeout(pushT); pushT = setTimeout(push, now ? 300 : 4000);
}
async function push() {
  if (!cloud || !cloudOk || pushing || !dirty) return;
  pushing = true; dirty = false;
  try { await cloud.set(JSON.parse(JSON.stringify(S))); } catch (e) { dirty = true; }
  pushing = false; if (dirty) { clearTimeout(pushT); pushT = setTimeout(push, 15000); }
}
function merge(a, b) { // a = perangkat ini, b = tersimpan di akun
  if (a.r !== b.r) return a.r > b.r ? a : b;
  const n = a.t >= b.t ? a : b, blank = !a.stats.win && !Object.keys(a.lv).length, out = { ...n, lv: { ...b.lv }, items: [...new Set([...b.items, ...a.items])], rel: [...new Set([...b.rel, ...a.rel])], ach: { ...b.ach, ...a.ach }, stats: {} };
  for (const k in a.lv) { const x = a.lv[k], y = out.lv[k]; out.lv[k] = y ? { best: Math.min(x.best, y.best), stars: Math.max(x.stars, y.stars) } : x; }
  for (const k in a.stats) out.stats[k] = Math.max(a.stats[k], b.stats[k]);
  out.coins = blank ? b.coins : n.coins; out.daily = a.daily.n >= b.daily.n ? a.daily : b.daily; out.run = blank && b.run && !a.run ? b.run : n.run;
  return out;
}
async function sync() {
  try {
    const c = window.claude; if (!c?.use) return;
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc(`data/users/${id}/save`), s = await doc.get();
    if (!s.exists && s.metadata?.fromCache) return;
    if (s.exists) { S = merge(S, fill(JSON.parse(JSON.stringify(s.data())))); if (scr.p !== 'game' && $('#modal').hidden) show(scr.p); }
    cloud = doc; cloudOk = true; if (S.t) save(1);
  } catch (e) { }
}

/* ---------- Suara ---------- */
let AC, padG, musT;
const audio = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); music(); } catch (e) { } AC?.state === 'suspended' && AC.resume(); };
function tone(f, d = .2, type = 'sine', v = .2, force, at = 0) {
  if (!AC) return; const vol = force ? Math.max(S.set.sfx, 25) : S.set.sfx; if (!vol) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol / 100, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .05);
}
function noise(d, f, v) { if (!AC || !S.set.sfx) return; const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v * S.set.sfx / 100; s.buffer = b; s.connect(q).connect(g).connect(AC.destination); s.start(); }
const sfx = n => ({
  tick: () => tone(640, .05, 'triangle', .12), pick: () => [523, 784].forEach((f, i) => tone(f, .22, 'triangle', .2, 0, i * .08)), solve: () => [392, 494, 587, 784].forEach((f, i) => tone(f, .35, 'triangle', .2, 0, i * .1)),
  bad: () => { tone(150, .25, 'sawtooth', .1); tone(120, .3, 'sawtooth', .1, 0, .1); }, open: () => noise(.22, 380, .7), unlock: () => { noise(.05, 2400, .8); setTimeout(() => noise(.09, 1100, .9), 110); }, lever: () => noise(.07, 700, .9), hiss: () => noise(1.1, 4200, .5), crack: () => { noise(.12, 500, 1.2); setTimeout(() => noise(.2, 300, 1.2), 130); },
  win: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, .7, 'triangle', .18, 0, i * .14)), mel: () => [4, 2, 0, 2, 3, 1].forEach((k, i) => tone(NOTE[k] * 2, .5, 'sine', .16, 0, i * .36))
})[n]?.();
function music() {
  padG = AC.createGain(); padG.gain.value = S.set.mus / 100 * .11; padG.connect(AC.destination);
  const lp = AC.createBiquadFilter(); lp.frequency.value = 420; lp.connect(padG); [73.4, 110, 110.6].forEach(f => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = .3; o.connect(g).connect(lp); o.start(); });
  const sc = [293.7, 349.2, 440, 466.2, 587.3, 698.5]; let k = 2;
  musT = setInterval(() => { if (document.hidden || !S.set.mus || Math.random() < .3) return; k = Math.max(0, Math.min(5, k + (Math.random() * 5 | 0) - 2)); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.frequency.value = sc[k]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.8, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + 3); o.connect(g).connect(padG); o.start(); o.stop(t + 3.1); }, 1500);
}
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); if (document.hidden && dirty) push(); });
addEventListener('pointerdown', audio); addEventListener('keydown', audio);

/* ---------- Panel dan pesan ---------- */
let onClose = null;
function modal(html, cls = '', close) { onClose = close || null; $('#modal').innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true"><button class="x" data-a="close" aria-label="${L('Tutup|Close')}">${ui('x')}</button>${html}</div>`; $('#modal').hidden = false; $('#modal .x').focus({ preventScroll: true }); }
function closeModal() { pzTimers.forEach(clearTimeout); pzTimers = []; $('#modal').hidden = true; $('#modal').innerHTML = ''; const c = onClose; onClose = null; c?.(); }
let toastT; const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2800); };
const ACH = {
  first: ['First Escape', 'Selesaikan level pertama.|Finish your first level.', 'star'], master: ['Master Detective', 'Selesaikan 10 level.|Finish 10 levels.', 'cup'], speed: ['Speed Runner', 'Selesaikan satu level di bawah 4 menit.|Finish a level in under 4 minutes.', 'play'], nohint: ['No Hint', 'Selesaikan satu level tanpa bantuan.|Finish a level with no hints.', 'hint'],
  relics: ['Collector', 'Temukan 5 benda rahasia.|Find 5 secret objects.', 'bag'], all: ['Out of the House', 'Selesaikan 5 level.|Finish 5 levels.', 'level'], half: ['Halfway There', 'Selesaikan 25 level.|Finish 25 levels.', 'level'], fifty: ['Free at Last', 'Selesaikan semua 50 level.|Finish all 50 levels.', 'home'], relall: ['Curator', 'Temukan semua 50 benda rahasia.|Find all 50 secret objects.', 'bag'], daily: ['Daily Mind', 'Selesaikan satu teka-teki harian.|Solve a daily puzzle.', 'cal'], streak: ['On a Roll', 'Teka-teki harian 3 hari berturut-turut.|Daily puzzle 3 days in a row.', 'replay']
};
function award(k) { if (S.ach[k]) return; S.ach[k] = 1; setTimeout(() => { toast(`${L('Pencapaian|Achievement')}: ${ACH[k][0]}`); sfx('solve'); }, 500); }

/* ---------- Menu ---------- */
const scr = { p: 'home' };
const TABS = [['home', 'Home|Home', 'home'], ['level', 'Level|Levels', 'level'], ['koleksi', 'Koleksi|Collection', 'bag'], ['statistik', 'Statistik|Stats', 'stat'], ['pengaturan', 'Pengaturan|Settings', 'gear']];
const unlocked = i => i === 0 || !!S.lv[i - 1];
const stars = n => [0, 1, 2].map(i => ui('star').replace('class="ui"', `class="ui${i < n ? ' got' : ''}"`)).join('');
const doneToday = () => S.daily.last === day();
const nextLv = () => { const n = LEVELS.findIndex((l, i) => !S.lv[i]); return n < 0 ? 0 : n; };
const chap = () => scr.ch ?? (nextLv() / 10 | 0);
const PAGES = {
  home() {
    const next = nextLv();
    return `<div class="home"><div class="pic">${heroArt()}<div class="top"><claude-share></claude-share><span class="pill">${coin}${+S.coins}</span></div></div><div class="menu"><div class="in"><h1>Terkunci</h1><p class="tag">${L('Periksa setiap benda. Temukan jalan keluar.|Examine everything. Find the way out.')}</p><div class="grid">
    <button class="btn wide" data-a="${S.run ? 'resume' : 'start'}" data-i="${next}">${ui('play', 'currentColor')}${S.run ? `${L('Lanjutkan|Continue')}: Level ${S.run.lv + 1}` : L('Mulai bermain|Start playing')}</button>
    ${S.run ? `<button class="btn sm" data-a="start" data-i="${S.run.lv}">${ui('replay')}${L('Ulang level|Restart level')}</button>` : `<button class="btn sm" data-a="how">${ui('book')}${L('Cara bermain|How to play')}</button>`}
    <button class="btn sm" data-a="daily">${ui(doneToday() ? 'check' : 'cal')}${L('Teka-teki harian|Daily puzzle')}</button>
    <button class="btn sm" data-p="level">${ui('level')}${L('Pilih level|Choose level')}</button>
    <button class="btn sm" data-p="pencapaian">${ui('cup')}${L('Pencapaian|Achievements')}</button>${S.run ? `<button class="btn sm" data-a="how" style="grid-column:1/-1;justify-content:center">${ui('book')}${L('Cara bermain|How to play')}</button>` : ''}</div></div></div></div>`;
  },
  level: () => `<div class="wrap"><h1>${L('Pilih ruangan|Choose a room')}</h1><div class="chaps">${[0, 1, 2, 3, 4].map(k => `<button data-a="chap" data-k="${k}" class="${k === chap() ? 'on' : ''}">${k * 10 + 1}–${k * 10 + 10}</button>`).join('')}</div><div class="cards">${LEVELS.map((l, i) => [l, i]).slice(chap() * 10, chap() * 10 + 10).map(([l, i]) => unlocked(i) ? `<button class="card" data-a="pick" data-i="${i}"><div class="th">${l.v[0]({ lite: 1 }).replace(/ (data-h|tabindex|role|aria-label)="[^"]*"/g, '').replace(/^/, '<svg viewBox="0 0 640 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">')}</svg></div><div class="t"><h3>${i + 1}. ${L(l.name)}</h3><small>${S.lv[i] ? `${L('Terbaik|Best')} ${mmss(S.lv[i].best)}` : L(l.theme)}</small><div class="stars">${stars(S.lv[i]?.stars || 0)}</div></div></button>` : `<div class="card off"><div class="th">${ui('lock')}</div><div class="t"><h3>${i + 1}. ${L(l.name)}</h3><small>${L('Selesaikan level|Finish level')} ${i}</small></div></div>`).join('')}</div></div>`,
  koleksi: () => `<div class="wrap"><h1>${L('Koleksi|Collection')}</h1><h2 style="margin-top:0">${L('Benda rahasia|Secret objects')} ${S.rel.length}/${RELICS.length}</h2><div class="items">${RELICS.map((r, i) => S.rel.includes(i) ? `<button class="it" data-a="see" data-id="${i}">${svgI(i)}${L(r[0])}</button>` : `<div class="it no">${svgI(i)}Level ${i + 1}</div>`).join('')}</div><h2>${L('Barang|Items')} ${S.items.length}/${Object.keys(ITEMS).length}</h2><div class="items">${Object.keys(ITEMS).map(k => S.items.includes(k) ? `<button class="it" data-a="see" data-id="${k}">${svgI(k)}${L(ITEMS[k][0])}</button>` : `<div class="it no">${svgI(k)}?</div>`).join('')}</div><h2>${L('Pencapaian|Achievements')}</h2>${achList()}</div>`,
  pencapaian: () => `<div class="wrap"><h1>${L('Pencapaian|Achievements')}</h1>${achList()}</div>`,
  statistik() {
    const s = S.stats, mx = Math.max(...LEVELS.map((l, i) => S.lv[i]?.best || 0), 1);
    return `<div class="wrap"><h1>${L('Statistik|Statistics')}</h1><div class="stat">${[[Object.keys(S.lv).length + '/' + LEVELS.length, 'Level selesai|Levels finished'], [s.time >= 3600 ? `${Math.floor(s.time / 3600)}${L('j|h')} ${Math.floor(s.time % 3600 / 60)}m` : mmss(s.time), 'Total waktu bermain|Total play time'], [s.puz, 'Puzzle diselesaikan|Puzzles solved'], [s.hint, 'Hint digunakan|Hints used'], [s.fail, 'Percobaan gagal|Failed attempts'], [S.daily.streak, 'Hari beruntun|Day streak']].map(q => `<div><b>${q[0]}</b>${L(q[1])}</div>`).join('')}</div><h2>${L('Waktu terbaik|Best times')}</h2><div class="best">${!Object.keys(S.lv).length ? L('Belum ada level yang selesai.|No levels finished yet.') : LEVELS.map((l, i) => !S.lv[i] ? '' : `<div><span>${L(l.name)}</span><u><i style="width:${(S.lv[i]?.best || 0) / mx * 100}%"></i></u><b>${S.lv[i] ? mmss(S.lv[i].best) : '–'}</b></div>`).join('')}</div></div>`;
  },
  pengaturan: () => `<div class="wrap"><h1>${L('Pengaturan|Settings')}</h1>${settings()}<div class="set"><div>${L('Cara bermain|How to play')}</div><button class="btn alt" data-a="how">${L('Buka|Open')}</button></div><div class="set"><div>${L('Hapus semua progres|Erase all progress')}<p>${L('Level, koin, dan koleksi kembali ke awal.|Levels, coins and collection start again.')}</p></div><button class="btn" data-a="reset">${L('Hapus|Erase')}</button></div></div>`
};
const achList = () => Object.keys(ACH).map(k => `<div class="ach ${S.ach[k] ? 'got' : ''}"><i>${ui(S.ach[k] ? ACH[k][2] : 'lock')}</i><div><b>${ACH[k][0]}</b><span>${L(ACH[k][1])}</span></div></div>`).join('');
const seg = (k, o) => `<div class="seg">${o.map(q => `<button data-set="${k}" data-v="${q[0]}" class="${String(S.set[k]) === String(q[0]) ? 'on' : ''}">${L(q[1])}</button>`).join('')}</div>`;
const settings = () => `<div class="set"><label for="s-sfx">${L('Efek suara|Sound effects')}</label><input type="range" id="s-sfx" min="0" max="100" value="${+S.set.sfx}" data-rng="sfx"></div><div class="set"><label for="s-mus">${L('Musik|Music')}</label><input type="range" id="s-mus" min="0" max="100" value="${+S.set.mus}" data-rng="mus"></div><div class="set"><div>${L('Bahasa|Language')}</div>${seg('lang', [['id', 'Indonesia'], ['en', 'English']])}</div><div class="set"><div>${L('Batas waktu|Time limit')}<p>${L('Matikan untuk bermain santai, tanpa bonus waktu.|Turn off to play at ease, without a time bonus.')}</p></div>${seg('timer', [[true, 'Aktif|On'], [false, 'Santai|Relaxed']])}</div>`;
function show(p) {
  scr.p = p; sayOff();
  $('#app').innerHTML = `<div class="shell"><main class="page">${PAGES[p]()}</main><nav class="tabs">${TABS.map(t => `<button data-p="${t[0]}" class="${t[0] === p || (p === 'pencapaian' && t[0] === 'koleksi') ? 'on' : ''}">${ui(t[2])}${L(t[1])}</button>`).join('')}</nav></div>`;
}
const how = () => modal(`<h2>${L('Cara bermain|How to play')}</h2><ul class="how">${[['skey', 'Ketuk benda untuk memeriksa atau mengambilnya.|Tap things to examine or take them.'], ['flashon', 'Geser layar atau tekan panah untuk melihat sisi ruangan lain.|Swipe or use the arrows to see other sides of the room.'], ['scis', 'Seret barang dari tas ke benda di ruangan untuk memakainya.|Drag an item from your bag onto something to use it.'], ['grap', 'Seret barang ke barang lain untuk menggabungkannya.|Drag one item onto another to combine them.'], ['letter', 'Ketuk barang di tas untuk memperbesar dan membaca petunjuknya.|Tap an item in your bag to enlarge and read it.'], ['bulb', 'Buntu? Tekan tombol lampu untuk hint. Hint memakai koin.|Stuck? Press the bulb for a hint. Hints cost coins.']].map(q => `<li>${svgI(q[0])}<span>${L(q[1])}</span></li>`).join('')}</ul><div class="row"><button class="btn" data-a="close">${L('Mengerti|Got it')}</button></div>`);

/* ---------- Ruangan ---------- */
let sel = null, sayT, tick;
const F = () => S.run.f, lvl = () => LEVELS[S.run.lv];
const hasItem = id => !!S.run && S.run.inv.includes(id);
function start(i) {
  i = +i; S.run = { lv: i, view: 0, z: null, inv: [], f: {}, el: 0, h: {}, hu: 0, free: !S.set.timer }; save(1);
  const l = LEVELS[i]; play();
  modal(`<h2>${L(l.name)}</h2><p>${L(l.story)}</p><p><b>${S.run.free ? L('Tanpa batas waktu|No time limit') : `${L('Batas waktu|Time limit')} ${mmss(l.limit)}`}</b></p><div class="row"><button class="btn" data-a="close">${L('Mulai mencari|Start searching')}</button></div>`, '', () => i === 0 && !S.lv[0] && say('Ketuk benda untuk memeriksanya. Geser layar untuk melihat sisi lain.|Tap things to examine them. Swipe to see other sides.'));
}
function play() {
  scr.p = 'game'; sel = null;
  $('#app').innerHTML = `<div class="game"><header class="bar"><button class="sq" data-a="exit" aria-label="${L('Kembali|Back')}">${ui('back')}</button><div class="nm"><b>${L(lvl().name)}</b>Level ${S.run.lv + 1} <span id="side"></span></div><span id="time"></span><span class="pill" id="coins"></span><button class="sq gold" data-a="hint" aria-label="Hint">${ui('hint')}</button><button class="sq" data-a="gset" aria-label="${L('Pengaturan|Settings')}">${ui('gear')}</button></header><div class="stage" id="stage"></div><div class="inv" id="inv" aria-label="${L('Tas|Bag')}"></div></div>`;
  draw('in'); hud(); clearInterval(tick); tick = setInterval(second, 1000);
}
function second() {
  if (scr.p !== 'game' || !S.run) return clearInterval(tick);
  if (document.hidden || (!$('#modal').hidden && !$('#modal .puzzle'))) return;
  S.run.el++; S.stats.time++; hud();
  if (S.run.el % 10 === 0) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  if (!S.run.free && S.run.el >= lvl().limit) { S.stats.fail++; S.run.free = 1; S.run.late = 1; save(1); sfx('bad'); modal(`<h2>${L('Waktu habis|Time is up')}</h2><p>${L('Kamu bisa mengulang, atau terus mencari tanpa bonus waktu.|You can try again, or keep searching without the time bonus.')}</p><div class="row"><button class="btn" data-a="close">${L('Terus mencari|Keep searching')}</button><button class="btn alt" data-a="start" data-i="${S.run.lv}">${L('Ulangi level|Restart level')}</button></div>`); }
}
function hud() { const t = $('#time'); if (!t) return; const left = lvl().limit - S.run.el; t.textContent = S.run.free ? mmss(S.run.el) : mmss(Math.max(0, left)); t.className = !S.run.free && left < 60 ? 'low' : ''; $('#coins').innerHTML = coin + +S.coins; }
function draw(an) {
  const r = S.run, st = $('#stage'); if (!st || !r) return;
  st.className = 'stage ' + (an || '');
  $('#side').innerHTML = [0, 1, 2].map(i => `<i class="${i === r.view ? 'on' : ''}"></i>`).join('');
  const said = st.querySelector('.say'), foc = document.activeElement?.closest?.('#stage [data-h]')?.dataset.h;
  const ex = Math.max(0, Math.min(400, 640 * st.clientHeight / st.clientWidth - 700));
  st.style.setProperty('--w', Math.min(st.clientWidth, st.clientHeight * 640 / 700) / 2 + 'px');
  st.innerHTML = `<svg viewBox="0 ${-ex / 2} 640 ${700 + ex}"><svg x="0" y="-205" width="640" height="1110" viewBox="0 -205 640 1110">${r.z ? lvl().z[r.z](r.f) : lvl().v[r.view](r.f)}</svg></svg>` + (r.z ? `<button class="nav b" data-a="unzoom">${ui('back')}${L('Mundur|Step back')}</button>` : `<button class="nav l" data-a="prev" aria-label="${L('Lihat kiri|Look left')}">${ui('left')}</button><button class="nav r" data-a="next" aria-label="${L('Lihat kanan|Look right')}">${ui('right')}</button>`);
  if (said) st.append(said);
  if (foc) st.querySelector(`[data-h="${foc}"]`)?.focus();
  $('#inv').innerHTML = [0, 1, 2, 3, 4, 5].map(i => r.inv[i] ? `<button class="slot ${sel === r.inv[i] ? 'sel' : ''}" data-it="${r.inv[i]}" aria-label="${L(ITEMS[r.inv[i]][0])}">${svgI(r.inv[i])}</button>` : '<div class="slot"></div>').join('');
}
const sayOff = () => { clearTimeout(sayT); document.querySelector('.say')?.remove(); };
function say(s) { sayOff(); const st = $('#stage'); if (!st) return; const e = document.createElement('div'); e.className = 'say'; e.setAttribute('role', 'status'); e.textContent = L(s); st.append(e); sayT = setTimeout(sayOff, 2600 + e.textContent.length * 45); }
function give(id, s) { if (!S.run.inv.includes(id)) S.run.inv.push(id); if (!S.items.includes(id)) S.items.push(id); sfx('pick'); draw(); say(s || `${L('Kamu mendapat|You got')}: ${L(ITEMS[id][0])}|`.split('|')[0]); save(); }
function drop(id) { S.run.inv = S.run.inv.filter(x => x !== id); if (sel === id) sel = null; }
function zoom(z, s) { S.run.z = z; sfx('open'); draw('zin'); if (s) say(s); }
function turn(d) { const r = S.run; r.view = (r.view + d + 3) % 3; r.z = null; sayOff(); sfx('tick'); draw(d > 0 ? 'sl' : 'sr'); save(); }
function act(h, item) {
  const f = F(), l = lvl(); sayOff();
  if (!item && h.startsWith('get:')) { const id = h.slice(4); f['got_' + id] = 1; give(id); return; }
  if (!item && h === 'relic') { const i = S.run.lv; f.relic = 1; const isNew = !S.rel.includes(i); if (isNew) { S.rel.push(i); S.coins += 15; if (S.rel.length >= 5) award('relics'); if (S.rel.length === RELICS.length) award('relall'); } sfx('solve'); draw(); hud(); save(1); return modal(`<h2>${L(RELICS[i][0])}</h2>${svgI(i, 'itm')}<p>${L(RELICS[i][1])}</p><p><b>${L('Masuk ke Koleksi|Added to your Collection')}${isNew ? ' +15 ' + L('koin|coins') : ''}</b></p>`); }
  const o = l.on[h];
  if (item) { const u = o?.u?.[item]; sel = null; if (u) u(f); else { say(`${L(ITEMS[item][0])}: ${L('tidak cocok di sini.|that does not work here.')}`); sfx('tick'); } }
  else if (o?.t) o.t(f);
  if (S.run && scr.p === 'game') draw(S.run.z && $('#stage').classList.contains('zin') ? 'zin' : ''); save();
}
function combine(a, b) {
  if (a === b) return; const c = COMBO.find(q => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a)); sel = null;
  if (!c) { say('Kedua benda ini tidak bisa digabungkan.|These two do not go together.'); sfx('tick'); return draw(); }
  drop(a); drop(b); F()[c[3]] = 1; give(c[2], c[4]);
}
function detail(id) {
  const x = lvl().item?.[id], d = x?.done?.(F());
  modal(`<h2>${L(ITEMS[id][0])}</h2>${d && !x.text ? d.replace('<svg', '<svg class="big"') : svgI(id, 'itm')}${x?.text ? d : `<p>${L(ITEMS[id][1])}</p>`}<div class="row">${x?.act && !d ? `<button class="btn" data-a="iact" data-id="${id}">${L(x.label)}</button>` : ''}<button class="btn ${x?.act && !d ? 'alt' : ''}" data-a="hold" data-id="${id}">${L('Pakai atau gabungkan|Use or combine')}</button></div>`);
}
function hints() {
  const r = S.run, i = lvl().steps.findIndex(s => !s[0](r.f)), s = lvl().steps[i], n = r.h[i] || 0, cost = [10, 20, 30], nm = ['Arahan umum|General direction', 'Lebih spesifik|More specific', 'Jawaban|The answer'];
  modal(`<h2>${L('Petunjuk|Hints')}</h2><p>${L('Untuk langkahmu sekarang. Koinmu|For your current step. Your coins')}: <b>${+S.coins}</b></p>${[0, 1, 2].map(k => k < n ? `<div class="hint"><span>${typeof s[k + 1] === 'function' ? s[k + 1]() : L(s[k + 1])}</span></div>` : `<div class="hint ${k > n ? 'dim' : ''}"><span><b>${L(nm[k])}</b></span><button class="btn" data-a="buy" data-s="${i}" ${k > n || S.coins < cost[k] ? 'disabled' : ''}>${coin}${cost[k]}</button></div>`).join('')}${n < 3 && S.coins < cost[n] ? `<p>${L('Koin tidak cukup. Dapatkan dari teka-teki harian atau dengan menyelesaikan level.|Not enough coins. Earn them from the daily puzzle or by finishing levels.')}</p>` : ''}`);
}
function win() {
  const r = S.run, l = lvl(), i = r.lv; clearInterval(tick); sayOff();
  const was = S.lv[i], left = l.limit - r.el, bonus = r.free ? 0 : Math.max(0, Math.floor(left / 30) * 2), base = was ? 20 : 50, n = 1 + (r.hu ? 0 : 1) + (!r.late && r.el <= l.limit / 2 ? 1 : 0);
  S.coins += base + bonus; S.stats.win++; S.lv[i] = { best: Math.min(r.el, was?.best ?? 1e9), stars: Math.max(n, was?.stars || 0) }; S.run = null;
  award('first'); const nd = Object.keys(S.lv).length; if (nd >= 10) award('master'); if (nd >= 25) award('half'); if (nd >= LEVELS.length) award('fifty'); if (r.el < 240) award('speed'); if (!r.hu) award('nohint'); if (nd >= 5) award('all'); save(1);
  scr.p = 'esc'; sfx('unlock'); setTimeout(() => sfx('win'), 900);
  $('#app').innerHTML = `<div class="esc"><svg viewBox="0 0 640 700" preserveAspectRatio="xMidYMid slice">${room(l.c, `<rect x="204" y="134" width="232" height="406" fill="#5d3a22" stroke="${K}" stroke-width="3"/><rect x="220" y="150" width="200" height="390" fill="#0b0909"/><g class="lt"><rect x="220" y="150" width="200" height="390" fill="#f7dd8a"/>${E(320, 340, 300, 330, 'url(#g-glow)', 0)}<path d="M220 540H420L560 700H80Z" fill="#f7dd8a" opacity=".5"/></g><g class="me">${E(320, 330, 28, 32, K, 0)}<path d="M276 540L282 400Q290 366 320 366Q350 366 358 400L364 540L340 540L330 640H310L300 540Z" fill="${K}"/></g><g class="dr">${door(220, 150, 200, 390, i % 2 ? '#5f7a72' : '#a06a40').replace(/<rect.*?\/>/, '')}</g>`)}</svg><h1><span>${L('Kamu lolos!|You escaped!')}</span></h1></div>`;
  setTimeout(() => { if (scr.p !== 'esc') return; modal(`<h2>${L(l.name)}</h2><div class="big3">${stars(n)}</div><p>${L(l.end)}</p><table class="sum"><tr><td>${L('Waktu|Time')}</td><td>${mmss(r.el)}</td></tr><tr><td>${L('Hadiah level|Level reward')}</td><td>${base}</td></tr><tr><td>${L('Bonus waktu|Time bonus')}</td><td>${bonus}</td></tr><tr><td>${L('Hint dipakai|Hints used')}</td><td>${r.hu}</td></tr></table><div class="row">${i + 1 < LEVELS.length ? `<button class="btn" data-a="start" data-i="${i + 1}">${L('Level berikutnya|Next level')}</button>` : ''}<button class="btn alt" data-a="menu">${L('Menu level|Level menu')}</button></div>`, '', () => scr.p === 'esc' && show('level')); }, 4000);
}

/* ---------- Teka-teki harian ---------- */
function daily() {
  if (doneToday()) return modal(`<h2>${L('Teka-teki harian|Daily puzzle')}</h2><p>${L('Sudah selesai hari ini. Teka-teki baru muncul besok.|Done for today. A new one appears tomorrow.')}</p><p><b>${+S.daily.streak} ${L('hari beruntun|day streak')}</b></p>`);
  const d = new Date(), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); seed(n); for (let i = 0; i < 4; i++) rn();
  const q = m => rn() * m | 0, mix = a => a.map(x => [rn(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const mk = [
    () => { const c = cipher(n); return { type: 'code', note: 'Ketiga angkanya berbeda.|All three digits differ.', ans: c.ans, deco: clueHtml(c.cl) }; },
    () => ({ type: 'sound', note: 'Dengarkan lalu ulangi. Tombol juga berkedip.|Listen, then repeat. The pads flash too.', mel: [...Array(7)].map(() => q(5)), pads: 5 }),
    () => ({ type: 'pattern', note: 'Tentukan angka berikutnya. Sekali salah, ulang dari awal.|Find the next number. One mistake restarts it.', rounds: [0, 1, 2].map(k => { const a = 2 + q(6), b = 2 + q(3), s = [a]; for (let i = 0; i < 5; i++) s.push(k === 0 ? s[i] + b * (i + 1) : k === 1 ? s[i] * 2 + (b - 3) : i ? s[i] + s[i - 1] : a + b); const v = s.pop(); return { s, a: v, c: mix([v, v + b, v - 1, v + b + 3]) }; }) }),
    () => ({ type: 'pipes', note: 'Ketuk pipa untuk memutarnya sampai air tersambung.|Tap pipes to turn them until the water connects.', seed: n }),
    () => ({ type: 'find', note: 'Temukan lima benda ini.|Find these five things.', t: mix(['candle', 'scis', 'fuse', 'card', 'hook', 'cable', 'bulb', 'rope', 'match', 'handle', 'crow', 'battery']).slice(0, 5), seed: n }),
    () => ({ type: 'levers', note: 'Naikkan semua tuas. Tiap tuas ikut menggerakkan tetangganya.|Raise every lever. Each one also moves its neighbours.', press: [[0, 2], [1, 4], [0, 1, 3], [2, 3], [0, 4, 2]][q(5)] }),
    () => ({ type: 'jigsaw', note: 'Ketuk dua potongan untuk menukarnya.|Tap two pieces to swap them.', pic: `<svg width="300" height="300" viewBox="0 100 640 500" preserveAspectRatio="xMidYMid slice">${LEVELS[n % 5].v[n % 3]({ lite: 1 })}</svg>`, seed: n })
  ];
  puz({ title: 'Teka-teki harian|Daily puzzle', ...mk[n % 7]() }, () => {
    S.daily = { last: day(), n: S.daily.n + 1, streak: S.daily.last === day(-1) ? S.daily.streak + 1 : 1 }; S.coins += 30; award('daily'); if (S.daily.streak >= 3) award('streak'); save(1); if (scr.p !== 'game') show(scr.p); toast(`+30 ${L('koin|coins')}`);
  });
}

/* ---------- Masukan ---------- */
const A = {
  close: closeModal, how, daily, hint: hints, resume: play, prev: () => turn(-1), next: () => turn(1),
  pick: d => S.run?.lv === +d.i ? play() : start(d.i),
  start: d => { onClose = null; closeModal(); start(d.i); }, menu: () => { onClose = null; scr.ch = undefined; closeModal(); show('level'); },
  exit: () => { save(1); clearInterval(tick); show('home'); }, unzoom: () => { S.run.z = null; sayOff(); draw('in'); save(); },
  gset: () => modal(`<h2>${L('Pengaturan|Settings')}</h2><div style="text-align:left">${settings()}</div><div class="row"><button class="btn alt" data-a="how">${L('Cara bermain|How to play')}</button><button class="btn" data-a="start" data-i="${S.run.lv}">${L('Ulangi level|Restart level')}</button></div>`),
  chap: d => { scr.ch = +d.k; show('level'); },
  iact: d => { closeModal(); lvl().item[d.id].act(F()); }, hold: d => { closeModal(); sel = d.id; draw(); say('Sekarang ketuk benda di ruangan, atau barang lain di tas.|Now tap something in the room, or another item in your bag.'); },
  buy: d => { const r = S.run, k = r.h[d.s] || 0; S.coins -= [10, 20, 30][k]; r.h[d.s] = k + 1; r.hu++; S.stats.hint++; const sk = lvl().steps[d.s][4]; if (k === 2 && sk) r.f[sk] = 1; sfx('pick'); save(1); hud(); hints(); },
  see: d => { const id = /^\d+$/.test(d.id) ? +d.id : d.id, q = typeof id === 'number' ? RELICS[id] : ITEMS[id]; modal(`<h2>${L(q[0])}</h2>${svgI(id, 'itm')}<p>${L(q[1])}</p>`); },
  reset: () => modal(`<h2>${L('Hapus semua progres?|Erase all progress?')}</h2><p>${L('Ini tidak bisa dibatalkan.|This cannot be undone.')}</p><div class="row"><button class="btn" data-a="reset2">${L('Ya, hapus|Yes, erase')}</button><button class="btn alt" data-a="close">${L('Batal|Cancel')}</button></div>`),
  reset2: () => { const set = S.set, r = S.r + 1; S = fresh(); S.set = set; S.r = r; save(1); closeModal(); show('home'); }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a],[data-p],[data-set]'); if (!t) { if (e.target.id === 'modal' && !$('#modal .puzzle')) closeModal(); return; }
  if (t.disabled || t.closest('#pz')) return;
  if (t.dataset.p) { sfx('tick'); return show(t.dataset.p); }
  if (t.dataset.set) { const k = t.dataset.set; S.set[k] = k === 'timer' ? t.dataset.v === 'true' : t.dataset.v; if (k === 'timer' && S.run && scr.p === 'game' && !S.run.late) S.run.free = !S.set.timer; document.documentElement.lang = S.set.lang; save(1); if (scr.p === 'game') { play(); A.gset(); } else show(scr.p); return; }
  sfx('tick'); A[t.dataset.a]?.(t.dataset);
});
document.addEventListener('input', e => { const k = e.target.dataset.rng; if (!k) return; S.set[k] = +e.target.value; if (k === 'mus' && padG) padG.gain.value = S.set.mus / 100 * .11; else tone(520, .12, 'triangle', .2); save(); });
// Ketuk, geser layar, dan seret barang
let dn = null, ghost = null, guard = false;
document.addEventListener('pointerdown', e => {
  guard = false;
  if (scr.p !== 'game' || !$('#modal').hidden) return;
  const it = e.target.closest('[data-it]');
  if (it) { dn = { it: it.dataset.it, x: e.clientX, y: e.clientY }; it.releasePointerCapture?.(e.pointerId); }
  else if (e.target.closest('#stage') && !e.target.closest('button')) dn = { x: e.clientX, y: e.clientY };
});
document.addEventListener('pointermove', e => {
  if (!dn?.it) return;
  if (!ghost && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 9) { ghost = document.createElement('div'); ghost.className = 'ghost'; ghost.innerHTML = svgI(dn.it); document.body.append(ghost); }
  if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
});
const endDrag = () => { ghost?.remove(); ghost = null; dn = null; };
document.addEventListener('pointercancel', endDrag);
addEventListener('resize', () => { if (scr.p === 'game') draw(); });
document.addEventListener('pointerup', e => {
  if (!dn) return; guard = true; setTimeout(() => guard = false, 350); const d = dn, drag = !!ghost; endDrag();
  const at = document.elementFromPoint(e.clientX, e.clientY), slot = at?.closest('[data-it]'), hot = at?.closest('#stage [data-h]');
  if (d.it) {
    if (!drag) { if (sel && sel !== d.it) return combine(sel, d.it); if (sel === d.it) { sel = null; return draw(); } return detail(d.it); }
    if (slot) return combine(d.it, slot.dataset.it); if (hot) return act(hot.dataset.h, d.it); return;
  }
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { if (!S.run.z) turn(dx < 0 ? 1 : -1); return; }
  if (Math.hypot(dx, dy) > 16) return;
  if (hot) act(hot.dataset.h, sel); else { sayOff(); if (sel) { sel = null; draw(); } }
});
// Ketukan ruangan ditangani di pointerup; klik susulannya jangan sampai mengenai panel yang baru muncul
document.addEventListener('click', e => { if (guard) { guard = false; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('keydown', e => {
  const open = !$('#modal').hidden;
  if (open) { if (e.key === 'Escape') closeModal(); else $('#pz')?.keyh?.(e); return; }
  if (scr.p !== 'game') return;
  if (e.key === 'ArrowLeft' && !S.run.z) turn(-1); else if (e.key === 'ArrowRight' && !S.run.z) turn(1); else if (e.key === 'Escape' && S.run.z) A.unzoom();
  else if (e.key === 'Enter' || e.key === ' ') { const h = document.activeElement?.closest?.('[data-h]'), i = document.activeElement?.closest?.('[data-it]'); if (h) { e.preventDefault(); act(h.dataset.h, sel); } else if (i) { e.preventDefault(); sel && sel !== i.dataset.it ? combine(sel, i.dataset.it) : detail(i.dataset.it); } }
});

// Muat versi baru tanpa kehilangan permainan
const boot = d => { if (d?.S && d.S.t > S.t) S = fill(d.S); document.documentElement.lang = S.set.lang; d?.game && S.run ? play() : show('home'); sync(); };
window.claude?.hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)), game: scr.p === 'game' }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
