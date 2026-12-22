'use strict';
/* Chat pemilik dan kasir. Pesan ikut jalur sinkron biasa sebagai catatan "chat", tetapi dikirim terpisah
   setelah data penjualan (lihat sinkron.js). Pengirimnya dijaga aturan Firestore lewat kolom "oleh". */
const MAKS_TAMPIL = 200;
const akunSaya = () => (bacaS()?.segar ? bacaS().uid : '');
let kenalChat = null; // id pesan yang sudah pernah terlihat sejak halaman dibuka

function bunyiChat() {
  try {
    const a = bunyiChat.a ||= new AudioContext();
    [660, 880].forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.14;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 0.25);
    });
  } catch { /* tanpa bunyi */ }
}
// Dipanggil setiap data berubah: angka belum dibaca, pemberitahuan, dan isi chat yang sedang terbuka.
function gambarChat() {
  const saya = akunSaya(), terbuka = !!$('#isiChat') && dlg.open && !document.hidden;
  const masuk = saya ? data.chat.filter(c => c.uid !== saya) : [];
  const dibaca = new Set(bacaP().chatDibaca);
  if (terbuka && masuk.some(c => !dibaca.has(c.id))) ubahP(p => { p.chatDibaca = masuk.map(c => c.id); });
  const belum = terbuka ? [] : masuk.filter(c => !dibaca.has(c.id));
  $('#lencanaChat').hidden = !belum.length;
  $('#lencanaChat').textContent = belum.length > 99 ? '99+' : belum.length;
  const baru = kenalChat ? masuk.filter(c => !kenalChat.has(c.id)) : [];
  kenalChat = new Set(masuk.map(c => c.id));
  if (baru.length) {
    bunyiChat();
    const c = baru.sort((a, b) => a.waktu - b.waktu).at(-1);
    if (!terbuka) toast(`${c.nama}: ${c.teks.length > 80 ? c.teks.slice(0, 80) + '...' : c.teks}`);
  }
  if ($('#isiChat')) isiChat();
}
function isiChat() {
  $('#galatChat').textContent = galatChat ? 'Pesan belum bisa dikirim. Pemilik perlu memasang aturan Firestore terbaru di Firebase.' : '';
  const el = $('#isiChat'), s = bacaS(), saya = akunSaya();
  const daftar = [...data.chat].sort((a, b) => a.waktu - b.waktu || (a.id < b.id ? -1 : 1)).slice(-MAKS_TAMPIL);
  $('#hapusChat').hidden = adalahKasir() || !data.chat.length;
  let hari = '';
  const html = daftar.map(c => {
    const h = tgl(c.waktu), sendiri = c.uid === saya, pisahHari = h === hari ? '' : `<div class="hari-chat">${h}</div>`;
    hari = h;
    return `${pisahHari}<div class="pesan ${sendiri ? 'sendiri' : ''}">${sendiri ? '' : `<b>${esc(c.nama)}${c.uid === s.warung ? ' (pemilik)' : ''}</b>`}
      <p>${esc(c.teks)}</p><span>${jam(c.waktu)}${sendiri && s.kotor[`chat_${c.id}`] ? ' · Menunggu dikirim' : ''}</span></div>`;
  }).join('') || `<div class="tengah redup">${kucing()}<p>Belum ada pesan. Sapa dulu, yuk.</p></div>`;
  if (el.dataset.isi === html) return;
  const diBawah = !el.dataset.isi || el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = el.dataset.isi = html;
  if (diBawah) el.scrollTop = el.scrollHeight;
}
function dlgChat() {
  if (!akunSaya()) {
    return buka(`${kucing()}<h2 id="dlgJudul">Chat warung</h2><p>Masuk akun dulu supaya pemilik dan kasir bisa saling berkirim pesan.</p>
      <div class="tombol"><button data-act="tutup">Tutup</button><button class="utama" data-act="masuk-akun">Masuk akun</button></div>`);
  }
  buka(`<div class="baris"><h2 id="dlgJudul">Chat</h2><div class="aksi"><button id="hapusChat" class="bahaya" data-act="chat-hapus">Bersihkan</button><button data-act="tutup">Tutup</button></div></div>
    <div id="isiChat" class="isi-chat" role="log" aria-live="polite" tabindex="0"></div><p id="galatChat" class="galat"></p>
    <form data-form="chat" novalidate class="kirim-chat"><input name="teks" maxlength="500" placeholder="Tulis pesan" aria-label="Pesan" autocomplete="off"><button class="utama">Kirim</button></form>`);
  gambarChat();
  sinkron();
}
function mulaiChat() {
  Object.assign(aksi, {
    chat: dlgChat,
    'chat-hapus': () => {
      if (!confirm('Hapus semua pesan di semua perangkat?')) return;
      if (ubah(d => { d.chat = []; })) toast('Chat dibersihkan');
    },
  });
  kirim.chat = f => {
    const teks = f.teks.value.trim(), s = bacaS();
    if (!teks || !akunSaya()) return;
    if (!ubah(d => { d.chat.push({ id: uid(), waktu: Date.now(), uid: s.uid, nama: adalahKasir() ? s.nama : 'Pemilik', teks }); })) return;
    f.teks.value = '';
    f.teks.focus();
    $('#isiChat').scrollTop = $('#isiChat').scrollHeight;
  };
  // Selama chat terbuka, periksa pesan lebih sering daripada sinkron biasa.
  setInterval(() => { if ($('#isiChat') && dlg.open && !document.hidden) sinkron(); }, 4000);
  document.addEventListener('visibilitychange', gambarChat);
  dlg.addEventListener('close', () => { if ($('#isiChat')) { dlg.innerHTML = ''; gambarChat(); } });
}
