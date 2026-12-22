'use strict';

/* ---------- Bantuan ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const rp = n => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const angka = n => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 3 });
const bulat = n => Math.round(n * 1000) / 1000;
// Isian uang: hanya digit. Isian jumlah: boleh koma, misalnya 0,25 kg.
const bacaUang = s => Number(String(s).replace(/\D/g, '')) || 0;
const bacaJumlah = s => {
  const n = Number(String(s).trim().replace(',', '.'));
  return Number.isFinite(n) ? bulat(n) : NaN;
};
const isiUang = n => (n ? Number(n).toLocaleString('id-ID') : '');
const isiJumlah = n => String(n).replace('.', ',');
const awalHari = (mundur = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - mundur).getTime();
};
const tgl = t => new Date(t).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const jam = t => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const nomorWa = hp => {
  const d = String(hp || '').replace(/\D/g, '');
  return d.startsWith('0') ? '62' + d.slice(1) : d;
};
const inputTgl = t => {
  const d = new Date(t), dua = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
};
// "biaya" mengurangi untung bersih. Belanja stok tidak, karena modal barang sudah dihitung
// saat barangnya terjual. Uang pribadi juga bukan biaya usaha.
const JENIS = {
  stok: { nama: 'Belanja stok' }, listrik: { nama: 'Listrik & air', biaya: true }, perlengkapan: { nama: 'Plastik & perlengkapan', biaya: true },
  transport: { nama: 'Transport', biaya: true }, gaji: { nama: 'Gaji', biaya: true }, sewa: { nama: 'Sewa', biaya: true },
  lain: { nama: 'Biaya lainnya', biaya: true }, pribadi: { nama: 'Diambil pribadi' },
};
// Asal uang pengeluaran. Laci dan tunai sama-sama uang tunai, tetapi hanya laci yang masuk hitungan tutup kasir.
const DARI = { laci: 'Laci kasir', tunai: 'Uang tunai di luar laci', rekening: 'Rekening/QRIS' };
const MUTASI = { awal: 'Saldo awal', tambah: 'Uang masuk', pindah: 'Pindah uang', sesuai: 'Penyesuaian saldo' };
const METODE = { tunai: 'Tunai', qris: 'QRIS/Transfer', kasbon: 'Kasbon' };

let waktuToast;
function toast(pesan) {
  $('#toast').textContent = pesan;
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => { $('#toast').textContent = ''; }, 3500);
}

/* ---------- Data ---------- */
const KUNCI = 'warung-data';
const kosong = () => ({ versi: 1, toko: { nama: 'Warung Saya', alamat: '' }, barang: [], trx: [], pelanggan: [], bon: [], keluar: [], kasir: [], mutasi: [], chat: [] });

// Merapikan data dari penyimpanan atau file cadangan. Melempar galat jika bentuknya salah.
function rapikan(d) {
  if (!d || typeof d !== 'object' || d.versi !== 1) throw new Error('Format data tidak dikenal');
  for (const k of ['barang', 'trx', 'pelanggan', 'bon']) if (!Array.isArray(d[k])) throw new Error('Data tidak lengkap');
  const n = x => (Number.isFinite(Number(x)) ? Number(x) : 0);
  const s = x => String(x ?? '');
  const larik = x => (Array.isArray(x) ? x : []); // bagian yang belum ada di data versi lama
  return {
    versi: 1,
    toko: { nama: s(d.toko?.nama) || 'Warung Saya', alamat: s(d.toko?.alamat) },
    barang: d.barang.map(b => ({ id: s(b.id), nama: s(b.nama), kategori: s(b.kategori), satuan: s(b.satuan) || 'pcs', barcode: s(b.barcode), beli: n(b.beli), jual: n(b.jual), stok: n(b.stok), min: n(b.min),
      grosirMin: n(b.grosirMin), grosirHarga: n(b.grosirHarga),
      ecerNama: s(b.ecerNama), ecerIsi: n(b.ecerIsi), ecerHarga: n(b.ecerHarga),
      paket: larik(b.paket).map(p => ({ id: s(p.id), nama: s(p.nama), isi: n(p.isi) || 1, harga: n(p.harga) })) })),
    trx: d.trx.map(t => ({
      id: s(t.id), waktu: n(t.waktu), total: n(t.total), bayar: n(t.bayar), metode: METODE[t.metode] ? t.metode : 'tunai',
      pelangganId: s(t.pelangganId), batal: !!t.batal, waktuBatal: n(t.waktuBatal), oleh: s(t.oleh),
      items: larik(t.items).map(i => ({ id: s(i.id), nama: s(i.nama), satuan: s(i.satuan), jual: n(i.jual), beli: n(i.beli), qty: n(i.qty), isi: n(i.isi) || 1, dasar: s(i.dasar) || s(i.satuan) })),
    })),
    pelanggan: d.pelanggan.map(p => ({ id: s(p.id), nama: s(p.nama), hp: s(p.hp) })),
    bon: d.bon.map(b => ({ id: s(b.id), pelangganId: s(b.pelangganId), waktu: n(b.waktu), jumlah: n(b.jumlah), trxId: s(b.trxId), catatan: s(b.catatan), metode: b.metode === 'qris' ? 'qris' : 'tunai' })),
    keluar: larik(d.keluar).map(k => ({ id: s(k.id), waktu: n(k.waktu), jumlah: n(k.jumlah), jenis: Object.hasOwn(JENIS, s(k.jenis)) ? s(k.jenis) : 'lain', catatan: s(k.catatan), laci: k.dari ? k.dari === 'laci' : !!k.laci, dari: Object.hasOwn(DARI, s(k.dari)) ? s(k.dari) : k.laci ? 'laci' : 'tunai' })),
    kasir: larik(d.kasir).map(k => ({ id: s(k.id), buka: n(k.buka), modal: n(k.modal), tutup: n(k.tutup), seharusnya: n(k.seharusnya), uang: n(k.uang), catatan: s(k.catatan) })),
    mutasi: larik(d.mutasi).map(m => ({ id: s(m.id), waktu: n(m.waktu), jenis: Object.hasOwn(MUTASI, s(m.jenis)) ? s(m.jenis) : 'sesuai', tunai: n(m.tunai), rekening: n(m.rekening), laci: !!m.laci, catatan: s(m.catatan) })),
    chat: larik(d.chat).map(c => ({ id: s(c.id), waktu: n(c.waktu), uid: s(c.uid), nama: s(c.nama), teks: s(c.teks) })),
  };
}

function muat() {
  const mentah = localStorage.getItem(KUNCI);
  if (!mentah) return kosong();
  try {
    return rapikan(JSON.parse(mentah));
  } catch (e) {
    // Jangan sampai data rusak tertimpa: simpan salinannya dulu.
    localStorage.setItem(KUNCI + '-rusak-' + Date.now(), mentah);
    setTimeout(() => toast('Data lama tidak terbaca. Salinannya tetap disimpan.'), 0);
    return kosong();
  }
}

let data = muat();
let keranjang = new Map(); // "idBarang|idPaket" -> { id, pid, q }; pid kosong = satuan dasar
let tab = 'kasir', kategori = '', rentang = 0;
let saringan = '', hariMati = 14; // menu Barang: '', 'tipis', 'restock', 'mati'
const terlaris = { jenis: 'hari', mundur: 0, urut: 'qty' };

// Semua perubahan lewat sini. Jika gagal tersimpan, perubahan dibatalkan.
function ubah(fn) {
  const lama = sebelumUbah();
  try {
    fn(data);
    if (lama && adalahKasir() && !bolehKasir(lama)) {
      data = muat();
      gambar();
      toast(HANYA_PEMILIK);
      return false;
    }
  } catch (e) {
    // Misalnya catatannya baru saja dihapus dari perangkat lain.
    console.error(e);
    data = muat();
    gambar();
    toast('Catatan ini sudah berubah di perangkat lain. Coba lagi.');
    return false;
  }
  try {
    localStorage.setItem(KUNCI, JSON.stringify(data));
  } catch (e) {
    data = muat();
    gambar();
    toast('Gagal menyimpan: penyimpanan HP/browser penuh.');
    return false;
  }
  catatUbah(lama);
  gambar();
  return true;
}
// Dua tab terbuka: ikuti perubahan dari tab lain supaya tidak saling menimpa.
addEventListener('storage', e => {
  if (e.key === KUNCI) { data = muat(); gambar(); muatFoto().then(gambar, () => {}); }
});

/* ---------- Foto barang ---------- */
// Foto disimpan di IndexedDB, bukan localStorage yang hanya muat sekitar 5 MB.
const foto = new Map(); // id barang -> data URL
const FOTO_SAH = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
let dbJanji;
const bukaDb = () => dbJanji ||= new Promise((ok, gagal) => {
  const r = indexedDB.open('warung-foto', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('foto');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { dbJanji = null; gagal(r.error); };
});
async function tulisFoto(fn) {
  const db = await bukaDb();
  await new Promise((ok, gagal) => {
    const t = db.transaction('foto', 'readwrite');
    fn(t.objectStore('foto'));
    t.oncomplete = ok;
    t.onerror = t.onabort = () => gagal(t.error);
  });
}
async function simpanFoto(id, isi) {
  await tulisFoto(s => (isi ? s.put(isi, id) : s.delete(id)));
  if (isi) foto.set(id, isi); else foto.delete(id);
  catatFoto(id);
}
async function muatFoto() {
  const db = await bukaDb();
  const isi = await new Promise((ok, gagal) => {
    const s = db.transaction('foto').objectStore('foto'), hasil = [];
    const c = s.openCursor();
    c.onsuccess = () => { const k = c.result; if (k) { hasil.push([k.key, k.value]); k.continue(); } else ok(hasil); };
    c.onerror = () => gagal(c.error);
  });
  foto.clear();
  for (const [k, v] of isi) foto.set(k, v);
}
// Dipotong persegi dan dikecilkan supaya satu foto hanya puluhan KB.
async function kecilkan(file) {
  const g = await createImageBitmap(file);
  const sisi = Math.min(g.width, g.height), c = document.createElement('canvas');
  c.width = c.height = 400;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, 400, 400);
  x.imageSmoothingQuality = 'high';
  x.drawImage(g, (g.width - sisi) / 2, (g.height - sisi) / 2, sisi, sisi, 0, 0, 400, 400);
  g.close();
  return c.toDataURL('image/jpeg', 0.8);
}
const gambarBarangHtml = (id, nama) => foto.has(id) ? `<img src="${esc(foto.get(id))}" alt="">` : ikonBarang(nama);

const cariId = (daftar, id) => daftar.find(x => x.id === id);
const saldo = pid => data.bon.reduce((j, b) => (b.pelangganId === pid ? j + b.jumlah : j), 0);
const isTipis = b => b.stok <= b.min;

