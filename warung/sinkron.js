'use strict';
/* Sinkronisasi dengan Firebase lewat REST, tanpa pustaka tambahan.
 *
 * Data di perangkat tetap yang utama, jadi aplikasi jalan tanpa internet. Setiap catatan yang berubah
 * ditandai "kotor", lalu dikirim saat ada internet. Satu catatan = satu dokumen warung/{uid}/data/{jenis_id}.
 * Jika catatan yang sama diubah di dua perangkat, kiriman terakhir yang dipakai.
 *
 * Stok berbeda: dua HP bisa menjual barang yang sama bersamaan. Karena itu tiap perangkat menulis
 * angkanya sendiri (st.{perangkat}), dan stok = jumlah semuanya. Mengirim ulang tidak menghitung dua kali.
 *
 * apiKey ini memang untuk umum. Yang melindungi data adalah login dan warung-firebase/firestore.rules. */
const FIREBASE = { apiKey: 'AIzaSyD0sEcG62GgkcJp3tWMJVOxYJ7GYo6T4f4', projectId: 'warung-39b22' };
const DB = `projects/${FIREBASE.projectId}/databases/(default)/documents`;
const KUNCI_S = 'warung-sinkron';
const JENIS_DATA = ['barang', 'trx', 'pelanggan', 'bon', 'keluar', 'kasir', 'mutasi', 'chat'];
// Naikkan jika JENIS_DATA bertambah: perangkat yang baru diperbarui lalu mengambil ulang semua data,
// karena versi lamanya melewatkan jenis yang belum dikenal.
const SKEMA = 3;
const JEDA = 15000;

const acak = () => 'd' + Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join('');
// uid = akun yang masuk, warung = uid pemilik data. Untuk pemilik keduanya sama.
function bacaS() {
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI_S)) || null;
    return s?.uid ? { warung: s.uid, peran: 'pemilik', nama: '', ...s } : s;
  } catch { return null; }
}
const tulisS = s => localStorage.setItem(KUNCI_S, JSON.stringify(s));
let tokenId = '', tokenHabis = 0;
let galatS = ''; // '', 'offline', 'login', 'izin', 'kuota', 'lain'
let galatChat = false; // chat ditolak aturan Firestore lama
let sedangS = false;

/* ---------- Peran kasir ---------- */
// Batas yang sama juga dipasang di warung-firebase/firestore.rules. Tetap berlaku setelah keluar,
// supaya kasir tidak bisa membukanya dengan keluar dari akun.
const HANYA_PEMILIK = 'Hanya pemilik warung yang bisa melakukan ini.';
const KHUSUS_PEMILIK = new Set(['barang-baru', 'barang-ubah', 'barang-hapus', 'stok', 'contoh', 'trx-batal', 'keluar-ubah', 'keluar-hapus', 'cadangkan', 'pulihkan', 'dompet', 'mutasi-hapus', 'chat-hapus']);
const adalahKasir = () => bacaS()?.peran === 'kasir';
function bolehKasir(lama) {
  const baru = potong(data);
  for (const k of lama.isi.keys()) if (!baru.has(k)) return false;
  for (const [k, v] of baru) {
    if (lama.isi.get(k) === v) continue;
    const j = pisah(k)[0], tambah = !lama.isi.has(k);
    if (!(['pelanggan', 'kasir'].includes(j) || (tambah && ['trx', 'bon', 'keluar', 'chat'].includes(j)))) return false;
  }
  return data.barang.every(b => b.stok <= lama.stok.get(b.id));
}

/* ---------- Mencatat perubahan ---------- */
const kunciToko = 'toko_1';
// Peta kunci -> isi setiap catatan, tanpa stok.
function potong(d) {
  const p = new Map([[kunciToko, JSON.stringify(d.toko)]]);
  for (const j of JENIS_DATA) for (const x of d[j]) p.set(`${j}_${x.id}`, JSON.stringify(j === 'barang' ? { ...x, stok: undefined } : x));
  return p;
}
const potretStok = d => new Map(d.barang.map(b => [b.id, b.stok]));
const tandai = (s, k) => { s.kotor[k] = (s.kotor[k] || 0) + 1; };

