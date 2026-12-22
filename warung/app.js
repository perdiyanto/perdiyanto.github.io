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
const METODE = { tunai: 'Tunai', qris: 'QRIS/Transfer', kasbon: 'Kasbon' };

let waktuToast;
function toast(pesan) {
  $('#toast').textContent = pesan;
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => { $('#toast').textContent = ''; }, 3500);
}

/* ---------- Data ---------- */
const KUNCI = 'warung-data';
const kosong = () => ({ versi: 1, toko: { nama: 'Warung Saya', alamat: '' }, barang: [], trx: [], pelanggan: [], bon: [] });

// Merapikan data dari penyimpanan atau file cadangan. Melempar galat jika bentuknya salah.
function rapikan(d) {
  if (!d || typeof d !== 'object' || d.versi !== 1) throw new Error('Format data tidak dikenal');
  for (const k of ['barang', 'trx', 'pelanggan', 'bon']) if (!Array.isArray(d[k])) throw new Error('Data tidak lengkap');
  const n = x => (Number.isFinite(Number(x)) ? Number(x) : 0);
  const s = x => String(x ?? '');
  return {
    versi: 1,
    toko: { nama: s(d.toko?.nama) || 'Warung Saya', alamat: s(d.toko?.alamat) },
    barang: d.barang.map(b => ({ id: s(b.id), nama: s(b.nama), kategori: s(b.kategori), satuan: s(b.satuan) || 'pcs', barcode: s(b.barcode), beli: n(b.beli), jual: n(b.jual), stok: n(b.stok), min: n(b.min) })),
    trx: d.trx.map(t => ({
      id: s(t.id), waktu: n(t.waktu), total: n(t.total), bayar: n(t.bayar), metode: METODE[t.metode] ? t.metode : 'tunai',
      pelangganId: s(t.pelangganId), batal: !!t.batal,
      items: (Array.isArray(t.items) ? t.items : []).map(i => ({ id: s(i.id), nama: s(i.nama), satuan: s(i.satuan), jual: n(i.jual), beli: n(i.beli), qty: n(i.qty) })),
    })),
    pelanggan: d.pelanggan.map(p => ({ id: s(p.id), nama: s(p.nama), hp: s(p.hp) })),
    bon: d.bon.map(b => ({ id: s(b.id), pelangganId: s(b.pelangganId), waktu: n(b.waktu), jumlah: n(b.jumlah), trxId: s(b.trxId), catatan: s(b.catatan) })),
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
let keranjang = new Map(); // id barang -> jumlah
let tab = 'kasir', kategori = '', rentang = 0, hanyaTipis = false;

// Semua perubahan lewat sini. Jika gagal tersimpan, perubahan dibatalkan.
function ubah(fn) {
  fn(data);
  try {
    localStorage.setItem(KUNCI, JSON.stringify(data));
  } catch (e) {
    data = muat();
    gambar();
    toast('Gagal menyimpan: penyimpanan HP/browser penuh.');
    return false;
  }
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
const totalKeranjang = () => [...keranjang].reduce((j, [id, q]) => j + Math.round(cariId(data.barang, id).jual * q), 0);
const cocok = (b, q) => (b.nama + ' ' + b.kategori + ' ' + b.barcode).toLowerCase().includes(q.trim().toLowerCase());
const urutNama = (a, b) => a.nama.localeCompare(b.nama, 'id');

/* ---------- Tampilan ---------- */
function gambar() {
  for (const id of keranjang.keys()) if (!cariId(data.barang, id)) keranjang.delete(id);
  $('#namaToko').textContent = data.toko.nama;
  document.title = data.toko.nama;
  document.querySelectorAll('.menu button').forEach(b => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('main > section').forEach(s => { s.hidden = s.id !== 'tab-' + tab; });
  ({ kasir: gambarKasir, barang: gambarBarang, kasbon: gambarKasbon, laporan: gambarLaporan })[tab]();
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
      const n = keranjang.get(b.id);
      return `<button class="produk ${n ? 'dipilih' : ''}" data-act="tambah" data-id="${esc(b.id)}">
        <span class="gbr">${gambarBarangHtml(b.id, b.nama)}</span><b>${esc(b.nama)}</b>${n ? `<span class="jml">${angka(n)}</span>` : ''}
        <span class="kecil redup"><span class="${isTipis(b) ? 'tipis' : ''}">Stok ${angka(b.stok)} ${esc(b.satuan)}</span></span>
        <span class="harga">${rp(b.jual)}</span></button>`;
    }).join('');

  const total = totalKeranjang();
  const el = $('#keranjang');
  const gulir = $('ul', el)?.scrollTop || 0;
  el.innerHTML = `<div class="judul"><h2 class="sub">Keranjang</h2><div class="aksi">
      ${keranjang.size ? '<button data-act="kosongkan">Kosongkan</button>' : ''}<button data-act="tutup-keranjang">Tutup</button></div></div>
    <ul>${keranjang.size ? [...keranjang].map(([id, n]) => {
      const b = cariId(data.barang, id);
      return `<li><div class="baris"><div class="brg"><span class="gbr mini">${gambarBarangHtml(id, b.nama)}</span><div><b>${esc(b.nama)}</b>
        <div class="kecil redup">${rp(b.jual)} per ${esc(b.satuan)}</div></div></div><b>${rp(b.jual * n)}</b></div>
        ${n > b.stok ? `<div class="kecil merah">Stok tercatat hanya ${angka(b.stok)}</div>` : ''}
        <div class="qty"><button data-act="kurang" data-id="${esc(id)}" aria-label="Kurangi ${esc(b.nama)}">−</button>
        <input inputmode="decimal" data-qty="${esc(id)}" value="${isiJumlah(n)}" aria-label="Jumlah ${esc(b.nama)}">
        <button data-act="tambah" data-id="${esc(id)}" aria-label="Tambah ${esc(b.nama)}">+</button></div></li>`;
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
  const nTipis = data.barang.filter(isTipis).length;
  if (!nTipis) hanyaTipis = false;
  const daftar = data.barang.filter(b => cocok(b, q) && (!hanyaTipis || isTipis(b))).sort(urutNama);
  $('#daftarBarang').innerHTML = !data.barang.length ? '<br>' + belumAdaBarang : `
    <div class="chips"><button data-act="filter-stok" data-id="" aria-pressed="${!hanyaTipis}">Semua (${data.barang.length})</button>
    ${nTipis ? `<button data-act="filter-stok" data-id="1" aria-pressed="${hanyaTipis}">Stok menipis (${nTipis})</button>` : ''}</div>
    ${daftar.length ? `<ul class="daftar">${daftar.map(b => `<li class="baris"><div class="brg"><span class="gbr mini">${gambarBarangHtml(b.id, b.nama)}</span><div><b>${esc(b.nama)}</b>
      <div class="kecil redup">${rp(b.jual)}<br><span class="${isTipis(b) ? 'tipis' : ''}">Stok ${angka(b.stok)} ${esc(b.satuan)}</span></div></div></div>
      <div class="aksi"><button data-act="stok" data-id="${esc(b.id)}" aria-label="Tambah stok ${esc(b.nama)}">+ Stok</button>
      <button data-act="barang-ubah" data-id="${esc(b.id)}" aria-label="Ubah ${esc(b.nama)}">Ubah</button></div></li>`).join('')}</ul>`
      : '<div class="kosong">Tidak ada barang yang cocok.</div>'}`;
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

function gambarLaporan() {
  const semua = data.trx.filter(t => t.waktu >= awalHari(rentang)).sort((a, b) => b.waktu - a.waktu);
  const sah = semua.filter(t => !t.batal);
  const omzet = sah.reduce((j, t) => j + t.total, 0);
  const per = { tunai: 0, qris: 0, kasbon: 0 }, laku = new Map(), hari = new Map();
  let laba = 0, tanpaModal = false;
  for (const t of sah) {
    per[t.metode] += t.total;
    const h = hari.get(tgl(t.waktu)) || { total: 0, n: 0 };
    h.total += t.total; h.n++; hari.set(tgl(t.waktu), h);
    for (const i of t.items) {
      const nilai = Math.round(i.jual * i.qty);
      if (i.beli) laba += nilai - i.beli * i.qty; else tanpaModal = true;
      const l = laku.get(i.id) || { id: i.id, nama: i.nama, satuan: i.satuan, qty: 0, nilai: 0 };
      l.qty += i.qty; l.nilai += nilai; laku.set(i.id, l);
    }
  }
  const terlaris = [...laku.values()].sort((a, b) => b.nilai - a.nilai).slice(0, 10);
  const bayarBon = data.bon.filter(b => b.waktu >= awalHari(rentang) && b.jumlah < 0).reduce((j, b) => j - b.jumlah, 0);
  const BATAS = 100;
  $('#isiLaporan').innerHTML = `<div class="chips">${[[0, 'Hari ini'], [6, '7 hari'], [29, '30 hari']].map(([n, l]) =>
      `<button data-act="rentang" data-id="${n}" aria-pressed="${n === rentang}">${l}</button>`).join('')}</div>
    <div class="ringkas"><div class="redup">Penjualan dari ${sah.length} transaksi</div><div class="besar">${rp(omzet)}</div>
      <dl><div><dt>Laba kotor</dt><dd>${rp(laba)}</dd></div>
      ${Object.keys(per).map(m => `<div><dt>${METODE[m]}</dt><dd>${rp(per[m])}</dd></div>`).join('')}
      <div><dt>Pembayaran kasbon diterima</dt><dd>${rp(bayarBon)}</dd></div></dl>
      ${tanpaModal ? '<p class="kecil redup">Laba belum menghitung barang yang harga belinya kosong.</p>' : ''}</div>
    <div class="dua"><div><h2>Paling laku</h2>${terlaris.length ? `<ul class="daftar">${terlaris.map(l =>
      `<li class="baris"><div class="brg"><span class="gbr mini">${gambarBarangHtml(l.id, l.nama)}</span><div><b>${esc(l.nama)}</b><div class="kecil redup">${angka(l.qty)} ${esc(l.satuan)}</div></div></div><span>${rp(l.nilai)}</span></li>`).join('')}</ul>`
      : `<div class="kosong">${kucing()}<p>Belum ada penjualan.</p></div>`}
      ${rentang && hari.size ? `<h2>Penjualan per hari</h2><ul class="daftar">${[...hari].map(([h, v]) =>
        `<li class="baris"><div><b>${h}</b><div class="kecil redup">${v.n} transaksi</div></div><span>${rp(v.total)}</span></li>`).join('')}</ul>` : ''}</div>
    <div><h2>Transaksi</h2>${semua.length ? `<ul class="daftar">${semua.slice(0, BATAS).map(t => `<li><button class="polos baris" data-act="struk" data-id="${esc(t.id)}">
      <div><b>${t.items.map(i => esc(i.nama)).slice(0, 2).join(', ')}${t.items.length > 2 ? ` +${t.items.length - 2} lagi` : ''}</b>
      <div class="kecil redup">${rentang ? tgl(t.waktu) + ', ' : ''}${jam(t.waktu)} · ${METODE[t.metode]}</div></div>
      <span>${t.batal ? '<span class="merah">Dibatalkan</span>' : rp(t.total)}</span></button></li>`).join('')}</ul>
      ${semua.length > BATAS ? `<p class="kecil redup">Menampilkan ${BATAS} transaksi terbaru dari ${semua.length}.</p>` : ''}`
      : '<div class="kosong">Belum ada transaksi.</div>'}</div></div>`;
}

/* ---------- Dialog ---------- */
const dlg = $('#dlg');
function buka(html) {
  dlg.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const tutup = () => dlg.close();
const galat = pesan => { const g = $('.galat', dlg); if (g) g.textContent = pesan; };
const tombolBatal = '<button type="button" data-act="tutup">Batal</button>';

// Foto pada formulir yang sedang dibuka: undefined = tidak diubah, null = dihapus.
let fotoBaru;
function gambarFotoForm() {
  const id = $('form', dlg).dataset.id, isi = fotoBaru === undefined ? foto.get(id) : fotoBaru;
  $('#pratinjau').innerHTML = isi ? `<img src="${esc(isi)}" alt="Foto barang">` : ikonBarang($('[name=nama]', dlg).value);
  $('#pilihFoto').innerHTML = IKON.kamera + (isi ? 'Ganti foto' : 'Pilih foto');
  $('#hapusFoto').hidden = !isi;
}
function dlgBarang(b, barcode = '') {
  fotoBaru = undefined;
  const v = b || { nama: '', kategori: '', satuan: 'pcs', barcode, beli: 0, jual: 0, stok: 0, min: 5 };
  const kat = [...new Set(data.barang.map(x => x.kategori).filter(Boolean))].sort();
  const satuan = [...new Set(['pcs', 'bungkus', 'botol', 'sachet', 'kg', 'liter', 'tabung', ...data.barang.map(x => x.satuan)])];
  const pilihan = (nama, daftar) => !daftar.length ? '' : `<div class="chips">${daftar.map(x =>
    `<button type="button" data-act="isi" data-nama="${nama}" data-id="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  buka(`<h2 id="dlgJudul">${b ? 'Ubah barang' : 'Tambah barang'}</h2><form data-form="barang" data-id="${esc(b?.id)}" novalidate>
    <div class="foto"><span id="pratinjau" class="gbr"></span><div><button type="button" id="pilihFoto" data-act="pilih-foto"></button>
    <button type="button" id="hapusFoto" class="bahaya" data-act="hapus-foto">Hapus foto</button><p class="kecil redup">Tanpa foto, gambar dipilih dari nama barang.</p></div></div>
    <div class="isian"><label class="penuh">Nama barang<input name="nama" value="${esc(v.nama)}" autocomplete="off"></label>
    <label>Harga jual (Rp)<input name="jual" inputmode="numeric" data-uang data-kosong="wajib" autocomplete="off" value="${isiUang(v.jual)}"></label>
    <label>Harga beli (Rp)<input name="beli" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(v.beli)}" placeholder="Boleh kosong"></label>
    <label>Stok<input name="stok" inputmode="decimal" data-kosong="wajib" autocomplete="off" value="${isiJumlah(v.stok)}"></label>
    <label>Tandai menipis di<input name="min" inputmode="decimal" data-kosong="wajib" autocomplete="off" value="${isiJumlah(v.min)}"></label>
    <div class="penuh"><label>Satuan<input name="satuan" data-kosong="wajib" value="${esc(v.satuan)}" autocomplete="off"></label>${pilihan('satuan', satuan)}</div>
    <div class="penuh"><label>Kategori<input name="kategori" data-kosong value="${esc(v.kategori)}" placeholder="Boleh kosong" autocomplete="off"></label>${pilihan('kategori', kat)}</div>
    <label class="penuh">Barcode (boleh kosong)<input name="barcode" value="${esc(v.barcode)}" autocomplete="off"></label></div>
    <p class="galat" role="alert"></p><div class="tombol">${b ? `<button type="button" class="bahaya" data-act="barang-hapus" data-id="${esc(b.id)}">Hapus</button>` : ''}
    ${tombolBatal}<button class="utama">Simpan</button></div></form>`);
  gambarFotoForm();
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
    ${t.items.map(i => `<div>${esc(i.nama)}</div>${br(`${angka(i.qty)} x ${rp(i.jual)}`, rp(i.jual * i.qty))}`).join('')}<hr>
    ${br('<b>Total</b>', `<b>${rp(t.total)}</b>`)}${t.metode === 'tunai' ? br('Tunai', rp(t.bayar)) + br('<b>Kembalian</b>', `<b>${rp(t.bayar - t.total)}</b>`) : br('Bayar', METODE[t.metode])}
    ${p ? br('Pelanggan', esc(p.nama)) : ''}${t.batal ? '<hr><div class="tengah"><b>DIBATALKAN</b></div>' : '<hr><div class="tengah">Terima kasih</div>'}</div>
    <div class="tombol">${!baru && !t.batal ? `<button class="bahaya" data-act="trx-batal" data-id="${esc(t.id)}">Batalkan transaksi</button>` : ''}
    <button data-act="cetak">Cetak</button><button data-act="kirim-struk" data-id="${esc(t.id)}">Kirim WhatsApp</button><button class="utama" data-act="tutup">${baru ? 'Transaksi baru' : 'Tutup'}</button></div>`);
}
function teksStruk(t) {
  return [`*${data.toko.nama}*`, `${tgl(t.waktu)} ${jam(t.waktu)}`, '',
    ...t.items.map(i => `${i.nama}: ${angka(i.qty)} x ${rp(i.jual)} = ${rp(i.jual * i.qty)}`), '',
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
      <div class="isian"><label>Jumlah (Rp)<input name="jumlah" inputmode="numeric" data-uang autocomplete="off"></label><label>Catatan<input name="catatan" placeholder="Boleh kosong" autocomplete="off"></label></div>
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

function setQty(id, n) {
  if (n > 0) keranjang.set(id, bulat(n)); else keranjang.delete(id);
  gambarKasir();
}

const aksi = {
  tab: el => { tab = el.dataset.tab; $('#keranjang').classList.remove('buka'); gambar(); scrollTo(0, 0); },
  tutup,
  kategori: el => { kategori = el.dataset.id; gambarKasir(); },
  tambah: el => setQty(el.dataset.id, (keranjang.get(el.dataset.id) || 0) + 1),
  kurang: el => setQty(el.dataset.id, (keranjang.get(el.dataset.id) || 0) - 1),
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
  'filter-stok': el => { hanyaTipis = !!el.dataset.id; gambarBarang(); },
  stok: el => {
    const b = cariId(data.barang, el.dataset.id);
    buka(`<h2 id="dlgJudul">Tambah stok ${esc(b.nama)}</h2><p class="redup">Stok sekarang ${angka(b.stok)} ${esc(b.satuan)}</p><br>
      <form data-form="stok" data-id="${esc(b.id)}" novalidate><div class="isian"><label>Jumlah masuk<input name="qty" inputmode="decimal" autocomplete="off"></label>
      <label>Harga beli per ${esc(b.satuan)}<input name="beli" inputmode="numeric" data-uang data-kosong autocomplete="off" value="${isiUang(b.beli)}"></label></div>
      <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Simpan</button></div></form>`);
  },
  contoh: () => {
    if (ubah(d => { for (const [nama, kat, satuan, beli, jual, stok, min] of CONTOH) d.barang.push({ id: uid(), nama, kategori: kat, satuan, barcode: '', beli, jual, stok, min }); }))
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
      for (const i of t.items) { const b = cariId(d.barang, i.id); if (b) b.stok = bulat(b.stok + i.qty); }
      d.bon = d.bon.filter(b => b.trxId !== id);
    })) { tutup(); toast('Transaksi dibatalkan'); }
  },
  pengaturan: () => buka(`<h2 id="dlgJudul">Pengaturan</h2><form data-form="toko" novalidate><div class="isian">
    <label class="penuh">Nama warung<input name="nama" value="${esc(data.toko.nama)}" autocomplete="off"></label>
    <label class="penuh">Alamat di struk<input name="alamat" value="${esc(data.toko.alamat)}" autocomplete="off"></label></div>
    <p class="galat" role="alert"></p><button class="utama lebar">Simpan</button></form>
    <h3 class="sub">Cadangan data</h3><p class="kecil redup">Data hanya tersimpan di browser perangkat ini. Unduh cadangan secara rutin supaya tidak hilang bila HP rusak atau data browser dihapus.</p>
    <div class="tombol"><button data-act="cadangkan">Unduh cadangan</button><button data-act="pulihkan">Pulihkan cadangan</button><button data-act="tutup">Tutup</button></div>`),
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
  if (el) aksi[el.dataset.act]?.(el);
});