/* Barang laku dan tidak laku, dihitung dari transaksi yang tidak dibatalkan. */
const HARI = 864e5, HARI_RATA = 14, HARI_CUKUP = 3;
// uid() diawali waktu pembuatannya, jadi umur barang bisa dibaca dari id. 0 = tidak diketahui, dianggap lama.
const dibuat = b => { const t = parseInt(b.id.slice(0, 8), 36); return t > 16e11 && t <= Date.now() ? t : 0; };
const terjual = (dari, sampai = Infinity) => {
  const m = new Map();
  for (const t of data.trx) {
    if (t.batal || t.waktu < dari || t.waktu >= sampai) continue;
    for (const i of t.items) {
      const x = m.get(i.id) || { id: i.id, nama: i.nama, satuan: i.dasar, qty: 0, nilai: 0, akhir: 0 };
      x.qty += i.qty * i.isi;
      x.nilai += Math.round(i.jual * i.qty);
      x.akhir = Math.max(x.akhir, t.waktu);
      m.set(i.id, x);
    }
  }
  return m;
};
// Barang yang terjual 14 hari terakhir dan stoknya menipis atau hanya cukup beberapa hari lagi.
function perluRestock() {
  const kini = Date.now(), awal = awalHari(HARI_RATA - 1), jual = terjual(awal);
  const pertama = data.trx.reduce((a, t) => Math.min(a, t.waktu), kini);
  const hasil = [];
  for (const b of data.barang) {
    const x = jual.get(b.id);
    if (!x) continue;
    // Warung atau barang baru dihitung dari umurnya, minimal 3 hari supaya satu hari ramai tidak menipu.
    const hari = Math.min(HARI_RATA, Math.max(3, (kini - Math.max(awal, pertama, dibuat(b))) / HARI));
    const rata = x.qty / hari, sisa = Math.max(0, b.stok) / rata;
    if (isTipis(b) || sisa <= HARI_CUKUP) hasil.push({ b, rata, sisa, saran: Math.max(1, Math.ceil(Math.max(rata * 7, b.min * 2) - b.stok - 1e-6)) });
  }
  return hasil.sort((a, b) => a.sisa - b.sisa);
}
// Barang yang masih ada stoknya tetapi tidak terjual selama sekian hari. Barang yang lebih baru dari itu belum dinilai.
function tidakLaku(hari) {
  const batas = awalHari(hari), jual = terjual(0);
  return data.barang.filter(b => b.stok > 0 && dibuat(b) < batas && (jual.get(b.id)?.akhir || 0) < batas)
    .map(b => ({ b, akhir: jual.get(b.id)?.akhir || 0, modal: Math.round(b.stok * b.beli) })).sort((a, b) => a.akhir - b.akhir || b.modal - a.modal);
}
const teksRata = (b, n) => (b.ecerIsi > 1 ? teksJumlah(b, n) : `${angka(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)} ${b.satuan}`);
// Satuan selain satuan dasar. "isi" = berapa satuan dasar per unit, jadi batang dari bungkus isi 12 = 1/12.
const ECER = 'ecer';
const satuanLain = b => [...(b.ecerIsi > 1 ? [{ id: ECER, nama: b.ecerNama, isi: 1 / b.ecerIsi, harga: b.ecerHarga }] : []), ...b.paket];
// Stok barang eceran dibulatkan ke eceran utuh, supaya 12 x 1/12 selalu tepat 1.
const rapiStok = (b, n) => (b.ecerIsi > 1 ? Math.round(n * b.ecerIsi) / b.ecerIsi : bulat(n));
const pecah = (b, n) => {
  const t = Math.round(n * b.ecerIsi), utuh = Math.trunc(t / b.ecerIsi);
  return [utuh, t - utuh * b.ecerIsi];
};
function teksJumlah(b, n) {
  if (!(b.ecerIsi > 1)) return `${angka(n)} ${b.satuan}`;
  const [utuh, sisa] = pecah(b, Math.abs(n));
  return (n < 0 ? '-' : '') + ([utuh && `${angka(utuh)} ${b.satuan}`, sisa && `${sisa} ${b.ecerNama}`].filter(Boolean).join(' ') || `0 ${b.satuan}`);
}
const isiKeranjang = () => [...keranjang].map(([key, { id, pid, q }]) => {
  const b = cariId(data.barang, id), p = pid ? cariId(satuanLain(b), pid) : null;
  const grosir = !p && b.grosirMin > 0 && b.grosirHarga > 0 && q >= b.grosirMin;
  const harga = p ? p.harga : grosir ? b.grosirHarga : b.jual;
  return { key, b, q, harga, grosir, isi: p ? p.isi : 1, satuan: p ? p.nama : b.satuan, nilai: Math.round(harga * q) };
});
const totalKeranjang = () => isiKeranjang().reduce((j, k) => j + k.nilai, 0);
// Jumlah satu barang di keranjang dalam satuan dasar, gabungan semua satuannya.
const jumlahDasar = id => rapiStok(cariId(data.barang, id), isiKeranjang().reduce((j, k) => (k.b.id === id ? j + k.q * k.isi : j), 0));

/* Uang di laci sejak kasir dibuka. */
const kasirBuka = () => data.kasir.find(k => !k.tutup);
function hitungLaci(k) {
  const dalam = t => t >= k.buka;
  const jml = (daftar, f) => daftar.reduce((j, x) => j + f(x), 0);
  const tunai = data.trx.filter(t => t.metode === 'tunai');
  const h = {
    jual: jml(tunai, t => (dalam(t.waktu) && (!t.batal || t.waktuBatal) ? t.total : 0)),
    batal: jml(tunai, t => (t.batal && t.waktuBatal && dalam(t.waktuBatal) ? t.total : 0)),
    kasbon: jml(data.bon, b => (b.jumlah < 0 && b.metode === 'tunai' && dalam(b.waktu) ? -b.jumlah : 0)),
    keluar: jml(data.keluar, x => (x.laci && dalam(x.waktu) ? x.jumlah : 0)),
    mutasi: jml(data.mutasi, m => (m.laci && dalam(m.waktu) ? m.tunai : 0)),
  };
  return { ...h, total: k.modal + h.jual - h.batal + h.kasbon - h.keluar + h.mutasi };
}

/* Dompet: semua uang warung. Tidak disimpan sebagai angka, tetapi dihitung dari catatan sejak saldo awal,
   jadi selalu cocok dengan catatannya di semua perangkat. */
const saldoAwal = () => data.mutasi.filter(m => m.jenis === 'awal').sort((a, b) => b.waktu - a.waktu)[0];
function aliranDompet() {
  const awal = saldoAwal();
  if (!awal) return [];
  const a = [];
  const catat = (waktu, dompet, n) => { if (waktu >= awal.waktu && n) a.push({ waktu, tunai: dompet === 'rekening' ? 0 : n, rekening: dompet === 'rekening' ? n : 0 }); };
  const lewat = metode => (metode === 'qris' ? 'rekening' : 'tunai');
  for (const t of data.trx) {
    if (t.metode === 'kasbon') continue;
    if (!t.batal || t.waktuBatal) catat(t.waktu, lewat(t.metode), t.total);
    if (t.batal && t.waktuBatal) catat(t.waktuBatal, lewat(t.metode), -t.total);
  }
  for (const b of data.bon) if (b.jumlah < 0) catat(b.waktu, lewat(b.metode), -b.jumlah);
  for (const k of data.keluar) catat(k.waktu, k.dari, -k.jumlah);
  for (const k of data.kasir) if (k.tutup) catat(k.tutup, 'tunai', k.uang - k.seharusnya); // selisih hitungan laci
  for (const m of data.mutasi) if (m === awal || (m.jenis !== 'awal' && m.waktu >= awal.waktu)) a.push({ waktu: m.waktu, tunai: m.tunai, rekening: m.rekening, awal: m === awal });
  return a;
}
const saldoDompet = (a = aliranDompet()) => a.reduce((j, x) => ({ tunai: j.tunai + x.tunai, rekening: j.rekening + x.rekening }), { tunai: 0, rekening: 0 });
const cocok = (b, q) => (b.nama + ' ' + b.kategori + ' ' + b.barcode).toLowerCase().includes(q.trim().toLowerCase());
const urutNama = (a, b) => a.nama.localeCompare(b.nama, 'id');

