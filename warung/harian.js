'use strict';
/* Cuaca dan pengingat. Pengaturannya milik perangkat ini saja, jadi tidak ikut sinkron atau cadangan. */
const KUNCI_P = 'warung-perangkat';
const PENGINGAT = {
  pagi: { nama: 'Sarapan', jam: '07:00', judul: 'Waktunya sarapan', isi: 'Isi tenaga dulu sebelum warung ramai.' },
  siang: { nama: 'Makan siang', jam: '12:00', judul: 'Waktunya makan siang', isi: 'Istirahat sebentar dan makan dulu, ya.' },
  malam: { nama: 'Makan malam', jam: '18:30', judul: 'Waktunya makan malam', isi: 'Jangan sampai telat makan.' },
  pulang: { nama: 'Pulang', jam: '21:00', judul: 'Waktunya pulang', isi: 'Tutup kasir, cek kunci dan listrik, lalu istirahat.' },
  restock: { nama: 'Restock barang laku', jam: '08:00', judul: 'Waktunya restock' }, // isinya dari data stok
};
function bacaP() {
  let p;
  try { p = JSON.parse(localStorage.getItem(KUNCI_P)); } catch { /* pakai bawaan */ }
  p = p && typeof p === 'object' ? p : {};
  const ingat = {};
  for (const [id, x] of Object.entries(PENGINGAT)) ingat[id] = { jam: x.jam, aktif: true, ...p.ingat?.[id] };
  return { lokasi: null, cuaca: null, sudah: {}, ...p, ingat };
}
function ubahP(fn) {
  const p = bacaP();
  fn(p);
  try { localStorage.setItem(KUNCI_P, JSON.stringify(p)); return true; } catch { return false; }
}

/* ---------- Pengingat ---------- */
const isiRestock = () => {
  const d = perluRestock();
  return d.length ? `Barang laku hampir habis: ${d.slice(0, 4).map(x => x.b.nama).join(', ')}${d.length > 4 ? ` dan ${d.length - 4} lainnya` : ''}.` : '';
};
function daftarPengingat() {
  const p = bacaP();
  return Object.entries(PENGINGAT).filter(([id]) => p.ingat[id].aktif)
    .map(([id, x]) => ({ id, jam: p.ingat[id].jam, judul: x.judul, isi: id === 'restock' ? isiRestock() : x.isi })).filter(x => x.isi);
}
// Di APK pengingat dijadwalkan sebagai alarm Android, jadi tetap muncul saat aplikasi ditutup.
let terkirimAndroid = '';
function segarkanPengingat(mintaIzin = false) {
  if (typeof android?.aturPengingat !== 'function') return;
  const isi = JSON.stringify(daftarPengingat());
  if (isi === terkirimAndroid && !mintaIzin) return;
  terkirimAndroid = isi;
  android.aturPengingat(isi, mintaIzin);
}
const BATAS_TELAT = 60; // menit; pengingat yang lewat lebih lama dari ini tidak ditampilkan lagi
function cekPengingat() {
  const el = $('#pengingat');
  if (dlg.open || !el.hidden) return; // tunggu sampai kasir selesai dengan dialognya
  const kini = new Date(), menit = kini.getHours() * 60 + kini.getMinutes(), hari = inputTgl(kini), sudah = bacaP().sudah;
  const x = daftarPengingat().find(({ id, jam }) => {
    const [j, m] = jam.split(':').map(Number), telat = menit - j * 60 - m;
    return telat >= 0 && telat < BATAS_TELAT && sudah[id] !== `${hari} ${jam}`;
  });
  if (!x) return;
  ubahP(p => { p.sudah[x.id] = `${hari} ${x.jam}`; });
  el.innerHTML = `${kucing('senang')}<div><b>${esc(x.judul)}</b><p class="kecil">${esc(x.isi)}</p></div>
    <div class="aksi">${x.id === 'restock' ? '<button data-act="lihat-restock">Lihat</button>' : ''}<button class="utama" data-act="pengingat-tutup">Oke</button></div>`;
  el.hidden = false;
  if (!android && window.Notification?.permission === 'granted') {
    navigator.serviceWorker?.ready.then(r => r.showNotification(x.judul, { body: x.isi, icon: 'icon-192.png', tag: x.id })).catch(() => {});
  }
}
function dlgPengingat() {
  const p = bacaP();
  const diblokir = android ? typeof android.izinNotifikasi === 'function' && !android.izinNotifikasi() : window.Notification?.permission === 'denied';
  buka(`<h2 id="dlgJudul">Pengingat</h2><p class="kecil redup">${android ? 'Muncul sebagai notifikasi HP setiap hari, walaupun aplikasinya ditutup.'
      : 'Di versi web, pengingat hanya muncul selama halaman warung terbuka. Supaya tetap berbunyi saat ditutup, pakai versi APK.'}</p>
    ${diblokir ? '<p class="galat">Notifikasi warung sedang dimatikan. Nyalakan di pengaturan HP atau browser.</p>' : ''}<br>
    <form data-form="pengingat" novalidate>${Object.entries(PENGINGAT).map(([id, x]) => `<div class="baris ingat"><label class="centang"><input type="checkbox" name="aktif_${id}" ${p.ingat[id].aktif ? 'checked' : ''}>${x.nama}</label>
      <input type="time" name="jam_${id}" value="${esc(p.ingat[id].jam)}" aria-label="Jam ${x.nama}"></div>`).join('')}
    <p class="kecil redup">Pengingat restock hanya muncul kalau ada barang laku yang hampir habis.</p>
    <p class="galat" role="alert"></p><div class="tombol">${tombolBatal}<button class="utama">Simpan</button></div></form>`);
}