// Dipanggil ubah() sebelum dan sesudah data berubah. Mengembalikan keadaan sinkron baru, atau null jika belum pernah login.
const sebelumUbah = () => (bacaS()?.uid ? { isi: potong(data), stok: potretStok(data) } : null);
function catatUbah(lama) {
  const s = lama && bacaS();
  if (!s?.uid) return;
  const baru = potong(data);
  for (const [k, v] of baru) if (lama.isi.get(k) !== v) tandai(s, k);
  for (const k of lama.isi.keys()) if (!baru.has(k)) tandai(s, k);
  for (const b of data.barang) {
    const beda = b.stok - (lama.stok.get(b.id) || 0);
    if (!beda) continue;
    const st = s.st[b.id] ||= {};
    st[s.dev] = Math.round(((st[s.dev] || 0) + beda) * 1e9) / 1e9;
    tandai(s, `stok_${b.id}`);
  }
  tulisS(s);
  segeraSinkron();
}
function catatFoto(id) {
  const s = bacaS();
  if (!s?.uid) return;
  tandai(s, `foto_${id}`);
  tulisS(s);
  segeraSinkron();
}

/* ---------- Jaringan ---------- */
class GalatS extends Error {
  constructor(jenis, pesan) { super(pesan || jenis); this.jenis = jenis; }
}
async function minta(url, isi, kepala = {}) {
  let r, j;
  try {
    r = await fetch(url, { method: 'POST', body: isi, headers: { 'Content-Type': 'application/json', ...kepala }, signal: AbortSignal.timeout(25000) });
    j = await r.json();
  } catch { throw new GalatS('offline'); }
  if (r.ok) return j;
  const e = (Array.isArray(j) ? j[0] : j)?.error || {};
  throw new GalatS(r.status === 403 ? 'izin' : r.status === 401 ? 'login' : r.status === 429 ? 'kuota' : 'lain', e.message);
}
async function masukAkun(email, sandi) {
  try {
    return await minta(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE.apiKey}`,
      JSON.stringify({ email, password: sandi, returnSecureToken: true }));
  } catch (e) {
    if (e.jenis === 'offline') throw new Error('Tidak ada internet. Coba lagi nanti.');
    if (/TOO_MANY/.test(e.message)) throw new Error('Terlalu banyak percobaan. Tunggu beberapa menit.');
    if (/INVALID|NOT_FOUND|MISSING/.test(e.message)) throw new Error('Email atau sandi salah.');
    if (/DISABLED/.test(e.message)) throw new Error('Akun ini dinonaktifkan.');
    throw new Error('Gagal masuk: ' + e.message);
  }
}
async function ambilToken() {
  if (tokenId && Date.now() < tokenHabis) return tokenId;
  const s = bacaS();
  if (!s?.segar) throw new GalatS('login');
  let j;
  try {
    j = await minta(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE.apiKey}`,
      new URLSearchParams({ grant_type: 'refresh_token', refresh_token: s.segar }), { 'Content-Type': 'application/x-www-form-urlencoded' });
  } catch (e) {
    throw /TOKEN|USER/.test(e.message) ? new GalatS('login') : e;
  }
  const kini = bacaS();
  if (kini?.segar !== s.segar) throw new GalatS('login'); // keluar atau ganti akun saat menunggu
  kini.segar = j.refresh_token;
  tulisS(kini);
  simpanToken(j.id_token, j.expires_in);
  return tokenId;
}
function simpanToken(t, detik) {
  tokenId = t;
  tokenHabis = Date.now() + (Number(detik) - 120) * 1000;
}
async function firestore(jalur, isi) {
  const token = await ambilToken();
  try {
    return await minta(`https://firestore.googleapis.com/v1/${jalur}`, JSON.stringify(isi), { Authorization: `Bearer ${token}` });
  } catch (e) {
    if (e.jenis === 'login') tokenId = '';
    throw e;
  }
}