/* ---------- Kiriman formulir ---------- */
let sibuk = false;
const kirim = {
  async barang(f, id) {
    if (sibuk) return;
    const b = { nama: f.nama.value.trim(), kategori: f.kategori.value.trim(), satuan: f.satuan.value.trim() || 'pcs', barcode: f.barcode.value.trim(),
      beli: bacaUang(f.beli.value), jual: bacaUang(f.jual.value), stok: bacaJumlah(f.stok.value), min: bacaJumlah(f.min.value) };
    if (!b.nama) return galat('Isi nama barang.');
    if (!b.jual) return galat('Isi harga jual.');
    if (Number.isNaN(b.stok) || Number.isNaN(b.min)) return galat('Stok harus berupa angka, misalnya 10 atau 2,5.');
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
    if (ubah(d => { const b = cariId(d.barang, id); b.stok = bulat(b.stok + n); b.beli = bacaUang(f.beli.value); })) { tutup(); toast('Stok ditambahkan'); }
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
    const t = { id: uid(), waktu: Date.now(), total, bayar, metode, pelangganId: pid, batal: false,
      items: [...keranjang].map(([id, qty]) => { const b = cariId(data.barang, id); return { id, nama: b.nama, satuan: b.satuan, jual: b.jual, beli: b.beli, qty }; }) };
    const ok = ubah(d => {
      if (baru) d.pelanggan.push(baru);
      d.trx.push(t);
      for (const i of t.items) { const b = cariId(d.barang, i.id); b.stok = bulat(b.stok - i.qty); }
      if (metode === 'kasbon') d.bon.push({ id: uid(), pelangganId: pid, waktu: t.waktu, jumlah: total, trxId: t.id, catatan: t.items.map(i => i.nama).join(', ') });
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
    if (ubah(d => { d.bon.push({ id: uid(), pelangganId: id, waktu: Date.now(), jumlah: bayar ? -n : n, trxId: '', catatan: f.catatan.value.trim() }); })) {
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
      if (awal) d.bon.push({ id: uid(), pelangganId: p.id, waktu: Date.now(), jumlah: awal, trxId: '', catatan: 'Kasbon lama' });
    })) { tutup(); toast('Pelanggan disimpan'); }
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
  if (el.matches('[data-uang]')) el.value = isiUang(bacaUang(el.value));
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
  if (el.name === 'pelanggan') dlg.querySelectorAll('[data-baru]').forEach(d => { d.hidden = !!el.value; });
});
// Alat scan barcode USB/Bluetooth mengetik kode lalu menekan Enter.
$('#cariKasir').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const kode = e.target.value.trim();
  if (!kode) return;
  const b = data.barang.find(x => x.barcode === kode);
  if (b) { e.target.value = ''; setQty(b.id, (keranjang.get(b.id) || 0) + 1); }
  else if (/^\d{8,14}$/.test(kode)) { e.target.value = ''; gambarKasir(); dlgBarang(null, kode); }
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
  if (!confirm(`Ganti semua data di perangkat ini dengan cadangan (${d.barang.length} barang, ${d.trx.length} transaksi)?`)) return;
  if (!ubah(() => { data = d; })) return;
  let pesan = 'Data dipulihkan';
  if (isiFoto) {
    try { await tulisFoto(s => { s.clear(); for (const [k, v] of isiFoto) s.put(v, k); }); await muatFoto(); }
    catch { pesan = 'Data dipulihkan, tetapi fotonya gagal disimpan.'; }
  }
  keranjang.clear();
  gambar();
  tutup();
  toast(pesan);
});

document.querySelectorAll('[data-ikon]').forEach(el => { el.innerHTML = IKON[el.dataset.ikon]; });
gambar();
muatFoto().then(gambar, () => toast('Foto barang tidak bisa dimuat.'));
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
