// Naikkan angka versi setiap kali file aplikasi berubah, supaya pengguna mendapat versi baru.
const CACHE = 'warung-v11';
const FILES = ['./', 'index.html', 'style.css', 'ikon.js', 'sinkron.js', 'harian.js', 'chat.js', 'app.js', 'pemandangan.webp', 'font/mali.woff2', 'font/nunito.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('warung-') && k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