/* ---------- Kirim ---------- */
const pisah = k => { const i = k.indexOf('_'); return [k.slice(0, i), k.slice(i + 1)]; };
function tulisan(s, dok, bagian) {
  const [j, id] = pisah(dok), f = { j: { stringValue: j }, id: { stringValue: id } }, mask = ['j', 'id'];
  if (bagian.has('isi')) {
    const x = j === 'toko' ? data.toko : j === 'foto' ? foto.get(id) : cariId(data[j], id);
    f.v = { stringValue: x === undefined ? '' : j === 'foto' ? x : JSON.stringify(j === 'barang' ? { ...x, stok: undefined } : x) };
    f.h = { booleanValue: x === undefined };
    mask.push('v', 'h');
    if (j === 'chat' && x) { f.oleh = { stringValue: x.uid }; mask.push('oleh'); }
  }
  if (bagian.has('stok')) {
    f.st = { mapValue: { fields: { [s.dev]: { doubleValue: s.st[id]?.[s.dev] || 0 } } } };
    f.dev = { stringValue: s.dev };
    mask.push(`st.${s.dev}`, 'dev');
  }
  return { update: { name: `${DB}/warung/${s.warung}/data/${encodeURIComponent(dok)}`, fields: f }, updateMask: { fieldPaths: mask },
    updateTransforms: [{ fieldPath: 'ubah', setToServerValue: 'REQUEST_TIME' }] };
}
// Chat dikirim terpisah: satu catatan yang ditolak menggagalkan seluruh kiriman, dan penjualan tidak boleh ikut tertahan.
async function kirimKotor(uid, chat = false) {
  for (;;) {
    const s = bacaS();
    if (s?.uid !== uid) return;
    const dok = new Map(), dikirim = {};
    let besar = 0;
    for (const [k, versi] of Object.entries(s.kotor)) {
      const [j, id] = pisah(k), nama = j === 'stok' ? `barang_${id}` : k;
      if ((j === 'chat') !== chat) continue;
      // Sisa pesan kasir lain di HP yang sama hanya boleh dikirim oleh akunnya sendiri.
      if (chat && s.peran === 'kasir' && cariId(data.chat, id)?.uid !== s.uid) continue;
      if (!dok.has(nama) && (dok.size >= 200 || besar > 3e6)) continue;
      if (!dok.has(nama)) dok.set(nama, new Set());
      dok.get(nama).add(j === 'stok' ? 'stok' : 'isi');
      if (j === 'foto') besar += foto.get(id)?.length || 0;
      dikirim[k] = versi;
    }
    if (!dok.size) return;
    await firestore(`${DB}:commit`, { writes: [...dok].map(([nama, b]) => tulisan(s, nama, b)) });
    const kini = bacaS();
    if (kini?.uid !== uid) return;
    // Yang berubah lagi selama pengiriman tetap kotor.
    for (const k in dikirim) if (kini.kotor[k] === dikirim[k]) delete kini.kotor[k];
    tulisS(kini);
  }
}