/* ---------- Tampilan ---------- */
function gambar() {
  for (const [key, { id, pid }] of keranjang) {
    const b = cariId(data.barang, id);
    if (!b || (pid && !cariId(satuanLain(b), pid))) keranjang.delete(key);
  }
  document.body.classList.toggle('mode-kasir', adalahKasir());
  $('#namaToko').textContent = data.toko.nama;
  document.title = data.toko.nama;
  document.querySelectorAll('.menu button').forEach(b => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  const nRestock = perluRestock().length;
  $('#lencana').hidden = $('#barRestock').hidden = !nRestock;
  $('#lencana').textContent = nRestock;
  $('#barRestock').textContent = `${nRestock} barang laku hampir habis. Ketuk untuk melihat.`;
  segarkanPengingat();
  gambarChat();
  document.querySelectorAll('main > section').forEach(s => { s.hidden = s.id !== 'tab-' + tab; });
  ({ kasir: gambarKasir, barang: gambarBarang, kasbon: gambarKasbon, uang: gambarUang, laporan: gambarLaporan })[tab]();
}

const belumAdaBarang = `<div class="kosong">${kucing()}<p>Belum ada barang. Tambahkan barang jualan Anda, atau coba dulu dengan daftar contoh.</p>
  <div class="aksi"><button class="utama" data-act="barang-baru">Tambah barang</button><button data-act="contoh">Isi barang contoh</button></div></div>`;

function gambarKasir() {
  const kat = [...new Set(data.barang.map(b => b.kategori).filter(Boolean))].sort();
  if (!kat.includes(kategori)) kategori = '';
  $('#kategori').innerHTML = kat.length < 2 ? '' : ['', ...kat].map(k =>
    `<button data-act="kategori" data-id="${esc(k)}" aria-pressed="${k === kategori}">${esc(k || 'Semua')}</button>`).join('');

  const q = $('#cariKasir').value;
  const daftar = data.barang.filter(b => (!kategori || b.kategori === kategori) && cocok(b, q)).sort(urutNama);
  const rak = $('#rak');
  rak.style.display = daftar.length ? '' : 'block';
  rak.innerHTML = !data.barang.length ? belumAdaBarang
    : !daftar.length ? `<div class="kosong">${kucing()}<p>Tidak ada barang yang cocok.</p></div>`
    : daftar.map(b => {
      const n = jumlahDasar(b.id);
      return `<button class="produk ${n ? 'dipilih' : ''}" data-act="tambah" data-id="${esc(b.id)}">
        <span class="gbr">${gambarBarangHtml(b.id, b.nama)}</span><b>${esc(b.nama)}</b>${n ? `<span class="jml">${b.ecerIsi > 1 ? esc(teksJumlah(b, n)) : angka(n)}</span>` : ''}
        <span class="kecil redup"><span class="${isTipis(b) ? 'tipis' : ''}">Stok ${esc(teksJumlah(b, b.stok))}</span></span>
        <span class="harga">${rp(b.jual)}</span>${satuanLain(b).length ? `<span class="kecil redup">${satuanLain(b).map(p => `${esc(p.nama)} ${rp(p.harga)}`).join('<br>')}</span>` : ''}</button>`;
    }).join('');

  const total = totalKeranjang();
  const el = $('#keranjang');
  const gulir = $('ul', el)?.scrollTop || 0;
  el.innerHTML = `<div class="judul"><h2 class="sub">Keranjang</h2><div class="aksi">
      ${keranjang.size ? '<button data-act="kosongkan">Kosongkan</button>' : ''}<button data-act="tutup-keranjang">Tutup</button></div></div>
    <ul>${keranjang.size ? isiKeranjang().map(({ key, b, q: n, harga, grosir, isi, satuan, nilai }) => {
      return `<li><div class="baris"><div class="brg"><span class="gbr mini">${gambarBarangHtml(b.id, b.nama)}</span><div><b>${esc(b.nama)}</b>
        <div class="kecil redup">${rp(harga)} per ${esc(satuan)}${isi > 1 ? ` isi ${angka(isi)}` : ''}</div>${grosir ? '<span class="kecil hijau">Harga grosir</span>' : ''}</div></div><b>${rp(nilai)}</b></div>
        ${jumlahDasar(b.id) > b.stok ? `<div class="kecil merah">Stok tercatat hanya ${esc(teksJumlah(b, b.stok))}</div>` : ''}
        <div class="qty"><button data-act="kurang" data-id="${esc(key)}" aria-label="Kurangi ${esc(b.nama)}">−</button>
        <input inputmode="decimal" data-qty="${esc(key)}" value="${isiJumlah(n)}" aria-label="Jumlah ${esc(b.nama)}">
        <button data-act="plus" data-id="${esc(key)}" aria-label="Tambah ${esc(b.nama)}">+</button></div></li>`;
    }).join('') : `<li class="redup tengah">${kucing()}<p>Ketuk barang untuk memasukkannya ke sini.</p></li>`}</ul>
    <div class="kaki"><div class="baris"><span>Total</span><span class="total">${rp(total)}</span></div>
    <button class="utama lebar" data-act="bayar" ${keranjang.size ? '' : 'disabled hidden'}>Bayar</button></div>`;
  $('ul', el).scrollTop = gulir;
  if (!keranjang.size) el.classList.remove('buka');
  const bar = $('#barKeranjang');
  bar.hidden = !keranjang.size;
  bar.innerHTML = `<span>${keranjang.size} barang</span><span>${rp(total)}</span>`;
}

function gambarBarang() {
  const q = $('#cariBarang').value;
  const nTipis = data.barang.filter(isTipis).length, restock = perluRestock(), mati = tidakLaku(hariMati);
  if ((saringan === 'tipis' && !nTipis) || (saringan === 'restock' && !restock.length)) saringan = '';
  // Keterangan tambahan per barang, sekaligus urutannya.
  const ket = new Map(saringan === 'restock' ? restock.map(x => [x.b, `Laku sekitar ${esc(teksRata(x.b, x.rata))} per hari, ${x.sisa < 1 ? 'habis hari ini' : `cukup ${Math.floor(x.sisa)} hari lagi`}<br><b class="hijau">Saran beli ${angka(x.saran)} ${esc(x.b.satuan)}</b>`])
    : saringan === 'mati' ? mati.map(x => [x.b, `${x.akhir ? `Terakhir terjual ${Math.round((awalHari() - new Date(x.akhir).setHours(0, 0, 0, 0)) / HARI)} hari lalu` : 'Belum pernah terjual'}${x.modal && !adalahKasir() ? `<br>Modal tertahan ${rp(x.modal)}` : ''}`]) : []);
  const daftar = ket.size || saringan === 'mati' ? [...ket.keys()].filter(b => cocok(b, q)) : data.barang.filter(b => cocok(b, q) && (!saringan || isTipis(b))).sort(urutNama);
  const chip = (id, l) => `<button data-act="filter-stok" data-id="${id}" aria-pressed="${saringan === id}">${l}</button>`;
  $('#daftarBarang').innerHTML = !data.barang.length ? '<br>' + belumAdaBarang : `
    <div class="chips lipat">${chip('', `Semua (${data.barang.length})`)}${restock.length ? chip('restock', `Perlu restock (${restock.length})`) : ''}${nTipis ? chip('tipis', `Stok menipis (${nTipis})`) : ''}${chip('mati', `Tidak laku (${mati.length})`)}</div>
    ${saringan === 'restock' ? `<p class="kecil redup">Barang yang laku dan stoknya menipis atau hanya cukup ${HARI_CUKUP} hari. Saran beli untuk sekitar seminggu.</p><br>` : ''}
    ${saringan === 'mati' ? `<div class="ringkas"><div>Tidak terjual selama</div><div class="chips">${[7, 14, 30].map(n => `<button data-act="hari-mati" data-id="${n}" aria-pressed="${n === hariMati}">${n} hari</button>`).join('')}</div>
      ${!adalahKasir() && mati.length ? `<p>Modal tertahan <b>${rp(mati.reduce((j, x) => j + x.modal, 0))}</b></p>` : ''}<p class="kecil redup">Barang yang baru ditambahkan kurang dari ${hariMati} hari belum dinilai.</p></div>` : ''}
    ${daftar.length ? `<ul class="daftar">${daftar.map(b => `<li class="baris ${ket.has(b) ? 'susun' : ''}"><div class="brg"><span class="gbr mini">${gambarBarangHtml(b.id, b.nama)}</span><div><b>${esc(b.nama)}</b>
      <div class="kecil redup">${rp(b.jual)}<br><span class="${isTipis(b) ? 'tipis' : ''}">Stok ${esc(teksJumlah(b, b.stok))}</span>${ket.has(b) ? '<br>' + ket.get(b) : ''}</div></div></div>
      <div class="aksi"><button data-act="stok" data-id="${esc(b.id)}" aria-label="Tambah stok ${esc(b.nama)}">+ Stok</button>
      <button data-act="barang-ubah" data-id="${esc(b.id)}" aria-label="Ubah ${esc(b.nama)}">Ubah</button></div></li>`).join('')}</ul>`
      : `<div class="kosong">${saringan === 'mati' && !q ? `Tidak ada barang yang mengendap selama ${hariMati} hari.` : 'Tidak ada barang yang cocok.'}</div>`}`;
}

function gambarKasbon() {
  const daftar = data.pelanggan.map(p => ({ ...p, saldo: saldo(p.id) })).sort((a, b) => b.saldo - a.saldo || urutNama(a, b));
  const total = daftar.reduce((j, p) => j + Math.max(0, p.saldo), 0);
  $('#daftarKasbon').innerHTML = `<div class="ringkas"><div class="baris"><div><div class="redup">Total kasbon belum dibayar</div>
      <div class="besar">${rp(total)}</div></div><button class="utama" data-act="pelanggan-baru">Tambah pelanggan</button></div></div>
    ${daftar.length ? `<ul class="daftar">${daftar.map(p => `<li><button class="polos baris" data-act="pelanggan" data-id="${esc(p.id)}">
      <b>${esc(p.nama)}</b><span>${labelSaldo(p.saldo)}</span></button></li>`).join('')}</ul>`
      : `<div class="kosong">${kucing()}<p>Belum ada pelanggan kasbon. Pilih "Kasbon" saat membayar, atau pindahkan catatan lama lewat "Tambah pelanggan".</p></div>`}`;
}
const labelSaldo = s => s > 0 ? `<b class="merah">${rp(s)}</b>` : s < 0 ? `<span class="hijau">Lebih bayar ${rp(-s)}</span>` : '<span class="hijau">Lunas</span>';

// Awal, akhir, dan nama satu periode kalender. Minggu dimulai hari Senin.
function periode(jenis, mundur) {
  const d = new Date(), y = d.getFullYear(), b = d.getMonth(), h = d.getDate();
  const [a, z] = jenis === 'hari' ? [new Date(y, b, h - mundur), new Date(y, b, h - mundur + 1)]
    : jenis === 'minggu' ? [0, 7].map(n => new Date(y, b, h - (d.getDay() + 6) % 7 - 7 * mundur + n)) : [new Date(y, b - mundur, 1), new Date(y, b - mundur + 1, 1)];
  const pendek = t => t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  const nama = jenis === 'hari' ? tgl(a) : jenis === 'minggu' ? `${pendek(a)} sampai ${pendek(new Date(z - 1))}` : a.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  return { awal: a.getTime(), akhir: z.getTime(), nama };
}
function htmlTerlaris() {
  const { jenis, mundur, urut } = terlaris, p = periode(jenis, mundur);
  const daftar = [...terjual(p.awal, p.akhir).values()].sort((a, b) => b[urut] - a[urut] || b.nilai - a.nilai).slice(0, 10);
  const chip = (act, id, l, aktif) => `<button data-act="${act}" data-id="${id}" aria-pressed="${aktif}">${l}</button>`;
  return `<h2>Produk terlaris</h2><div class="chips">${[['hari', 'Harian'], ['minggu', 'Mingguan'], ['bulan', 'Bulanan']].map(([id, l]) => chip('laris-jenis', id, l, id === jenis)).join('')}</div>
    <div class="geser"><button data-act="laris-geser" data-id="1" aria-label="Periode sebelumnya">‹</button><span id="larisPeriode">${mundur ? '' : { hari: 'Hari ini', minggu: 'Minggu ini', bulan: 'Bulan ini' }[jenis] + '<br>'}<span class="${mundur ? '' : 'kecil redup'}">${p.nama}</span></span>
      <button data-act="laris-geser" data-id="-1" aria-label="Periode berikutnya" ${mundur ? '' : 'disabled'}>›</button></div>
    ${daftar.length ? `<ul class="daftar" id="terlaris">${daftar.map((l, i) => {
      const b = cariId(data.barang, l.id);
      return `<li class="baris"><div class="brg"><span class="nomor">${i + 1}</span><span class="gbr mini">${gambarBarangHtml(l.id, l.nama)}</span><div><b>${esc(l.nama)}</b><div class="kecil redup">${esc(b ? teksJumlah(b, l.qty) : `${angka(l.qty)} ${l.satuan}`)}</div></div></div><span>${rp(l.nilai)}</span></li>`;
    }).join('')}</ul>` : `<div class="kosong">${kucing()}<p>Belum ada penjualan di periode ini.</p></div>`}
    <div class="chips">${chip('laris-urut', 'qty', 'Urut jumlah', urut === 'qty')}${chip('laris-urut', 'nilai', 'Urut nilai jual', urut === 'nilai')}</div>`;
}

function gambarLaporan() {
  const semua = data.trx.filter(t => t.waktu >= awalHari(rentang)).sort((a, b) => b.waktu - a.waktu);
  const sah = semua.filter(t => !t.batal);
  const omzet = sah.reduce((j, t) => j + t.total, 0);
  const per = { tunai: 0, qris: 0, kasbon: 0 }, hari = new Map();
  let laba = 0, tanpaModal = false;
  for (const t of sah) {
    per[t.metode] += t.total;
    const h = hari.get(tgl(t.waktu)) || { total: 0, n: 0 };
    h.total += t.total; h.n++; hari.set(tgl(t.waktu), h);
    for (const i of t.items) {
      const nilai = Math.round(i.jual * i.qty);
      if (i.beli) laba += nilai - i.beli * i.qty; else tanpaModal = true;
    }
  }
  const bayarBon = data.bon.filter(b => b.waktu >= awalHari(rentang) && b.jumlah < 0).reduce((j, b) => j - b.jumlah, 0);
  const keluar = { biaya: 0, stok: 0, pribadi: 0 };
  for (const k of data.keluar) if (k.waktu >= awalHari(rentang)) keluar[JENIS[k.jenis].biaya ? 'biaya' : k.jenis] += k.jumlah;
  const bersih = laba - keluar.biaya;
  const BATAS = 100;
  $('#isiLaporan').innerHTML = `<div class="chips">${[[0, 'Hari ini'], [6, '7 hari'], [29, '30 hari']].map(([n, l]) =>
      `<button data-act="rentang" data-id="${n}" aria-pressed="${n === rentang}">${l}</button>`).join('')}</div>
    <div class="ringkas"><div class="redup">Penjualan dari ${sah.length} transaksi</div><div class="besar">${rp(omzet)}</div>
      ${adalahKasir() ? '' : `<dl><div><dt>Laba kotor</dt><dd>${rp(laba)}</dd></div>
      <div><dt>Biaya usaha</dt><dd>${rp(-keluar.biaya)}</dd></div>
      <div class="jumlah"><dt>Untung bersih</dt><dd class="${bersih < 0 ? 'merah' : 'hijau'}">${rp(bersih)}</dd></div></dl>`}
      <h3 class="sub">Cara bayar</h3><dl>
      ${Object.keys(per).map(m => `<div><dt>${METODE[m]}</dt><dd>${rp(per[m])}</dd></div>`).join('')}
      <div><dt>Pembayaran kasbon diterima</dt><dd>${rp(bayarBon)}</dd></div></dl>
      ${!adalahKasir() && (keluar.stok || keluar.pribadi) ? `<h3 class="sub">Uang keluar lainnya</h3><dl><div><dt>Belanja stok</dt><dd>${rp(keluar.stok)}</dd></div><div><dt>Diambil pribadi</dt><dd>${rp(keluar.pribadi)}</dd></div></dl>
      <p class="kecil redup">Belanja stok tidak mengurangi untung di sini, karena modal barang dihitung saat barangnya terjual.</p>` : ''}
      ${tanpaModal && !adalahKasir() ? '<p class="kecil redup">Laba belum menghitung barang yang harga belinya kosong.</p>' : ''}</div>
    <div class="dua"><div>${htmlTerlaris()}
      ${rentang && hari.size ? `<h2>Penjualan per hari</h2><ul class="daftar">${[...hari].map(([h, v]) =>
        `<li class="baris"><div><b>${h}</b><div class="kecil redup">${v.n} transaksi</div></div><span>${rp(v.total)}</span></li>`).join('')}</ul>` : ''}</div>
    <div><h2>Transaksi</h2>${semua.length ? `<ul class="daftar">${semua.slice(0, BATAS).map(t => `<li><button class="polos baris" data-act="struk" data-id="${esc(t.id)}">
      <div><b>${t.items.map(i => esc(i.nama)).slice(0, 2).join(', ')}${t.items.length > 2 ? ` +${t.items.length - 2} lagi` : ''}</b>
      <div class="kecil redup">${rentang ? tgl(t.waktu) + ', ' : ''}${jam(t.waktu)} · ${METODE[t.metode]}${t.oleh ? ' · ' + esc(t.oleh) : ''}</div></div>
      <span>${t.batal ? '<span class="merah">Dibatalkan</span>' : rp(t.total)}</span></button></li>`).join('')}</ul>
      ${semua.length > BATAS ? `<p class="kecil redup">Menampilkan ${BATAS} transaksi terbaru dari ${semua.length}.</p>` : ''}`
      : '<div class="kosong">Belum ada transaksi.</div>'}</div></div>`;
}

const pecahanDompet = s => `<div class="pecahan"><div><span class="kecil">Tunai</span><br><b id="dompetTunai">${rp(s.tunai)}</b></div><div><span class="kecil">Rekening/QRIS</span><br><b id="dompetRekening">${rp(s.rekening)}</b></div></div>`;
function htmlDompet() {
  if (adalahKasir()) { // hanya melihat jumlahnya
    const s = saldoDompet(), total = s.tunai + s.rekening;
    return `<div class="ringkas dompet"><div class="redup">Total uang warung</div>${saldoAwal() ? `<div class="besar ${total < 0 ? 'merah' : ''}" id="totalDompet">${rp(total)}</div>${pecahanDompet(s)}` : '<p>Saldo awalnya belum diisi pemilik.</p>'}</div>`;
  }
  if (!saldoAwal()) return `<div class="ringkas dompet"><h2>Dompet warung</h2><p>Lihat total uang warung, tunai dan di rekening. Isi saldo awal sekali saja, lalu jumlahnya berubah sendiri mengikuti penjualan dan pengeluaran.</p>
    <button class="utama lebar" data-act="dompet" data-id="awal">Isi saldo awal</button></div>`;
  const a = aliranDompet(), s = saldoDompet(a), hari = a.filter(x => x.waktu >= awalHari() && !x.awal).map(x => x.tunai + x.rekening);
  const masuk = hari.reduce((j, n) => j + Math.max(0, n), 0), keluar = hari.reduce((j, n) => j + Math.min(0, n), 0);
  return `<div class="ringkas dompet"><div class="redup">Total uang warung</div><div class="besar ${s.tunai + s.rekening < 0 ? 'merah' : ''}" id="totalDompet">${rp(s.tunai + s.rekening)}</div>
    ${pecahanDompet(s)}
    <dl><div><dt>Masuk hari ini</dt><dd class="hijau">${rp(masuk)}</dd></div><div><dt>Keluar hari ini</dt><dd class="${keluar ? 'merah' : ''}">${rp(keluar)}</dd></div></dl>
    <div class="tombol"><button data-act="dompet" data-id="tambah">Tambah uang</button><button data-act="dompet" data-id="pindah">Pindahkan</button><button data-act="dompet" data-id="sesuai">Sesuaikan</button></div></div>`;
}
function htmlRiwayatDompet() {
  if (adalahKasir() || !saldoAwal()) return '';
  const hari = new Map();
  let saldo = 0;
  for (const x of aliranDompet().sort((a, b) => a.waktu - b.waktu)) {
    const k = inputTgl(x.waktu), h = hari.get(k) || { waktu: x.waktu, masuk: 0, keluar: 0 }, n = x.tunai + x.rekening;
    saldo += n;
    if (!x.awal) { if (n > 0) h.masuk += n; else h.keluar -= n; }
    h.saldo = saldo;
    hari.set(k, h);
  }
  const mutasi = [...data.mutasi].sort((a, b) => b.waktu - a.waktu).slice(0, 30);
  const ket = m => m.jenis === 'pindah' ? `${m.tunai < 0 ? 'Tunai ke rekening' : 'Rekening ke tunai'} ${rp(Math.abs(m.tunai))}`
    : [m.tunai && `Tunai ${rp(m.tunai)}`, m.rekening && `Rekening ${rp(m.rekening)}`].filter(Boolean).join(', ') || rp(0);
  return `<div class="dua"><div><h2>Dompet per hari</h2><ul class="daftar" id="dompetHarian">${[...hari.values()].reverse().slice(0, 31).map(h => `<li class="baris"><div><b>${tgl(h.waktu)}</b>
      <div class="kecil"><span class="hijau">Masuk ${rp(h.masuk)}</span><br><span class="${h.keluar ? 'merah' : 'redup'}">Keluar ${rp(h.keluar)}</span></div></div><div><span class="kecil redup">Saldo</span><br><b>${rp(h.saldo)}</b></div></li>`).join('')}</ul></div>
    <div><h2>Catatan dompet</h2><ul class="daftar">${mutasi.map(m => `<li class="baris"><div><b>${MUTASI[m.jenis]}</b><div class="kecil redup">${tgl(m.waktu)} · ${ket(m)}${m.catatan ? '<br>' + esc(m.catatan) : ''}</div></div>
      ${m.jenis === 'awal' ? '' : `<button class="bahaya" data-act="mutasi-hapus" data-id="${esc(m.id)}">Hapus</button>`}</li>`).join('')}</ul></div></div>`;
}

function gambarUang() {
  const k = kasirBuka(), h = k && hitungLaci(k);
  const bulanIni = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const totalBulan = data.keluar.filter(x => x.waktu >= bulanIni).reduce((j, x) => j + x.jumlah, 0);
  const BATAS = 50;
  const daftar = [...data.keluar].sort((a, b) => b.waktu - a.waktu);
  const riwayat = data.kasir.filter(x => x.tutup).sort((a, b) => b.tutup - a.tutup).slice(0, BATAS);
  const br = (l, n) => `<div><dt>${l}</dt><dd>${rp(n)}</dd></div>`;
  $('#isiUangTab').innerHTML = `<div class="uang-atas">${htmlDompet()}<div class="ringkas">${k ? `<div class="redup">Uang yang seharusnya ada di laci</div><div class="besar">${rp(h.total)}</div>
      <p class="kecil redup">Kasir dibuka ${tgl(k.buka)}, ${jam(k.buka)}</p>
      <dl>${br('Modal awal', k.modal)}${br('Penjualan tunai', h.jual)}${h.batal ? br('Uang kembali transaksi batal', -h.batal) : ''}${br('Kasbon dibayar tunai', h.kasbon)}${br('Pengeluaran dari laci', -h.keluar)}${h.mutasi ? br('Uang ditambah/diambil', h.mutasi) : ''}</dl>
      <button class="utama lebar" data-act="tutup-kasir">Tutup kasir</button>`
      : `<h2>Kasir belum dibuka</h2><p>Hitung uang di laci sebelum mulai jualan. Saat tutup, aplikasi mengecek apakah uangnya cocok.</p><button class="utama lebar" data-act="buka-kasir">Buka kasir</button>`}</div>
    <div class="ringkas"><div class="redup">Pengeluaran bulan ini</div><div class="besar">${rp(totalBulan)}</div><button class="utama lebar" data-act="keluar-baru">Catat pengeluaran</button></div></div>
    <div class="dua"><div><h2>Pengeluaran</h2>${daftar.length ? `<ul class="daftar">${daftar.slice(0, BATAS).map(x => `<li><button class="polos baris" data-act="keluar-ubah" data-id="${esc(x.id)}"><div><b>${JENIS[x.jenis].nama}</b>
      <div class="kecil redup">${tgl(x.waktu)}${x.catatan ? ' · ' + esc(x.catatan) : ''}</div></div><span>${rp(x.jumlah)}</span></button></li>`).join('')}</ul>
      ${daftar.length > BATAS ? `<p class="kecil redup">Menampilkan ${BATAS} catatan terbaru dari ${daftar.length}.</p>` : ''}` : `<div class="kosong">${kucing()}<p>Belum ada pengeluaran yang dicatat.</p></div>`}</div>
    <div><h2>Riwayat tutup kasir</h2>${riwayat.length ? `<ul class="daftar">${riwayat.map(x => `<li class="baris"><div><b>${tgl(x.tutup)}, ${jam(x.tutup)}</b>
      <div class="kecil redup">Seharusnya ${rp(x.seharusnya)}<br>Dihitung ${rp(x.uang)}${x.catatan ? '<br>' + esc(x.catatan) : ''}</div></div>${labelSelisih(x.uang - x.seharusnya)}</li>`).join('')}</ul>`
      : '<div class="kosong">Belum ada riwayat.</div>'}</div></div>${htmlRiwayatDompet()}`;
}
const labelSelisih = n => n === 0 ? '<b class="hijau">Pas</b>' : n > 0 ? `<b class="hijau">Lebih ${rp(n)}</b>` : `<b class="merah">Kurang ${rp(-n)}</b>`;

/* ---------- Dialog ---------- */
const dlg = $('#dlg');
function buka(html) {
  dlg.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const tutup = () => dlg.close();
const galat = pesan => { const g = $('.galat', dlg); if (g) g.textContent = pesan; };
const tombolTema = () => { const t = localStorage.getItem('warung-tema') || 'terang'; return `<h3 class="sub">Tampilan</h3><div class="chips lipat">${[['terang', 'Terang'], ['malam', 'Mode malam'], ['otomatis', 'Otomatis']].map(([id, l]) => `<button data-act="tema" data-id="${id}" aria-pressed="${id === t}">${l}</button>`).join('')}</div><p class="kecil redup">Otomatis: malam dari jam 18.00 sampai 06.00.</p>`; };
const tombolHarian = '<h3 class="sub">Cuaca dan pengingat</h3><div class="tombol" style="margin-top:0"><button data-act="cuaca">Cuaca</button><button data-act="atur-pengingat">Pengingat makan dan pulang</button></div>';
const tombolBatal = '<button type="button" data-act="tutup">Batal</button>';

// Foto pada formulir yang sedang dibuka: undefined = tidak diubah, null = dihapus.
let fotoBaru;
function gambarFotoForm() {
  const id = $('form', dlg).dataset.id, isi = fotoBaru === undefined ? foto.get(id) : fotoBaru;
  $('#pratinjau').innerHTML = isi ? `<img src="${esc(isi)}" alt="Foto barang">` : ikonBarang($('[name=nama]', dlg).value);
  $('#pilihFoto').innerHTML = IKON.kamera + (isi ? 'Ganti foto' : 'Pilih foto');
  $('#hapusFoto').hidden = !isi;
}
const barisPaket = p => `<div class="paket isian" data-id="${esc(p?.id)}"><label>Nama<input data-p="nama" data-kosong autocomplete="off" value="${esc(p?.nama)}" placeholder="dus"></label>
  <label>Isi<input data-p="isi" inputmode="decimal" data-kosong autocomplete="off" value="${p ? isiJumlah(p.isi) : ''}" placeholder="40"></label>
  <label>Harga (Rp)<input data-p="harga" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(p?.harga)}"></label>
  <button type="button" class="bahaya" data-act="paket-hapus" aria-label="Hapus satuan ini">×</button></div>`;
function dlgBarang(b, barcode = '') {
  fotoBaru = undefined;
  const v = b || { nama: '', kategori: '', satuan: 'pcs', barcode, beli: 0, jual: 0, stok: 0, min: 5, grosirMin: 0, grosirHarga: 0, ecerNama: '', ecerIsi: 0, ecerHarga: 0, paket: [] };
  const [stokUtuh, stokSisa] = v.ecerIsi > 1 ? pecah(v, v.stok) : [v.stok, 0];
  const kat = [...new Set(data.barang.map(x => x.kategori).filter(Boolean))].sort();
  const satuan = [...new Set(['pcs', 'bungkus', 'botol', 'sachet', 'kg', 'liter', 'tabung', ...data.barang.map(x => x.satuan)])];
  const pilihan = (nama, daftar) => !daftar.length ? '' : `<div class="chips">${daftar.map(x =>
    `<button type="button" data-act="isi" data-nama="${nama}" data-id="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  buka(`<h2 id="dlgJudul">${b ? 'Ubah barang' : 'Tambah barang'}</h2><form data-form="barang" data-id="${esc(b?.id)}" data-stok="${v.stok}" novalidate>
    <div class="foto"><span id="pratinjau" class="gbr"></span><div><button type="button" id="pilihFoto" data-act="pilih-foto"></button>
    <button type="button" id="hapusFoto" class="bahaya" data-act="hapus-foto">Hapus foto</button><p class="kecil redup">Tanpa foto, gambar dipilih dari nama barang.</p></div></div>
    <div class="isian"><label class="penuh">Nama barang<input name="nama" value="${esc(v.nama)}" autocomplete="off"></label>
    <label>Harga jual (Rp)<input name="jual" inputmode="numeric" data-uang data-kosong="wajib" autocomplete="off" value="${isiUang(v.jual)}"></label>
    <label>Harga beli (Rp)<input name="beli" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(v.beli)}" placeholder="Boleh kosong"></label>
    <label>Stok<input name="stok" inputmode="decimal" data-kosong="wajib" autocomplete="off" value="${isiJumlah(stokUtuh)}"></label>
    <label>Tandai menipis di<input name="min" inputmode="decimal" data-kosong="wajib" autocomplete="off" value="${isiJumlah(v.min)}"></label>
    <div class="penuh"><label>Satuan<input name="satuan" data-kosong="wajib" value="${esc(v.satuan)}" autocomplete="off"></label>${pilihan('satuan', satuan)}</div>
    <div class="penuh"><label>Kategori<input name="kategori" data-kosong value="${esc(v.kategori)}" placeholder="Boleh kosong" autocomplete="off"></label>${pilihan('kategori', kat)}</div>
    <label class="penuh">Barcode (boleh kosong)<input name="barcode" value="${esc(v.barcode)}" autocomplete="off"></label></div>
    <details ${v.ecerIsi > 1 ? 'open' : ''}><summary>Jual eceran (misalnya rokok batangan)</summary>
      <p class="kecil redup">Contoh: satuan barang "bungkus", isi 12, eceran "batang". Setiap 12 batang terjual, stok berkurang 1 bungkus.</p><br>
      <div class="isian"><label>Isi per satuan<input name="ecerIsi" inputmode="numeric" data-kosong autocomplete="off" value="${v.ecerIsi || ''}" placeholder="12"></label>
      <label>Nama eceran<input name="ecerNama" data-kosong autocomplete="off" value="${esc(v.ecerNama)}" placeholder="batang"></label>
      <label>Harga eceran (Rp)<input name="ecerHarga" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(v.ecerHarga)}"></label>
      <label>Sisa eceran sekarang<input name="ecerSisa" inputmode="numeric" data-kosong="wajib" autocomplete="off" value="${stokSisa}"></label></div>
      <p class="kecil redup">Sisa eceran adalah isi bungkus yang sudah terbuka, di luar stok utuh.</p></details>
    <details ${v.paket.length || v.grosirMin ? 'open' : ''}><summary>Harga grosir dan satuan besar</summary>
      <p class="kecil redup">Grosir: harga per satuan otomatis turun kalau beli banyak.</p>
      <div class="isian"><label>Mulai beli<input name="grosirMin" inputmode="decimal" data-kosong autocomplete="off" value="${v.grosirMin ? isiJumlah(v.grosirMin) : ''}" placeholder="Contoh: 10"></label>
      <label>Harga grosir (Rp)<input name="grosirHarga" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(v.grosirHarga)}" placeholder="Per satuan"></label></div><br>
      <p class="kecil redup">Satuan besar: misalnya dus isi 40 dengan harga sendiri. Stok berkurang sesuai isinya.</p><br>
      <div id="daftarPaket">${v.paket.map(barisPaket).join('')}</div>
      <button type="button" data-act="paket-baru">Tambah satuan besar</button></details>
    <p class="galat" role="alert"></p><div class="tombol">${b ? `<button type="button" class="bahaya" data-act="barang-hapus" data-id="${esc(b.id)}">Hapus</button>` : ''}
    ${tombolBatal}<button class="utama">Simpan</button></div></form>`);
  gambarFotoForm();
}

function dlgSatuan(b) {
  const pilih = (pid, nama, ket, harga) => `<button data-act="pilih-satuan" data-id="${esc(b.id)}" data-pid="${esc(pid)}"><span><b>${esc(nama)}</b><br><span class="kecil redup">${ket}</span></span><b>${rp(harga)}</b></button>`;
  buka(`<h2 id="dlgJudul">${esc(b.nama)}</h2><div class="pilih-satuan">${pilih('', b.satuan, b.grosirMin && b.grosirHarga ? `Mulai ${angka(b.grosirMin)}: ${rp(b.grosirHarga)}` : 'Satuan biasa', b.jual)}
    ${satuanLain(b).map(p => pilih(p.id, p.nama, p.id === ECER ? `Eceran, 1 ${esc(b.satuan)} isi ${b.ecerIsi}` : `Isi ${angka(p.isi)} ${esc(b.satuan)}`, p.harga)).join('')}</div><div class="tombol">${tombolBatal}</div>`);
}

function dlgKeluar(k) {
  const v = k || { waktu: Date.now(), jumlah: 0, jenis: '', catatan: '', dari: kasirBuka() ? 'laci' : 'tunai' };
  buka(`<h2 id="dlgJudul">${k ? 'Ubah pengeluaran' : 'Catat pengeluaran'}</h2><form data-form="keluar" data-id="${esc(k?.id)}" novalidate><div class="isian">
    <label class="penuh">Jumlah (Rp)<input name="jumlah" inputmode="numeric" data-uang data-kosong="wajib" autocomplete="off" value="${isiUang(v.jumlah)}"></label>
    <label class="penuh">Untuk apa<select name="jenis"><option value="">Pilih jenis</option>${Object.entries(JENIS).map(([id, j]) => `<option value="${id}" ${id === v.jenis ? 'selected' : ''}>${j.nama}</option>`).join('')}</select></label>
    <label>Tanggal<input name="tanggal" type="date" max="${inputTgl(Date.now())}" value="${inputTgl(v.waktu)}"></label>
    <label>Catatan<input name="catatan" value="${esc(v.catatan)}" placeholder="Boleh kosong" autocomplete="off"></label>
    <label class="penuh">Dibayar dari<select name="dari">${Object.entries(DARI).map(([id, l]) => `<option value="${id}" ${id === v.dari ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="galat" role="alert"></p><div class="tombol">${k ? `<button type="button" class="bahaya" data-act="keluar-hapus" data-id="${esc(k.id)}">Hapus</button>` : ''}${tombolBatal}<button class="utama">Simpan</button></div></form>`);
}