/* ---------- Cuaca ---------- */
// Koordinat pusat kota. Perkiraan cuaca berlaku untuk wilayah beberapa kilometer, jadi ini cukup.
const KOTA = {
  'Ambon': [-3.70, 128.18], 'Balikpapan': [-1.24, 116.85], 'Banda Aceh': [5.55, 95.32], 'Bandar Lampung': [-5.43, 105.26], 'Bandung': [-6.92, 107.61], 'Banjarmasin': [-3.32, 114.59],
  'Batam': [1.13, 104.05], 'Bekasi': [-6.24, 107.00], 'Bengkulu': [-3.80, 102.27], 'Bogor': [-6.60, 106.80], 'Cirebon': [-6.71, 108.56], 'Denpasar': [-8.67, 115.21],
  'Depok': [-6.40, 106.82], 'Gorontalo': [0.54, 123.06], 'Jakarta': [-6.20, 106.83], 'Jambi': [-1.61, 103.61], 'Jayapura': [-2.55, 140.70], 'Jember': [-8.17, 113.70],
  'Karawang': [-6.30, 107.30], 'Kediri': [-7.82, 112.01], 'Kendari': [-3.99, 122.51], 'Kupang': [-10.18, 123.60], 'Makassar': [-5.14, 119.42], 'Malang': [-7.98, 112.63],
  'Manado': [1.48, 124.84], 'Mataram': [-8.58, 116.12], 'Medan': [3.59, 98.67], 'Padang': [-0.95, 100.36], 'Palangka Raya': [-2.21, 113.92], 'Palembang': [-2.98, 104.75],
  'Palu': [-0.90, 119.87], 'Pekanbaru': [0.53, 101.45], 'Pontianak': [-0.03, 109.34], 'Purwokerto': [-7.42, 109.24], 'Samarinda': [-0.50, 117.15], 'Semarang': [-6.99, 110.42],
  'Serang': [-6.12, 106.15], 'Sorong': [-0.88, 131.26], 'Sukabumi': [-6.92, 106.93], 'Surabaya': [-7.26, 112.75], 'Surakarta (Solo)': [-7.57, 110.83], 'Tangerang': [-6.18, 106.63],
  'Tasikmalaya': [-7.33, 108.22], 'Tegal': [-6.87, 109.14], 'Ternate': [0.79, 127.38], 'Yogyakarta': [-7.80, 110.37],
};
const JAM = 36e5;
function uraiCuaca(kode = '') {
  const malam = /_night$/.test(kode);
  if (/thunder/.test(kode)) return ['Hujan petir', 'petir'];
  if (/heavyrain/.test(kode)) return ['Hujan lebat', 'hujan'];
  if (/light(rain|sleet)/.test(kode)) return ['Hujan ringan', 'hujan'];
  if (/rain|sleet|snow/.test(kode)) return ['Hujan', 'hujan'];
  if (/^fog/.test(kode)) return ['Berkabut', 'awan'];
  if (/^cloudy/.test(kode)) return ['Mendung', 'awan'];
  if (/^partlycloudy/.test(kode)) return ['Berawan', malam ? 'awan' : 'cerahAwan'];
  return ['Cerah', malam ? 'bulan' : 'cerah'];
}
let galatCuaca = '', sedangCuaca = false;
async function ambilCuaca(paksa = false) {
  const { lokasi, cuaca } = bacaP();
  // Penyedia meminta data yang sama tidak diambil berulang-ulang.
  if (!lokasi || sedangCuaca || (!paksa && cuaca && Date.now() - cuaca.waktu < JAM)) return;
  sedangCuaca = true;
  try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lokasi.lat}&lon=${lokasi.lon}`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(String(r.status));
    const seri = (await r.json()).properties.timeseries.slice(0, 72).map(x => {
      const d = x.data, n = d.next_1_hours || d.next_6_hours;
      return { t: Date.parse(x.time), suhu: Math.round(d.instant.details.air_temperature), kode: n?.summary.symbol_code, mm: n?.details?.precipitation_amount || 0 };
    }).filter(x => x.kode);
    if (!seri.length) throw new Error('kosong');
    ubahP(p => { if (p.lokasi?.lat === lokasi.lat && p.lokasi?.lon === lokasi.lon) p.cuaca = { waktu: Date.now(), seri }; });
    galatCuaca = '';
  } catch {
    galatCuaca = navigator.onLine === false ? 'Tidak ada internet.' : 'Data cuaca belum bisa diambil.';
  } finally { sedangCuaca = false; }
  gambarCuaca();
  if ($('#isiCuaca')) $('#isiCuaca').innerHTML = htmlCuaca();
}
// Jam yang sedang berjalan dan sesudahnya. Kosong jika datanya sudah kedaluwarsa.
function seriCuaca() {
  const seri = bacaP().cuaca?.seri || [], kini = Date.now();
  const i = seri.findLastIndex(x => x.t <= kini);
  return i < 0 ? (seri[0]?.t - kini < JAM ? seri : []) : kini - seri[i].t < 6 * JAM ? seri.slice(i) : [];
}
const basah = x => /rain|thunder|sleet/.test(x.kode) && x.mm >= 0.2;
const pukul = t => String(new Date(t).getHours()).padStart(2, '0') + '.00';
function teksHujan(seri) {
  if (basah(seri[0])) return 'Sekarang kemungkinan hujan. Lindungi barang di luar warung.';
  const h = seri.find(x => x.t < Date.now() + 12 * JAM && basah(x));
  return h ? `Kemungkinan hujan mulai sekitar jam ${pukul(h.t)}.` : 'Tidak ada tanda hujan dalam 12 jam ke depan.';
}
function gambarCuaca() {
  const el = $('#cuaca'), p = bacaP(), seri = seriCuaca();
  if (!seri.length) { el.innerHTML = `${IKON.cerahAwan}<span>${p.lokasi ? 'Cuaca' : 'Atur cuaca'}</span>`; return; }
  const h = !basah(seri[0]) && seri.find(x => x.t < Date.now() + 12 * JAM && basah(x)), [nama, ikon] = uraiCuaca(seri[0].kode);
  el.innerHTML = `${IKON[h ? 'hujan' : ikon]}<span>${seri[0].suhu}° ${h ? `Hujan ${pukul(h.t)}` : nama}</span>`;
}
function htmlCuaca() {
  const seri = seriCuaca();
  if (!seri.length) return `<p>${esc(galatCuaca || 'Memuat cuaca...')}</p>`;
  const [nama, ikon] = uraiCuaca(seri[0].kode), hari = new Map();
  for (const x of seri) {
    if (inputTgl(x.t) === inputTgl(Date.now())) continue;
    const h = hari.get(inputTgl(x.t)) || { t: x.t, min: 99, max: -99, n: 0, basah: 0 };
    h.min = Math.min(h.min, x.suhu); h.max = Math.max(h.max, x.suhu); h.n++; h.basah += basah(x);
    hari.set(inputTgl(x.t), h);
  }
  return `<div class="cuaca-kini">${IKON[ikon]}<div><div class="besar">${seri[0].suhu}°C</div><b>${nama}</b></div></div><p>${teksHujan(seri)}</p>
    <div class="jam-cuaca">${seri.filter(x => x.t < Date.now() + 12 * JAM).map((x, i) => `<div><span class="kecil">${i ? pukul(x.t) : 'Kini'}</span>${IKON[uraiCuaca(x.kode)[1]]}<b>${x.suhu}°</b></div>`).join('')}</div>
    <dl>${[...hari.values()].filter(h => h.n >= 12).slice(0, 2).map(h => `<div><dt>${tgl(h.t)}</dt><dd>${h.min}° sampai ${h.max}°, ${h.basah ? 'ada hujan' : 'tidak hujan'}</dd></div>`).join('')}</dl>
    <p class="kecil redup">Diambil jam ${jam(bacaP().cuaca.waktu)}.${galatCuaca ? ' ' + esc(galatCuaca) : ''} Data: MET Norway (CC BY 4.0). Perkiraan bisa meleset.</p>`;
}
function dlgCuaca() {
  const { lokasi } = bacaP();
  buka(`<h2 id="dlgJudul">Cuaca${lokasi ? ' ' + esc(lokasi.nama) : ''}</h2>${lokasi ? `<div id="isiCuaca" class="ringkas">${htmlCuaca()}</div>` : '<p>Pilih lokasi warung dulu. Lokasi ini hanya dipakai untuk mengambil perkiraan cuaca.</p><br>'}
    <div class="isian"><label class="penuh">Kota terdekat<select name="kota"><option value="">Pilih kota</option>${Object.keys(KOTA).map(k => `<option ${lokasi?.nama === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <button type="button" class="penuh" data-act="lokasi-hp">Pakai lokasi HP</button></div><p class="galat" role="alert"></p>
    <div class="tombol"><button data-act="tutup">Tutup</button></div>`);
  ambilCuaca();
}
function pasangLokasi(nama, lat, lon) {
  // Dibulatkan sekitar 1 km: cukup untuk cuaca, dan alamat persisnya tidak ikut terkirim.
  const dua = n => Math.round(n * 100) / 100;
  if (!ubahP(p => { p.lokasi = { nama, lat: dua(lat), lon: dua(lon) }; p.cuaca = null; })) return galat('Gagal menyimpan lokasi.');
  galatCuaca = '';
  gambarCuaca();
  dlgCuaca();
}