/* ---------- Ambil ---------- */
const uraiDok = d => {
  const f = d.fields || {}, st = {};
  for (const [k, v] of Object.entries(f.st?.mapValue?.fields || {})) st[k] = Number(v.doubleValue ?? v.integerValue) || 0;
  // Jenis dan id diambil dari nama dokumen, karena itulah yang dijaga aturan Firestore.
  const [j, id] = pisah(decodeURIComponent(d.name.slice(d.name.lastIndexOf('/') + 1)));
  return { j, id, v: f.v?.stringValue, h: !!f.h?.booleanValue, st, oleh: f.oleh?.stringValue };
};
async function ambilHalaman(warung, posisi) {
  const q = { from: [{ collectionId: 'data' }], orderBy: [{ field: { fieldPath: 'ubah' } }, { field: { fieldPath: '__name__' } }], limit: 300 };
  if (posisi.nama) q.startAt = { values: [{ timestampValue: posisi.t }, { referenceValue: posisi.nama }], before: false };
  else if (posisi.t) q.startAt = { values: [{ timestampValue: posisi.t }], before: true };
  const r = await firestore(`${DB}/warung/${warung}:runQuery`, { structuredQuery: q });
  const dok = r.filter(x => x.document).map(x => x.document), akhir = dok.at(-1);
  // Mundur 30 detik dari waktu server, supaya kiriman yang terlambat masuk tidak terlewat.
  const baca = new Date(Date.parse(r.at(-1).readTime) - 30000).toISOString();
  return { dok: dok.map(uraiDok), penuh: dok.length === 300, posisi: akhir && { t: akhir.fields.ubah.timestampValue, nama: akhir.name }, baca };
}
function gabungDok(d, s, daftar) {
  const masuk = { versi: 1, toko: d.toko };
  for (const j of JENIS_DATA) masuk[j] = [];
  const hapus = new Set(), stokBerubah = new Set();
  for (const x of daftar) {
    if (!x.j || !x.id || x.j === 'foto') continue;
    if (x.j === 'barang') {
      const st = s.st[x.id] ||= {};
      for (const [dev, n] of Object.entries(x.st)) if (dev !== s.dev || !s.kotor[`stok_${x.id}`]) st[dev] = n;
      stokBerubah.add(x.id);
    }
    if (s.kotor[`${x.j}_${x.id}`] || (x.v === undefined && !x.h)) continue;
    if (x.h) { hapus.add(`${x.j}_${x.id}`); continue; }
    let isi;
    try { isi = JSON.parse(x.v); } catch { continue; }
    if (x.j === 'toko') masuk.toko = isi;
    else if (JENIS_DATA.includes(x.j)) masuk[x.j].push(x.j === 'chat' ? { ...isi, id: x.id, uid: x.oleh } : { ...isi, id: x.id });
  }
  const rapi = rapikan(masuk);
  d.toko = rapi.toko;
  for (const j of JENIS_DATA) {
    const peta = new Map(d[j].map(x => [x.id, x]));
    for (const x of rapi[j]) peta.set(x.id, j === 'barang' ? { ...x, stok: peta.get(x.id)?.stok || 0 } : x);
    for (const id of peta.keys()) if (hapus.has(`${j}_${id}`)) peta.delete(id);
    d[j] = [...peta.values()];
  }
  for (const b of d.barang) if (stokBerubah.has(b.id)) b.stok = rapiStok(b, Object.values(s.st[b.id]).reduce((j, n) => j + n, 0));
}
async function terapkanFoto(daftar, s) {
  const f = daftar.filter(x => x.j === 'foto' && x.id && !s.kotor[`foto_${x.id}`] && (x.h || FOTO_SAH.test(x.v)));
  if (!f.length) return;
  await tulisFoto(st => { for (const x of f) if (x.h) st.delete(x.id); else st.put(x.v, x.id); });
  for (const x of f) if (x.h) foto.delete(x.id); else foto.set(x.id, x.v);
}
async function tarik(uid) {
  for (;;) {
    const p = bacaS();
    if (p?.uid !== uid) return;
    const h = await ambilHalaman(p.warung, p.posisi);
    await terapkanFoto(h.dok, bacaS() || p);
    // Mulai sini tanpa await: baca, gabung, dan simpan dalam satu langkah.
    const s = bacaS();
    if (s?.uid !== uid) return;
    if (h.dok.length) {
      const d = muat(), sebelum = JSON.stringify(d);
      gabungDok(d, s, h.dok);
      const teks = JSON.stringify(d);
      if (teks !== sebelum) localStorage.setItem(KUNCI, teks);
      data = d;
      if (teks !== sebelum || h.dok.some(x => x.j === 'foto')) gambarNanti();
    }
    s.posisi = h.penuh ? h.posisi : { t: h.baca };
    s.terakhir = Date.now();
    tulisS(s);
    if (!h.penuh) return;
  }
}