function dlgDompet(jenis) {
  const s = saldoDompet();
  const dua = nilai => `<label>Uang tunai<input name="tunai" inputmode="numeric" data-uang data-kosong="wajib" autocomplete="off" value="${nilai(s.tunai)}" data-semula="${nilai(s.tunai)}"></label>
    <label>Rekening/QRIS<input name="rekening" inputmode="numeric" data-uang data-kosong="wajib" autocomplete="off" value="${nilai(s.rekening)}" data-semula="${nilai(s.rekening)}"></label>`;
  const jumlah = '<label class="penuh">Jumlah (Rp)<input name="jumlah" inputmode="numeric" data-uang autocomplete="off"></label>';
  const isi = {
    awal: ['Saldo awal dompet', 'Hitung semua uang warung sekarang. Uang tunai termasuk yang ada di laci.', dua(() => '0')],
    sesuai: ['Sesuaikan saldo', 'Tulis jumlah uang yang sebenarnya. Selisihnya dicatat sebagai penyesuaian.', dua(n => (n < 0 ? '-' : '') + (isiUang(Math.abs(n)) || '0'))],
    tambah: ['Tambah uang', 'Untuk uang masuk selain penjualan, misalnya tambahan modal. Penjualan sudah masuk otomatis.', `${jumlah}<label class="penuh">Masuk ke<select name="ke">${Object.entries(DARI).map(([id, l]) => `<option value="${id}" ${id === (kasirBuka() ? 'laci' : 'tunai') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`],
    pindah: ['Pindahkan uang', 'Misalnya menyetor tunai ke bank atau tarik tunai. Total uang tidak berubah.', `<label class="penuh">Arah<select name="arah"><option value="setor">Tunai ke rekening</option><option value="tarik">Rekening ke tunai</option></select></label>${jumlah}
      ${kasirBuka() ? '<label class="penuh centang"><input name="laci" type="checkbox" checked>Uang tunainya dari/ke laci kasir</label>' : ''}`],
  }[jenis];
  buka(`<h2 id="dlgJudul">${isi[0]}</h2><p class="kecil redup">${isi[1]}</p><br><form data-form="dompet" data-id="${jenis}" novalidate><div class="isian">${isi[2]}
    ${jenis === 'awal' ? '' : '<label class="penuh">Catatan<input name="catatan" placeholder="Boleh kosong" autocomplete="off"></label>'}</div>
    <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Simpan</button></div></form>`);
}

function dlgTutupKasir() {
  const h = hitungLaci(kasirBuka());
  buka(`<h2 id="dlgJudul">Tutup kasir</h2><form data-form="tutupKasir" novalidate><div class="baris"><span>Seharusnya ada</span><span class="total">${rp(h.total)}</span></div><br>
    <label class="label">Uang yang Anda hitung di laci<input class="uang" name="hitung" inputmode="numeric" data-uang autocomplete="off"></label>
    <div class="kembali baris"><span>Selisih</span><span id="selisih">-</span></div>
    <label class="label">Catatan<input name="catatan" placeholder="Boleh kosong" autocomplete="off"></label>
    <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Tutup kasir</button></div></form>`);
}

function dlgBayar() {
  const total = totalKeranjang();
  const cepat = [...new Set([total, ...[5e3, 1e4, 2e4, 5e4, 1e5].map(k => Math.ceil(total / k) * k)])].sort((a, b) => a - b).slice(0, 5);
  buka(`<h2 id="dlgJudul">Pembayaran</h2><form data-form="bayar" novalidate><div class="baris"><span>Total</span><span class="total">${rp(total)}</span></div>
    <fieldset class="metode" aria-label="Cara bayar">${Object.entries(METODE).map(([k, l], i) =>
      `<label><input type="radio" name="metode" value="${k}" ${i ? '' : 'checked'}>${l}</label>`).join('')}</fieldset>
    <div data-untuk="tunai"><label class="label">Uang diterima<input class="uang" name="uang" inputmode="numeric" data-uang autocomplete="off"></label>
      <div class="chips">${cepat.map(n => `<button type="button" data-act="uang" data-id="${n}">${n === total ? 'Uang pas' : rp(n)}</button>`).join('')}</div>
      <div class="kembali baris"><span id="lblKembali">Kembalian</span><span id="kembalian">${rp(0)}</span></div></div>
    <div data-untuk="qris" hidden><p>Pastikan uang ${rp(total)} sudah masuk sebelum menyimpan.</p></div>
    <div data-untuk="kasbon" hidden class="isian"><label class="penuh">Pelanggan<select name="pelanggan"><option value="">Pelanggan baru</option>
      ${[...data.pelanggan].sort(urutNama).map(p => `<option value="${esc(p.id)}">${esc(p.nama)}${saldo(p.id) > 0 ? ` (kasbon ${rp(saldo(p.id))})` : ''}</option>`).join('')}</select></label>
      <label data-baru>Nama<input name="nama" autocomplete="off"></label><label data-baru>Nomor WhatsApp<input name="hp" inputmode="tel" placeholder="Boleh kosong" autocomplete="off"></label></div>
    <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Simpan transaksi</button></div></form>`);
}
function hitungKembalian() {
  const sisa = bacaUang($('[name=uang]', dlg).value) - totalKeranjang();
  const ada = $('[name=uang]', dlg).value !== '';
  $('#lblKembali').textContent = ada && sisa < 0 ? 'Kurang' : 'Kembalian';
  $('#kembalian').textContent = rp(ada ? Math.abs(sisa) : 0);
  $('#kembalian').className = ada && sisa < 0 ? 'merah' : '';
}

function dlgStruk(id, baru) {
  const t = cariId(data.trx, id);
  if (!t) return;
  const p = cariId(data.pelanggan, t.pelangganId);
  const br = (a, b) => `<div class="baris"><span>${a}</span><span>${b}</span></div>`;
  buka(`${baru ? kucing('senang') : ''}<h2 id="dlgJudul">${baru ? 'Transaksi tersimpan' : 'Struk'}</h2>
    <div class="struk"><div class="tengah"><b>${esc(data.toko.nama)}</b><br>${data.toko.alamat ? esc(data.toko.alamat) + '<br>' : ''}${tgl(t.waktu)} ${jam(t.waktu)}</div><hr>
    ${t.items.map(i => `<div>${esc(i.nama)}</div>${br(`${angka(i.qty)}${i.isi !== 1 ? ' ' + esc(i.satuan) : ''} x ${rp(i.jual)}`, rp(i.jual * i.qty))}`).join('')}<hr>
    ${br('<b>Total</b>', `<b>${rp(t.total)}</b>`)}${t.metode === 'tunai' ? br('Tunai', rp(t.bayar)) + br('<b>Kembalian</b>', `<b>${rp(t.bayar - t.total)}</b>`) : br('Bayar', METODE[t.metode])}
    ${p ? br('Pelanggan', esc(p.nama)) : ''}${t.batal ? '<hr><div class="tengah"><b>DIBATALKAN</b></div>' : '<hr><div class="tengah">Terima kasih</div>'}</div>
    <div class="tombol">${!baru && !t.batal ? `<button class="bahaya" data-act="trx-batal" data-id="${esc(t.id)}">Batalkan transaksi</button>` : ''}
    <button data-act="cetak">Cetak</button><button data-act="kirim-struk" data-id="${esc(t.id)}">Kirim WhatsApp</button><button class="utama" data-act="tutup">${baru ? 'Transaksi baru' : 'Tutup'}</button></div>`);
}
function teksStruk(t) {
  return [`*${data.toko.nama}*`, `${tgl(t.waktu)} ${jam(t.waktu)}`, '',
    ...t.items.map(i => `${i.nama}: ${angka(i.qty)}${i.isi !== 1 ? ' ' + i.satuan : ''} x ${rp(i.jual)} = ${rp(i.jual * i.qty)}`), '',
    `*Total: ${rp(t.total)}*`, t.metode === 'tunai' ? `Tunai ${rp(t.bayar)}, kembalian ${rp(t.bayar - t.total)}` : `Bayar: ${METODE[t.metode]}`,
    t.batal ? 'DIBATALKAN' : 'Terima kasih'].join('\n');
}
// Tersedia hanya di versi APK (lihat warung-android), karena WebView tidak bisa mengunduh, mencetak, atau membuka tab.
const android = window.AndroidWarung;
const kirimWa = (hp, teks) => {
  const url = `https://wa.me/${nomorWa(hp)}?text=${encodeURIComponent(teks)}`;
  if (android) android.buka(url); else open(url, '_blank', 'noopener');
};

function dlgPelanggan(id) {
  const p = cariId(data.pelanggan, id), s = saldo(id);
  const riwayat = data.bon.filter(b => b.pelangganId === id).sort((a, b) => b.waktu - a.waktu);
  buka(`<h2 id="dlgJudul">${esc(p.nama)}</h2><div class="baris"><span>Sisa kasbon</span><span class="total">${labelSaldo(s)}</span></div>
    <form data-form="bon" data-id="${esc(id)}" novalidate><fieldset class="metode" style="grid-template-columns:1fr 1fr" aria-label="Jenis catatan">
      <label><input type="radio" name="jenis" value="bayar" ${s > 0 ? 'checked' : ''}>Bayar kasbon</label><label><input type="radio" name="jenis" value="tambah" ${s > 0 ? '' : 'checked'}>Tambah kasbon</label></fieldset>
      <div class="isian"><label>Jumlah (Rp)<input name="jumlah" inputmode="numeric" data-uang autocomplete="off"></label><label>Catatan<input name="catatan" placeholder="Boleh kosong" autocomplete="off"></label>
      <label class="penuh" id="lewat" ${s > 0 ? '' : 'hidden'}>Dibayar lewat<select name="lewat"><option value="tunai">Tunai, masuk laci</option><option value="qris">QRIS/Transfer</option></select></label></div>
      <p class="galat" role="alert"></p><button class="utama lebar">Simpan</button></form>
    <h3 class="sub">Riwayat</h3>${riwayat.length ? `<ul class="daftar">${riwayat.map(b => `<li class="baris"><div><b>${b.jumlah < 0 ? 'Bayar' : 'Kasbon'}</b>
      <div class="kecil redup">${tgl(b.waktu)}${b.catatan ? ' · ' + esc(b.catatan) : ''}</div></div><span class="${b.jumlah < 0 ? 'hijau' : ''}">${b.jumlah < 0 ? '-' : '+'}${rp(Math.abs(b.jumlah))}</span></li>`).join('')}</ul>` : '<p class="redup">Belum ada catatan.</p>'}
    <div class="tombol"><button data-act="pelanggan-ubah" data-id="${esc(id)}">Ubah data</button>
    ${s > 0 ? `<button data-act="tagih" data-id="${esc(id)}">Ingatkan lewat WhatsApp</button>` : ''}<button data-act="tutup">Tutup</button></div>`);
}

function dlgPelangganForm(p) {
  buka(`<h2 id="dlgJudul">${p ? 'Ubah pelanggan' : 'Tambah pelanggan'}</h2><form data-form="pelanggan" data-id="${esc(p?.id)}" novalidate><div class="isian">
    <label class="penuh">Nama<input name="nama" value="${esc(p?.nama)}" autocomplete="off"></label>
    <label class="penuh">Nomor WhatsApp<input name="hp" inputmode="tel" value="${esc(p?.hp)}" placeholder="Contoh: 0812..." autocomplete="off"></label>
    ${p ? '' : '<label class="penuh">Kasbon lama (Rp)<input name="awal" inputmode="numeric" data-uang placeholder="Kosongkan jika tidak ada" autocomplete="off"></label>'}</div>
    <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Simpan</button></div></form>`);
}

/* ---------- Aksi tombol ---------- */
const CONTOH = [
  ['Beras', 'Sembako', 'kg', 13500, 15000, 50, 10], ['Telur ayam', 'Sembako', 'kg', 27000, 30000, 15, 3],
  ['Minyak goreng 1 L', 'Sembako', 'botol', 17500, 20000, 12, 4], ['Gula pasir', 'Sembako', 'kg', 16500, 18500, 20, 5],
  ['Indomie Goreng', 'Makanan', 'bungkus', 3000, 3500, 80, 20], ['Kerupuk', 'Makanan', 'pcs', 1500, 2000, 30, 10],
  ['Kopi sachet', 'Minuman', 'sachet', 1500, 2000, 60, 12], ['Teh botol', 'Minuman', 'botol', 3500, 5000, 24, 6],
  ['Air mineral 600 ml', 'Minuman', 'botol', 2500, 4000, 48, 12], ['Sabun mandi', 'Kebutuhan rumah', 'pcs', 3500, 4500, 18, 5],
  ['Deterjen sachet', 'Kebutuhan rumah', 'sachet', 1700, 2000, 4, 10], ['Gas elpiji 3 kg', 'Kebutuhan rumah', 'tabung', 19000, 22000, 8, 3],
];

function setQty(key, n) {
  const k = keranjang.get(key);
  if (!k) return;
  if (n > 0) k.q = bulat(n); else keranjang.delete(key);
  gambarKasir();
}

function masukkan(id, pid = '') {
  const key = `${id}|${pid}`;
  if (!keranjang.has(key)) keranjang.set(key, { id, pid, q: 0 });
  setQty(key, keranjang.get(key).q + 1);
}

const aksi = {
  tab: el => { tab = el.dataset.tab; $('#keranjang').classList.remove('buka'); gambar(); scrollTo(0, 0); },
  tutup,
  kategori: el => { kategori = el.dataset.id; gambarKasir(); },
  tambah: el => {
    const b = cariId(data.barang, el.dataset.id);
    if (satuanLain(b).length) dlgSatuan(b); else masukkan(b.id);
  },
  'pilih-satuan': el => { tutup(); masukkan(el.dataset.id, el.dataset.pid); },
  plus: el => setQty(el.dataset.id, keranjang.get(el.dataset.id).q + 1),
  kurang: el => setQty(el.dataset.id, keranjang.get(el.dataset.id).q - 1),
  'paket-baru': () => {
    $('#daftarPaket').insertAdjacentHTML('beforeend', barisPaket());
    $('#daftarPaket').lastElementChild.querySelector('input').focus();
  },
  'paket-hapus': el => el.closest('.paket').remove(),
  'buka-kasir': () => buka(`<h2 id="dlgJudul">Buka kasir</h2><form data-form="bukaKasir" novalidate><label class="label">Modal awal di laci (Rp)<input class="uang" name="modal" inputmode="numeric" data-uang autocomplete="off" placeholder="0"></label>
    <p class="kecil redup">Uang kembalian yang sudah ada di laci sebelum jualan.</p><p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Buka kasir</button></div></form>`),
  'tutup-kasir': dlgTutupKasir,
  dompet: el => dlgDompet(el.dataset.id),
  'mutasi-hapus': el => {
    if (!confirm('Hapus catatan dompet ini? Saldonya ikut berubah.')) return;
    if (ubah(d => { d.mutasi = d.mutasi.filter(m => m.id !== el.dataset.id); })) toast('Catatan dihapus');
  },
  'keluar-baru': () => dlgKeluar(),
  'keluar-ubah': el => dlgKeluar(cariId(data.keluar, el.dataset.id)),
  'keluar-hapus': el => {
    if (!confirm('Hapus catatan pengeluaran ini?')) return;
    if (ubah(d => { d.keluar = d.keluar.filter(x => x.id !== el.dataset.id); })) { tutup(); toast('Pengeluaran dihapus'); }
  },
  kosongkan: () => { if (confirm('Kosongkan keranjang?')) { keranjang.clear(); gambarKasir(); } },
  'buka-keranjang': () => $('#keranjang').classList.add('buka'),
  'tutup-keranjang': () => $('#keranjang').classList.remove('buka'),
  bayar: dlgBayar,
  uang: el => { $('[name=uang]', dlg).value = isiUang(el.dataset.id); galat(''); hitungKembalian(); },
  isi: el => { $(`[name=${el.dataset.nama}]`, dlg).value = el.dataset.id; galat(''); },
  'pilih-foto': () => $('#fileFoto').click(),
  'hapus-foto': () => { fotoBaru = null; gambarFotoForm(); },
  'barang-baru': () => dlgBarang(),
  'barang-ubah': el => dlgBarang(cariId(data.barang, el.dataset.id)),
  'barang-hapus': el => {
    const b = cariId(data.barang, el.dataset.id);
    if (!confirm(`Hapus ${b.nama}? Riwayat penjualannya tetap ada.`)) return;
    if (ubah(d => { d.barang = d.barang.filter(x => x.id !== b.id); })) { tutup(); toast('Barang dihapus'); simpanFoto(b.id, null).catch(() => {}); }
  },
  'filter-stok': el => { saringan = el.dataset.id; gambarBarang(); },
  'hari-mati': el => { hariMati = Number(el.dataset.id); gambarBarang(); },
  'lihat-restock': () => { $('#pengingat').hidden = true; saringan = 'restock'; $('#cariBarang').value = ''; aksi.tab({ dataset: { tab: 'barang' } }); },
  'laris-jenis': el => { terlaris.jenis = el.dataset.id; terlaris.mundur = 0; gambarLaporan(); },
  'laris-geser': el => { terlaris.mundur = Math.max(0, terlaris.mundur + Number(el.dataset.id)); gambarLaporan(); },
  'laris-urut': el => { terlaris.urut = el.dataset.id; gambarLaporan(); },
  stok: el => {
    const b = cariId(data.barang, el.dataset.id);
    buka(`<h2 id="dlgJudul">Tambah stok ${esc(b.nama)}</h2><p class="redup">Stok sekarang ${esc(teksJumlah(b, b.stok))}</p><br>
      <form data-form="stok" data-id="${esc(b.id)}" novalidate><div class="isian">${b.paket.length ? `<label class="penuh">Satuan<select name="satuanMasuk"><option value="">${esc(b.satuan)}</option>${b.paket.map(p => `<option value="${esc(p.id)}">${esc(p.nama)} isi ${angka(p.isi)}</option>`).join('')}</select></label>` : ''}
      <label>Jumlah masuk<input name="qty" inputmode="decimal" autocomplete="off"></label>
      <label>Harga beli per <span id="perSatuan">${esc(b.satuan)}</span><input name="beli" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(b.beli)}"></label></div>
      <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Simpan</button></div></form>`);
  },
  contoh: () => {
    if (ubah(d => { for (const [nama, kat, satuan, beli, jual, stok, min] of CONTOH) d.barang.push({ id: uid(), nama, kategori: kat, satuan, barcode: '', beli, jual, stok, min, grosirMin: 0, grosirHarga: 0, ecerNama: '', ecerIsi: 0, ecerHarga: 0, paket: [] }); }))
      toast('Barang contoh ditambahkan. Sesuaikan harganya di menu Barang.');
  },
  'pelanggan-baru': () => dlgPelangganForm(),
  'pelanggan-ubah': el => dlgPelangganForm(cariId(data.pelanggan, el.dataset.id)),
  pelanggan: el => dlgPelanggan(el.dataset.id),
  tagih: el => {
    const p = cariId(data.pelanggan, el.dataset.id);
    kirimWa(p.hp, `Halo ${p.nama}, sekadar mengingatkan kasbon di ${data.toko.nama} sebesar ${rp(saldo(p.id))}. Terima kasih.`);
  },
  rentang: el => { rentang = Number(el.dataset.id); gambarLaporan(); },
  struk: el => dlgStruk(el.dataset.id),
  cetak: () => (android ? android.cetak() : print()),
  'kirim-struk': el => {
    const t = cariId(data.trx, el.dataset.id);
    kirimWa(cariId(data.pelanggan, t.pelangganId)?.hp, teksStruk(t));
  },
  'trx-batal': el => {
    const id = el.dataset.id;
    if (!confirm('Batalkan transaksi ini? Stok dikembalikan dan kasbonnya dihapus.')) return;
    if (ubah(d => {
      const t = cariId(d.trx, id);
      if (t.batal) return;
      t.batal = true;
      t.waktuBatal = Date.now();
      for (const i of t.items) { const b = cariId(d.barang, i.id); if (b) b.stok = rapiStok(b, b.stok + i.qty * i.isi); }
      d.bon = d.bon.filter(b => b.trxId !== id);
    })) { tutup(); toast('Transaksi dibatalkan'); }
  },
  pengaturan: () => { if (adalahKasir()) { buka(`<h2 id="dlgJudul">Pengaturan</h2>${tombolTema()}${tombolHarian}${htmlSinkron()}<div class="tombol"><button data-act="tutup">Tutup</button></div>`); return gambarStatus(); }
    buka(`<h2 id="dlgJudul">Pengaturan</h2><form data-form="toko" novalidate><div class="isian">
    <label class="penuh">Nama warung<input name="nama" value="${esc(data.toko.nama)}" autocomplete="off"></label>
    <label class="penuh">Alamat di struk<input name="alamat" value="${esc(data.toko.alamat)}" autocomplete="off"></label></div>
    <p class="galat" role="alert"></p><button class="utama lebar">Simpan</button></form>
    ${tombolTema()}${tombolHarian}${htmlSinkron()}<h3 class="sub">Cadangan data</h3><p class="kecil redup">Unduh cadangan secara rutin. Tanpa akun, data hanya tersimpan di perangkat ini dan hilang bila HP rusak atau data browser dihapus.</p>
    <div class="tombol"><button data-act="cadangkan">Unduh cadangan</button><button data-act="pulihkan">Pulihkan cadangan</button><button data-act="tutup">Tutup</button></div>`); gambarStatus(); },
  tema: el => {
    try { localStorage.setItem('warung-tema', el.dataset.id); } catch { return toast('Gagal menyimpan: penyimpanan penuh.'); }
    pasangTema();
    for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b === el);
  },
  cadangkan: () => {
    const d = new Date(), dua = n => String(n).padStart(2, '0');
    const nama = `cadangan-warung-${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}.json`;
    const isi = JSON.stringify({ ...data, foto: Object.fromEntries(foto) });
    if (android) return android.simpan(nama, isi);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([isi], { type: 'application/json' }));
    a.download = nama;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  pulihkan: () => $('#filePulihkan').click(),
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (KHUSUS_PEMILIK.has(el.dataset.act) && adalahKasir()) return toast(HANYA_PEMILIK);
  aksi[el.dataset.act]?.(el);
});

/* ---------- Kiriman formulir ---------- */
let sibuk = false;
const kirim = {
  async barang(f, id) {
    if (sibuk) return;
    const b = { nama: f.nama.value.trim(), kategori: f.kategori.value.trim(), satuan: f.satuan.value.trim() || 'pcs', barcode: f.barcode.value.trim(),
      beli: bacaUang(f.beli.value), jual: bacaUang(f.jual.value), stok: bacaJumlah(f.stok.value), min: bacaJumlah(f.min.value),
      grosirMin: bacaJumlah(f.grosirMin.value), grosirHarga: bacaUang(f.grosirHarga.value),
      ecerNama: f.ecerNama.value.trim() || 'batang', ecerIsi: bacaJumlah(f.ecerIsi.value), ecerHarga: bacaUang(f.ecerHarga.value), paket: [] };
    const sisa = bacaJumlah(f.ecerSisa.value), isiLama = cariId(data.barang, id)?.ecerIsi;
    if (!b.nama) return galat('Isi nama barang.');
    if (!b.jual) return galat('Isi harga jual.');
    if (Number.isNaN(b.stok) || Number.isNaN(b.min)) return galat('Stok harus berupa angka, misalnya 10 atau 2,5.');
    if (!b.ecerIsi && !b.ecerHarga) b.ecerNama = '';
    else if (!Number.isInteger(b.ecerIsi) || b.ecerIsi < 2 || !b.ecerHarga) return galat('Untuk jual eceran, isi jumlah per satuan (misalnya 12) dan harga ecerannya.');
    if (!Number.isInteger(sisa)) return galat('Sisa eceran harus berupa angka bulat.');
    if (sisa && !b.ecerIsi && !isiLama) return galat('Sisa eceran hanya untuk barang yang dijual eceran.');
    if (sisa) b.stok += sisa / (b.ecerIsi || isiLama);
    // Stok bisa berkurang di perangkat lain selama formulir terbuka, jadi yang dipakai selisihnya.
    if (id) b.stok = (cariId(data.barang, id)?.stok ?? 0) + b.stok - Number($('form', dlg).dataset.stok);
    b.stok = rapiStok(b, b.stok);
    if (Number.isNaN(b.grosirMin) || !b.grosirMin !== !b.grosirHarga) return galat('Untuk harga grosir, isi jumlah minimal dan harganya.');
    if (b.grosirHarga && b.grosirHarga >= b.jual) return galat('Harga grosir harus lebih murah dari harga jual.');
    for (const el of dlg.querySelectorAll('.paket')) {
      const v = k => $(`[data-p=${k}]`, el).value.trim();
      if (!v('nama') && !v('isi') && !v('harga')) continue;
      const p = { id: el.dataset.id || uid(), nama: v('nama'), isi: bacaJumlah(v('isi')), harga: bacaUang(v('harga')) };
      if (!p.nama || !(p.isi > 0) || p.isi === 1 || !p.harga) return galat('Lengkapi nama, isi, dan harga satuan besar. Isinya harus lebih dari 1.');
      b.paket.push(p);
    }
    const kembar = b.barcode && data.barang.find(x => x.barcode === b.barcode && x.id !== id);
    if (kembar) return galat(`Barcode ini sudah dipakai ${kembar.nama}.`);
    const idBaru = id || uid();
    if (fotoBaru !== undefined) {
      sibuk = true;
      try { await simpanFoto(idBaru, fotoBaru); } catch { return galat('Foto gagal disimpan, mungkin penyimpanan penuh. Hapus foto lalu coba lagi.'); } finally { sibuk = false; }
    }
    if (ubah(d => { if (id) Object.assign(cariId(d.barang, id), b); else d.barang.push({ id: idBaru, ...b }); })) { tutup(); toast('Barang disimpan'); }
  },
  stok(f, id) {
    const n = bacaJumlah(f.qty.value);
    if (!(n > 0)) return galat('Isi jumlah barang yang masuk.');
    if (ubah(d => { const b = cariId(d.barang, id), isi = cariId(b.paket, f.satuanMasuk?.value)?.isi || 1; b.stok = rapiStok(b, b.stok + n * isi); b.beli = Math.round(bacaUang(f.beli.value) / isi); })) { tutup(); toast('Stok ditambahkan'); }
  },
  bayar(f) {
    if (!keranjang.size) return tutup();
    const total = totalKeranjang(), metode = f.metode.value;
    const bayar = metode === 'tunai' ? bacaUang(f.uang.value) : metode === 'qris' ? total : 0;
    if (metode === 'tunai' && bayar < total) return galat('Uang diterima masih kurang.');
    let pid = '', baru = null;
    if (metode === 'kasbon') {
      pid = f.pelanggan.value;
      if (!pid) {
        const nama = f.nama.value.trim();
        if (!nama) return galat('Isi nama pelanggan.');
        if (data.pelanggan.some(p => p.nama.toLowerCase() === nama.toLowerCase())) return galat('Nama ini sudah ada. Pilih dari daftar pelanggan.');
        baru = { id: uid(), nama, hp: f.hp.value.trim() };
        pid = baru.id;
      }
    }
    const t = { id: uid(), waktu: Date.now(), total, bayar, metode, pelangganId: pid, batal: false, waktuBatal: 0, oleh: adalahKasir() ? bacaS().nama : '',
      items: isiKeranjang().map(({ b, q, harga, isi, satuan }) => ({ id: b.id, nama: b.nama, satuan, jual: harga, beli: b.beli * isi, qty: q, isi, dasar: b.satuan })) };
    const ok = ubah(d => {
      if (baru) d.pelanggan.push(baru);
      d.trx.push(t);
      for (const i of t.items) { const b = cariId(d.barang, i.id); b.stok = rapiStok(b, b.stok - i.qty * i.isi); }
      if (metode === 'kasbon') d.bon.push({ id: uid(), pelangganId: pid, waktu: t.waktu, jumlah: total, trxId: t.id, catatan: [...new Set(t.items.map(i => i.nama))].join(', '), metode: 'tunai' });
    });
    if (!ok) return;
    keranjang.clear();
    $('#cariKasir').value = '';
    gambarKasir();
    dlgStruk(t.id, true);
    navigator.storage?.persist?.();
  },
  bon(f, id) {
    const n = bacaUang(f.jumlah.value), bayar = f.jenis.value === 'bayar';
    if (!n) return galat('Isi jumlahnya.');
    if (bayar && n > saldo(id)) return galat(`Pembayaran melebihi sisa kasbon ${rp(Math.max(0, saldo(id)))}.`);
    if (ubah(d => { d.bon.push({ id: uid(), pelangganId: id, waktu: Date.now(), jumlah: bayar ? -n : n, trxId: '', catatan: f.catatan.value.trim(), metode: f.lewat.value }); })) {
      dlgPelanggan(id);
      toast(bayar ? 'Pembayaran dicatat' : 'Kasbon dicatat');
    }
  },
  pelanggan(f, id) {
    const nama = f.nama.value.trim(), hp = f.hp.value.trim(), awal = f.awal ? bacaUang(f.awal.value) : 0;
    if (!nama) return galat('Isi nama pelanggan.');
    if (data.pelanggan.some(p => p.id !== id && p.nama.toLowerCase() === nama.toLowerCase())) return galat('Nama ini sudah ada.');
    if (ubah(d => {
      if (id) return Object.assign(cariId(d.pelanggan, id), { nama, hp });
      const p = { id: uid(), nama, hp };
      d.pelanggan.push(p);
      if (awal) d.bon.push({ id: uid(), pelangganId: p.id, waktu: Date.now(), jumlah: awal, trxId: '', catatan: 'Kasbon lama', metode: 'tunai' });
    })) { tutup(); toast('Pelanggan disimpan'); }
  },
  keluar(f, id) {
    const jumlah = bacaUang(f.jumlah.value), jenis = f.jenis.value, lama = id && cariId(data.keluar, id);
    if (!jumlah) return galat('Isi jumlahnya.');
    if (!jenis) return galat('Pilih untuk apa uangnya.');
    if (!f.tanggal.value || f.tanggal.value > inputTgl(Date.now())) return galat('Tanggalnya belum benar.');
    // Jam dipertahankan jika tanggal tidak diubah, supaya hitungan laci tetap tepat.
    const waktu = lama && inputTgl(lama.waktu) === f.tanggal.value ? lama.waktu
      : f.tanggal.value === inputTgl(Date.now()) ? Date.now() : new Date(f.tanggal.value + 'T12:00:00').getTime();
    const k = { waktu, jumlah, jenis, catatan: f.catatan.value.trim(), dari: f.dari.value, laci: f.dari.value === 'laci' };
    if (ubah(d => { if (id) Object.assign(cariId(d.keluar, id), k); else d.keluar.push({ id: uid(), ...k }); })) { tutup(); toast('Pengeluaran disimpan'); }
  },
  dompet(f, jenis) {
    const m = { id: uid(), waktu: Date.now(), jenis, tunai: 0, rekening: 0, laci: false, catatan: f.catatan?.value.trim() || '' };
    if (jenis === 'awal' || jenis === 'sesuai') {
      const s = jenis === 'awal' ? { tunai: 0, rekening: 0 } : saldoDompet();
      for (const k of ['tunai', 'rekening']) m[k] = jenis === 'sesuai' && f[k].value === f[k].dataset.semula ? 0 : bacaUang(f[k].value) - s[k];
      if (jenis === 'sesuai' && !m.tunai && !m.rekening) return galat('Saldonya sudah sama, tidak ada yang diubah.');
    } else {
      const n = bacaUang(f.jumlah.value);
      if (!n) return galat('Isi jumlahnya.');
      if (jenis === 'tambah') {
        m[f.ke.value === 'rekening' ? 'rekening' : 'tunai'] = n;
        m.laci = f.ke.value === 'laci';
      } else {
        const s = saldoDompet(), setor = f.arah.value === 'setor';
        if (n > (setor ? s.tunai : s.rekening)) return galat(`Saldo ${setor ? 'tunai' : 'rekening'} hanya ${rp(setor ? s.tunai : s.rekening)}.`);
        m.tunai = setor ? -n : n;
        m.rekening = -m.tunai;
        m.laci = !!f.laci?.checked;
      }
    }
    if (ubah(d => { d.mutasi.push(m); })) { tutup(); toast('Dompet diperbarui'); }
  },
  bukaKasir(f) {
    if (kasirBuka()) return tutup();
    const modal = bacaUang(f.modal.value);
    if (ubah(d => { d.kasir.push({ id: uid(), buka: Date.now(), modal, tutup: 0, seharusnya: 0, uang: 0, catatan: '' }); })) { tutup(); toast('Kasir dibuka. Selamat berjualan!'); }
  },
  tutupKasir(f) {
    const k = kasirBuka();
    if (!k) return tutup();
    if (!f.hitung.value) return galat('Isi jumlah uang yang Anda hitung. Tulis 0 kalau laci kosong.');
    const uang = bacaUang(f.hitung.value), seharusnya = hitungLaci(k).total, selisih = uang - seharusnya;
    if (!ubah(d => { Object.assign(cariId(d.kasir, k.id), { tutup: Date.now(), uang, seharusnya, catatan: f.catatan.value.trim() }); })) return;
    buka(`${kucing(selisih ? '' : 'senang')}<h2 id="dlgJudul">Kasir ditutup</h2><div class="kembali baris"><span>Selisih</span><span>${labelSelisih(selisih)}</span></div>
      <p class="kecil redup">Seharusnya ${rp(seharusnya)}, dihitung ${rp(uang)}.</p><div class="tombol"><button class="utama" data-act="tutup">Selesai</button></div>`);
  },
  toko(f) {
    const nama = f.nama.value.trim();
    if (!nama) return galat('Isi nama warung.');
    if (ubah(d => { d.toko = { nama, alamat: f.alamat.value.trim() }; })) { tutup(); toast('Pengaturan disimpan'); }
  },
};
dlg.addEventListener('submit', e => {
  e.preventDefault();
  galat('');
  kembalikan(document.activeElement); // Enter mengirim formulir tanpa meninggalkan isian
  kirim[e.target.dataset.form](e.target.elements, e.target.dataset.id || '');
});

/* ---------- Isian ---------- */
// Isian bertanda data-kosong langsung kosong saat diketuk. Jika ditinggal tanpa diketik, nilai lama kembali.
// Dengan "wajib", nilai lama juga kembali jika isian ditinggal kosong setelah diketik.
function kembalikan(el) {
  if (!el?.dataset || el.dataset.lama === undefined) return;
  if (!el.value.trim() && (!el.dataset.diketik || el.dataset.kosong === 'wajib')) el.value = el.dataset.lama;
  delete el.dataset.lama;
  delete el.dataset.diketik;
}
dlg.addEventListener('focusin', e => {
  const el = e.target;
  if (el.dataset.kosong === undefined || el.dataset.lama !== undefined) return;
  el.dataset.lama = el.value;
  el.value = '';
});
dlg.addEventListener('focusout', e => kembalikan(e.target));
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'cariKasir') gambarKasir();
  if (el.id === 'cariBarang') gambarBarang();
  if (el.dataset.lama !== undefined) el.dataset.diketik = '1';
  // Di hitungan laci dan saldo dompet, angka 0 berarti laci kosong, jadi tidak dihapus.
  if (el.matches('[data-uang]')) el.value = isiUang(bacaUang(el.value)) || (['hitung', 'tunai', 'rekening'].includes(el.name) && /0/.test(el.value) ? '0' : '');
  if (el.name === 'hitung') $('#selisih').innerHTML = el.value ? labelSelisih(bacaUang(el.value) - hitungLaci(kasirBuka()).total) : '-';
  if (el.name === 'uang') hitungKembalian();
  if (el.name === 'nama' && $('#pratinjau')) gambarFotoForm();
  if (dlg.contains(el)) galat('');
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.qty) {
    const n = bacaJumlah(el.value);
    if (Number.isNaN(n)) gambarKasir(); else setQty(el.dataset.qty, n);
  }
  if (el.name === 'metode') dlg.querySelectorAll('[data-untuk]').forEach(d => { d.hidden = d.dataset.untuk !== el.value; });
  if (el.name === 'jenis' && el.type === 'radio') $('#lewat').hidden = el.value !== 'bayar';
  if (el.name === 'satuanMasuk') {
    const b = cariId(data.barang, el.form.dataset.id), p = cariId(b.paket, el.value);
    $('#perSatuan').textContent = p ? p.nama : b.satuan;
    el.form.elements.beli.value = isiUang(b.beli * (p ? p.isi : 1));
  }
  if (el.name === 'pelanggan') dlg.querySelectorAll('[data-baru]').forEach(d => { d.hidden = !!el.value; });
});
// Alat scan barcode USB/Bluetooth mengetik kode lalu menekan Enter.
$('#cariKasir').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const kode = e.target.value.trim();
  if (!kode) return;
  const b = data.barang.find(x => x.barcode === kode);
  if (b) { e.target.value = ''; masukkan(b.id); }
  else if (/^\d{8,14}$/.test(kode)) { e.target.value = ''; gambarKasir(); if (adalahKasir()) toast('Barang dengan barcode ini belum terdaftar.'); else dlgBarang(null, kode); }
});
$('#fileFoto').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const formulir = $('form', dlg);
  let isi;
  try { isi = await kecilkan(file); } catch { return galat('Gambar ini tidak bisa dibaca. Coba foto JPG atau PNG.'); }
  if (!formulir?.isConnected) return; // dialog sudah ditutup
  fotoBaru = isi;
  galat('');
  gambarFotoForm();
});
$('#filePulihkan').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let d, isiFoto = null;
  try {
    const mentah = JSON.parse(await file.text());
    d = rapikan(mentah);
    // Cadangan versi lama belum punya foto; foto yang ada dibiarkan.
    if (mentah.foto && typeof mentah.foto === 'object') isiFoto = Object.entries(mentah.foto).filter(([, v]) => FOTO_SAH.test(v));
  } catch { return toast('File ini bukan cadangan warung yang valid.'); }
  if (!confirm(`Ganti semua data di perangkat ini dengan cadangan (${d.barang.length} barang, ${d.trx.length} transaksi)?${bacaS()?.uid ? ' Data online di semua perangkat juga ikut diganti.' : ''}`)) return;
  if (!ubah(() => { data = d; })) return;
  let pesan = 'Data dipulihkan';
  if (isiFoto) {
    try { await tulisFoto(s => { s.clear(); for (const [k, v] of isiFoto) s.put(v, k); }); const lama = [...foto.keys()]; await muatFoto(); new Set([...lama, ...foto.keys()]).forEach(catatFoto); }
    catch { pesan = 'Data dipulihkan, tetapi fotonya gagal disimpan.'; }
  }
  keranjang.clear();
  gambar();
  tutup();
  toast(pesan);
});

document.querySelectorAll('[data-ikon]').forEach(el => { el.innerHTML = IKON[el.dataset.ikon]; });
gambar();
const fotoSiap = muatFoto().then(gambar, () => toast('Foto barang tidak bisa dimuat.'));
mulaiSinkron();
mulaiHarian();
mulaiChat();
// Tombol kembali di APK. Mengembalikan true jika ada yang ditutup.
window.kembaliAndroid = () => {
  const k = $('#keranjang');
  if (dlg.open) dlg.close();
  else if (k.classList.contains('buka')) k.classList.remove('buka');
  else if (tab !== 'kasir') aksi.tab({ dataset: { tab: 'kasir' } });
  else return false;
  return true;
};
if (!android && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