/* ---------- Mulai ---------- */
function mulaiHarian() {
  Object.assign(aksi, {
    cuaca: dlgCuaca,
    'atur-pengingat': dlgPengingat,
    'pengingat-tutup': () => { $('#pengingat').hidden = true; cekPengingat(); },
    'lokasi-hp': el => {
      if (!navigator.geolocation) return galat('HP ini tidak bisa membaca lokasi. Pilih kota terdekat.');
      el.disabled = true;
      el.textContent = 'Mencari lokasi...';
      const selesai = fn => x => { if (el.isConnected) { el.disabled = false; el.textContent = 'Pakai lokasi HP'; fn(x); } };
      navigator.geolocation.getCurrentPosition(selesai(x => pasangLokasi('di lokasi Anda', x.coords.latitude, x.coords.longitude)),
        selesai(e => galat(e.code === 1 ? 'Izin lokasi ditolak. Pilih kota terdekat saja.' : 'Lokasi tidak ditemukan. Nyalakan lokasi HP, atau pilih kota terdekat.')),
        { timeout: 20000, maximumAge: 6e5 });
    },
  });
  kirim.pengingat = f => {
    const ingat = {};
    for (const id in PENGINGAT) {
      ingat[id] = { aktif: f[`aktif_${id}`].checked, jam: f[`jam_${id}`].value };
      if (!/^\d\d:\d\d$/.test(ingat[id].jam)) return galat(`Isi jam ${PENGINGAT[id].nama.toLowerCase()}.`);
    }
    if (!ubahP(p => { p.ingat = ingat; })) return galat('Gagal menyimpan: penyimpanan penuh.');
    segarkanPengingat(true);
    if (!android && window.Notification?.permission === 'default') Notification.requestPermission().catch(() => {});
    tutup();
    toast('Pengingat disimpan');
  };
  document.addEventListener('change', e => {
    if (e.target.name === 'kota' && e.target.value) pasangLokasi(e.target.value, ...KOTA[e.target.value]);
  });
  const berkala = () => { pasangTema(); gambarCuaca(); ambilCuaca(); cekPengingat(); };
  setInterval(berkala, 30000);
  addEventListener('online', () => ambilCuaca());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) berkala(); });
  berkala();
}