/* ---------- Penggerak ---------- */
let tundaS;
function segeraSinkron() {
  gambarStatus();
  clearTimeout(tundaS);
  tundaS = setTimeout(sinkron, 800);
}
async function sinkron() {
  const s = bacaS();
  if (!s?.uid || !s.segar || sedangS) return gambarStatus();
  sedangS = true;
  try {
    // Hanya satu tab yang menyinkronkan pada satu waktu.
    const kerja = async kunci => {
      if (!kunci) return;
      await fotoSiap;
      await kirimKotor(s.uid);
      try { await kirimKotor(s.uid, true); galatChat = false; } catch (e) { if (e.jenis !== 'izin') throw e; galatChat = true; }
      await tarik(s.uid);
      galatS = '';
    };
    if (navigator.locks) await navigator.locks.request(KUNCI_S, { ifAvailable: true }, kerja); else await kerja(true);
  } catch (e) {
    galatS = e.jenis || 'lain';
    if (!e.jenis) console.error(e);
  } finally {
    sedangS = false;
    gambarStatus();
    gambarChat();
  }
}
// Jangan gambar ulang saat jumlah di keranjang sedang diketik.
let tundaGambar = false;
function gambarNanti() {
  if (document.activeElement?.dataset?.qty) tundaGambar = true; else gambar();
}
function statusS() {
  const s = bacaS();
  if (!s?.uid) return null;
  if (!s.segar || galatS === 'login') return ['Perlu masuk lagi', 'awas'];
  const n = Object.keys(s.kotor).filter(k => !k.startsWith('chat_')).length;
  if (galatS === 'izin') return [s.peran === 'kasir' ? 'Akses dicabut pemilik' : 'Aturan Firebase belum dipasang', 'awas'];
  if (galatS === 'kuota') return ['Kuota gratis hari ini habis', 'awas'];
  if (galatS === 'offline' || !navigator.onLine) return [n ? `Offline, ${n} belum terkirim` : 'Offline', 'awas'];
  if (galatS) return ['Sinkron gagal, dicoba lagi', 'awas'];
  return n ? ['Mengirim...', ''] : s.terakhir ? ['Tersinkron', ''] : ['Menyambung...', ''];
}
function gambarStatus() {
  const st = statusS(), el = $('#statusSinkron');
  el.hidden = !st;
  if (st) { el.textContent = st[0]; el.className = 'status-sinkron ' + st[1]; }
  const rinci = $('#rincianSinkron');
  if (rinci) rinci.textContent = st ? st[0] + (bacaS().terakhir ? `, terakhir ${tgl(bacaS().terakhir)} ${jam(bacaS().terakhir)}` : '') : '';
}

/* ---------- Masuk dan keluar ---------- */
const htmlSinkron = () => {
  const s = bacaS(), masuk = s?.uid && s.segar;
  return `<h3 class="sub">Sinkron online</h3>${masuk ? `<p class="kecil"><b>${esc(s.email)}</b>${s.peran === 'kasir' ? ` (kasir: ${esc(s.nama)})` : ' (pemilik)'}<br><span id="rincianSinkron" class="redup"></span></p>
    <div class="tombol">${s.peran === 'pemilik' ? '<button data-act="atur-kasir">Akun kasir</button>' : ''}<button data-act="sinkron-sekarang">Sinkronkan sekarang</button><button data-act="keluar-akun">Keluar</button></div>`
    : `<p class="kecil redup">Masuk dengan akun yang sama di semua perangkat, supaya datanya sama dan tidak hilang kalau HP rusak.</p><div class="tombol"><button class="utama" data-act="masuk-akun">Masuk akun</button></div>`}`;
};
function dlgMasuk() {
  buka(`<h2 id="dlgJudul">Masuk akun warung</h2><form data-form="masuk" novalidate><div class="isian">
    <label class="penuh">Email<input name="email" type="email" value="${esc(bacaS()?.email)}" autocomplete="username"></label>
    <label class="penuh">Sandi<input name="sandi" type="password" autocomplete="current-password"></label></div>
    <p class="kecil redup">Pakai akun yang dibuat di Firebase, menu Authentication, bagian Users.</p>
    <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Masuk</button></div></form>`);
}
// Email yang didaftarkan pemilik sebagai kasir masuk ke warung pemilik itu; selain itu pemilik warungnya sendiri.
const alamatAnggota = email => `${DB}/anggota/${email.toLowerCase()}`;
async function cariPeran(uid, email) {
  const [r] = await firestore(`${DB}:batchGet`, { documents: [alamatAnggota(email)] });
  const f = r.found?.fields;
  return f ? { warung: f.warung.stringValue, peran: 'kasir', nama: f.nama?.stringValue || email } : { warung: uid, peran: 'pemilik', nama: '' };
}
async function dlgKasir(pesan = '') {
  buka(`<h2 id="dlgJudul">Akun kasir</h2><p class="kecil redup">Kasir bisa berjualan, mencatat kasbon dan pengeluaran, serta buka dan tutup kasir. Kasir tidak bisa mengubah barang, stok, atau harga, membatalkan transaksi, dan melihat laba.</p><br>
    <div id="daftarKasir" class="redup">Memuat...</div>
    <h3 class="sub">Tambah kasir</h3><p class="kecil redup">Buat dulu akunnya di Firebase: Authentication, Users, Add user. Lalu tulis email yang sama di sini.</p><br>
    <form data-form="kasirBaru" novalidate><div class="isian"><label class="penuh">Nama kasir<input name="nama" autocomplete="off"></label><label class="penuh">Email<input name="email" type="email" autocomplete="off"></label></div>
    <p class="galat" role="alert"></p><div class="tombol"><button type="button" data-act="tutup">Tutup</button><button class="utama">Tambah kasir</button></div></form>`);
  if (pesan) toast(pesan);
  let isi;
  try {
    const r = await firestore(`${DB}:runQuery`, { structuredQuery: { from: [{ collectionId: 'anggota' }], where: { fieldFilter: { field: { fieldPath: 'warung' }, op: 'EQUAL', value: { stringValue: bacaS().uid } } } } });
    const k = r.filter(x => x.document).map(x => ({ email: x.document.name.slice(x.document.name.lastIndexOf('/') + 1), nama: x.document.fields.nama?.stringValue }));
    isi = k.length ? `<ul class="daftar">${k.map(x => `<li class="baris"><div><b>${esc(x.nama)}</b><div class="kecil redup">${esc(x.email)}</div></div><button class="bahaya" data-act="kasir-hapus" data-id="${esc(x.email)}">Cabut</button></li>`).join('')}</ul>` : 'Belum ada kasir.';
  } catch (e) { isi = esc(galatKasir(e)); }
  if ($('#daftarKasir')) $('#daftarKasir').innerHTML = isi;
}
const galatKasir = e => e.jenis === 'izin' ? 'Ditolak Firebase. Pasang dulu aturan Firestore yang terbaru.' : e.jenis === 'offline' ? 'Tidak ada internet.' : 'Gagal. Coba lagi.';

let calon = null; // login pertama yang menunggu pilihan pengguna
const adaIsi = () => JENIS_DATA.some(j => data[j].length);
async function mulaiAkun(akun, email) {
  simpanToken(akun.idToken, akun.expiresIn);
  const lama = bacaS();
  let p;
  try { p = await cariPeran(akun.localId, email); } catch (e) {
    tokenId = '';
    throw new Error(e.jenis === 'izin' ? 'Login berhasil, tetapi aturan Firestore terbaru belum dipasang.' : 'Data online belum bisa dibaca. Periksa internet lalu coba lagi.');
  }
  if (lama?.warung === p.warung) { // warung yang sama: lanjutkan, perubahan selama keluar ikut terkirim
    if (p.peran === 'kasir' && lama.peran !== 'kasir' && Object.keys(lama.kotor).length) {
      tokenId = '';
      throw new Error('Masih ada perubahan pemilik yang belum terkirim. Masuk sebagai pemilik dulu sampai Tersinkron.');
    }
    tulisS({ ...lama, ...p, uid: akun.localId, segar: akun.refreshToken, email });
    gambar();
    galatS = '';
    tutup();
    toast('Berhasil masuk');
    return sinkron();
  }
  const daftar = [];
  let posisi = {}, h;
  const lamaS = localStorage.getItem(KUNCI_S);
  try {
    // ambilToken memakai token yang baru disimpan, jadi keadaan lama belum perlu diganti.
    do { h = await ambilHalaman(p.warung, posisi); daftar.push(...h.dok); posisi = h.posisi; } while (h.penuh);
  } catch (e) {
    tokenId = '';
    if (localStorage.getItem(KUNCI_S) !== lamaS && lamaS) localStorage.setItem(KUNCI_S, lamaS);
    throw new Error(e.jenis === 'izin' ? 'Login berhasil, tetapi aturan Firestore belum dipasang. Pasang dulu aturannya di Firebase.' : 'Data online belum bisa dibaca. Periksa internet lalu coba lagi.');
  }
  calon = { daftar, s: { ...p, skema: SKEMA, uid: akun.localId, segar: akun.refreshToken, email, dev: acak(), kotor: {}, st: {}, posisi: { t: h.baca }, terakhir: Date.now() } };
  const hidup = daftar.filter(x => JENIS_DATA.includes(x.j) && !x.h);
  if (p.peran === 'kasir') {
    if (!adaIsi()) return pasangAkun('ganti');
    return buka(`<h2 id="dlgJudul">Masuk sebagai kasir</h2><p>Data di perangkat ini (${data.barang.length} barang, ${data.trx.length} transaksi) akan <b>diganti</b> dengan data warung.</p>
      <div class="tombol"><button data-act="cadangkan">Unduh cadangan dulu</button><button data-act="tutup">Batal</button><button class="utama" data-act="akun-ganti">Lanjutkan</button></div>`);
  }
  if (!hidup.length || !adaIsi()) return pasangAkun(hidup.length ? 'ganti' : 'gabung');
  const n = j => hidup.filter(x => x.j === j).length;
  buka(`<h2 id="dlgJudul">Data mana yang dipakai?</h2><p>Akun ini sudah punya data online: <b>${n('barang')} barang dan ${n('trx')} transaksi</b>.<br>
    Perangkat ini punya <b>${data.barang.length} barang dan ${data.trx.length} transaksi</b>.</p><br>
    <div class="pilih-satuan"><button data-act="akun-ganti"><span><b>Pakai data online</b><br><span class="kecil redup">Data di perangkat ini diganti. Pilih ini kalau isinya hanya percobaan.</span></span></button>
    <button data-act="akun-gabung"><span><b>Gabungkan keduanya</b><br><span class="kecil redup">Semua catatan disatukan. Barang yang dibuat terpisah di dua perangkat akan muncul dua kali.</span></span></button></div>
    <div class="tombol"><button data-act="cadangkan">Unduh cadangan dulu</button><button data-act="tutup">Batal</button></div>`);
}
async function pasangAkun(cara) {
  const { daftar, s } = calon;
  calon = null;
  if (cara === 'ganti') await tulisFoto(st => st.clear()).then(() => foto.clear());
  const d = cara === 'ganti' ? kosong() : muat();
  if (cara === 'gabung') {
    const online = new Set(daftar.map(x => `${x.j}_${x.id}`));
    for (const k of potong(d).keys()) if (!online.has(k)) tandai(s, k);
    for (const b of d.barang) if (!online.has(`barang_${b.id}`)) { s.st[b.id] = { [s.dev]: b.stok }; tandai(s, `stok_${b.id}`); }
    for (const id of foto.keys()) if (!online.has(`foto_${id}`)) tandai(s, `foto_${id}`);
  }
  await terapkanFoto(daftar, s);
  gabungDok(d, s, daftar);
  try {
    localStorage.setItem(KUNCI, JSON.stringify(d));
    tulisS(s);
  } catch {
    data = muat();
    gambar();
    return toast('Penyimpanan perangkat penuh, akun belum tersambung.');
  }
  data = d;
  galatS = '';
  keranjang.clear();
  gambar();
  tutup();
  toast('Akun tersambung. Data akan sama di semua perangkat.');
  return sinkron();
}
function keluarAkun() {
  const s = bacaS(), n = Object.keys(s.kotor).length;
  if (!confirm(`Keluar dari akun?${n ? ` Ada ${n} perubahan yang belum terkirim, dan baru dikirim setelah masuk lagi.` : ''} Data di perangkat ini tetap ada.`)) return;
  s.segar = '';
  tulisS(s);
  tokenId = '';
  gambarStatus();
  aksi.pengaturan();
}

function mulaiSinkron() {
  Object.assign(aksi, {
    'masuk-akun': dlgMasuk,
    'atur-kasir': () => dlgKasir(),
    'kasir-hapus': async el => {
      if (!confirm(`Cabut akses ${el.dataset.id}?`)) return;
      try { await firestore(`${DB}:commit`, { writes: [{ delete: alamatAnggota(el.dataset.id) }] }); dlgKasir('Akses kasir dicabut'); } catch (e) { galat(galatKasir(e)); }
    },
    'keluar-akun': keluarAkun,
    'sinkron-sekarang': () => sinkron(),
    'akun-ganti': () => pasangAkun('ganti'),
    'akun-gabung': () => pasangAkun('gabung'),
  });
  kirim.masuk = async f => {
    if (sibuk) return;
    const email = f.email.value.trim(), sandi = f.sandi.value;
    if (!email || !sandi) return galat('Isi email dan sandi.');
    sibuk = true;
    galat('Sebentar, sedang masuk...');
    try {
      await fotoSiap;
      await mulaiAkun(await masukAkun(email, sandi), email);
    } catch (e) { galat(e.message); } finally { sibuk = false; }
  };
  kirim.kasirBaru = async f => {
    if (sibuk) return;
    const nama = f.nama.value.trim(), email = f.email.value.trim().toLowerCase();
    if (!nama) return galat('Isi nama kasir.');
    if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) return galat('Emailnya belum benar.');
    if (email === bacaS().email.toLowerCase()) return galat('Ini email Anda sendiri. Pakai email lain untuk kasir.');
    sibuk = true;
    try {
      const teks = x => ({ stringValue: x });
      await firestore(`${DB}:commit`, { writes: [{ update: { name: alamatAnggota(email), fields: { warung: teks(bacaS().uid), peran: teks('kasir'), nama: teks(nama) } } }] });
      dlgKasir('Kasir ditambahkan');
    } catch (e) { galat(galatKasir(e)); } finally { sibuk = false; }
  };
  document.addEventListener('focusout', () => setTimeout(() => {
    if (tundaGambar && !document.activeElement?.dataset?.qty) { tundaGambar = false; gambar(); }
  }));
  const s = bacaS();
  if (s?.uid && s.skema !== SKEMA) tulisS({ ...s, skema: SKEMA, posisi: {} });
  addEventListener('online', sinkron);
  addEventListener('offline', gambarStatus);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sinkron(); });
  setInterval(() => { if (!document.hidden) sinkron(); }, JEDA);
  sinkron();
}
