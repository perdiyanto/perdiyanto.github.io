/* Materi belajar, ditulis manual. Angka waktu dan rumus mengikuti wiki komunitas. */
'use strict';
const MATERI = {
  peran: {
    Tank: 'Membuka war, menahan damage, dan menjaga core. Ukur keberhasilanmu dari jumlah inisiasi yang bagus, bukan dari kill.',
    Fighter: 'Bertahan sendiri di EXP Lane, lalu mengganggu garis belakang musuh saat war.',
    Assassin: 'Farm cepat lalu menghabisi satu target penting dalam hitungan detik. Masuk setelah CC musuh terpakai.',
    Mage: 'Membersihkan wave mid, membantu lane samping, dan memberi Magic Damage area.',
    Marksman: 'Sumber damage utama di late game. Prioritasnya farm dan tidak mati.',
    Support: 'Memberi heal, perlindungan, dan vision supaya core bisa bermain bebas.'
  },
  lane: { Exp: 'EXP Lane', Gold: 'Gold Lane', Mid: 'Mid Lane', Jungle: 'Jungle', Roam: 'Roam' },
  fase: [
    { n: '0:00–2:00', j: 'Pembukaan', pos: { Exp: [9, 32], Jungle: [20, 56], Mid: [45, 55], Roam: [38, 46], Gold: [66, 91] },
      t: { Exp: 'Ambil last hit dan capai level 4 lebih dulu. Jangan memaksa kill.', Jungle: 'Bersihkan dua buff dan camp kecil. Targetnya level 4 sebelum Turtle muncul.', Mid: 'Bersihkan wave secepatnya, lalu bergeser ke arah Turtle.', Roam: 'Cek semak, lindungi buff jungler, lalu bantu mid menang tempo.', Gold: 'Fokus last hit. Mati di sini berarti item pertamamu terlambat.' } },
    { n: '2:00–8:00', j: 'Perebutan Turtle', pos: { Exp: [18, 24], Jungle: [31, 33], Mid: [40, 36], Roam: [34, 24], Gold: [70, 90] },
      t: { Exp: 'Dorong wave dulu, lalu datang ke Turtle karena letaknya dekat lane-mu.', Jungle: 'Simpan Retribution untuk Turtle. Jangan memulai kalau rekan belum datang.', Mid: 'Tutup jalan masuk musuh dari sungai.', Roam: 'Berdiri paling depan dan buka vision di semak sekitar Turtle.', Gold: 'Tetap di lane. Tekan turret saat musuh sibuk di Turtle.' } },
    { n: '8:00–12:00', j: 'Lord pertama', pos: { Exp: [16, 12], Jungle: [67, 74], Mid: [61, 67], Roam: [74, 63], Gold: [77, 84] },
      t: { Exp: 'Dorong lane seberang agar musuh terpaksa membagi orang.', Jungle: 'Lord hanya dimulai saat posisi musuh terlihat atau ada yang mati.', Mid: 'Cicil musuh yang mendekat sebelum war pecah.', Roam: 'Cari satu target untuk diculik sebelum Lord dimulai.', Gold: 'Mulai bergabung. Pukul target terdekat yang aman.' } },
    { n: '12:00 ke atas', j: 'Late game', pos: { Exp: [66, 40], Jungle: [54, 54], Mid: [47, 52], Roam: [61, 43], Gold: [49, 60] },
      t: { Exp: 'Ganggu marksman musuh atau jadi pelindung core. Pilih satu, jangan setengah-setengah.', Jungle: 'Tunggu CC musuh keluar, baru masuk ke target terlemah.', Mid: 'Jaga jarak dan simpan skill kontrol untuk assassin.', Roam: 'Jangan pernah meninggalkan core sendirian.', Gold: 'Satu kematianmu bisa berarti kalah. Bergerak hanya bersama tim.' } }
  ],
  bab: [
    { id: 'statistik', j: 'Membaca statistik', h: `
<p>Angka hanya berguna kalau kamu tahu artinya. Ada tiga angka yang dipakai di seluruh situs ini.</p>
<div class="gulir"><table><thead><tr><th>Angka</th><th>Artinya</th><th>Cara membacanya</th></tr></thead><tbody>
<tr><td><b>Win rate</b></td><td>Persentase kemenangan saat hero dipakai</td><td>50% berarti seimbang. Selisih 2 poin sudah besar untuk hero populer.</td></tr>
<tr><td><b>Pick rate</b></td><td>Porsi hero dari semua pick</td><td>Ada 10 pick per match, jadi pick rate 2% berarti muncul di sekitar 20% match.</td></tr>
<tr><td><b>Ban rate</b></td><td>Persentase match saat hero di-ban</td><td>Tinggi berarti ditakuti, belum tentu paling kuat.</td></tr></tbody></table></div>
<h3>Baca win rate bersama pick rate</h3>
<ul><li><b>Win rate tinggi, pick rate tinggi:</b> kuat dan mudah dipakai banyak orang. Ini pilihan aman.</li>
<li><b>Win rate tinggi, pick rate rendah:</b> biasanya dipakai spesialis atau hanya di draft yang cocok. Jangan langsung ditiru.</li>
<li><b>Win rate rendah, pick rate tinggi:</b> populer tetapi sulit, contohnya banyak assassin.</li>
<li><b>Win rate rendah, pick rate rendah:</b> pakai hanya kalau kamu memang menguasainya.</li></ul>
<h3>Hati-hati dengan sampel kecil</h3>
<p>Hero dengan pick rate 0,06% bisa menunjukkan win rate 67% hanya karena sedikit yang memainkannya. Karena itu skor meta di situs ini mengecilkan pengaruh win rate hero yang jarang dipakai.</p>
<div class="rumus">Skor meta = (win rate − 50) × pick ÷ (pick + 0,3) + ban rate × 0,06</div>
<p>Tier S adalah 10% skor teratas, A 25% berikutnya, B 35% berikutnya, dan C sisanya. Ini rumus buatan situs ini, bukan angka resmi Moonton.</p>
<h3>Win rate kamu sendiri</h3>
<p>Menang 7 dari 10 match belum membuktikan apa-apa. Rentang wajarnya masih sekitar 40% sampai 89%. Setelah 100 match, rentangnya menyempit menjadi sekitar ±9 poin. <a href="#/latihan">Jurnal latihan</a> menghitung rentang ini otomatis.</p>` },
    { id: 'peta', j: 'Peta dan role', h: `
<p>Setiap role punya pekerjaan yang berbeda di waktu yang berbeda. Kalah sering terjadi karena lima orang mengerjakan hal yang sama.</p>
<div class="gulir"><table><thead><tr><th>Posisi</th><th>Tugas utama</th><th>Ukuran berhasil</th></tr></thead><tbody>
<tr><td><b>EXP Lane</b></td><td>Menang level, hadir di Turtle, memecah perhatian</td><td>Level 4 lebih dulu, turret bertahan sampai menit 8</td></tr>
<tr><td><b>Jungle</b></td><td>Farm efisien, mengamankan objektif</td><td>Turtle dan Lord yang didapat, bukan jumlah kill</td></tr>
<tr><td><b>Mid Lane</b></td><td>Membersihkan wave lalu membantu lane samping</td><td>Selalu tiba lebih dulu di lokasi war</td></tr>
<tr><td><b>Gold Lane</b></td><td>Farm dan menjadi sumber damage akhir</td><td>Kematian di bawah 3 per match</td></tr>
<tr><td><b>Roam</b></td><td>Vision, inisiasi, melindungi core</td><td>Berapa kali tim melihat musuh lebih dulu</td></tr></tbody></table></div>
<p>Lihat peta interaktif di <a href="#/">beranda</a> untuk posisi tiap role per fase.</p>` },
    { id: 'objektif', j: 'Waktu dan objektif', h: `
<p>Permainan ditentukan oleh jadwal. Hafalkan waktu ini supaya kamu datang sebelum musuh.</p>
<div class="gulir"><table><thead><tr><th>Waktu</th><th>Kejadian</th><th>Yang harus kamu lakukan</th></tr></thead><tbody>
<tr><td class="angka">0:20–0:25</td><td>Buff oranye dan ungu muncul</td><td>Roam berjaga di pintu hutan</td></tr>
<tr><td class="angka">1:40</td><td>20 detik sebelum Turtle</td><td>Mid dan EXP bersihkan wave, lalu bergerak</td></tr>
<tr><td class="angka">2:00</td><td>Turtle pertama</td><td>Jungler sudah level 4 dan Retribution siap</td></tr>
<tr><td class="angka">Setiap 2 menit</td><td>Turtle muncul lagi setelah mati</td><td>Catat waktu matinya. Turtle yang mati setelah 6:00 tidak muncul lagi</td></tr>
<tr><td class="angka">8:00–9:00</td><td>Peralihan ke Lord</td><td>Jangan mati 30 detik sebelumnya</td></tr>
<tr><td class="angka">Setiap 3 menit</td><td>Lord muncul lagi setelah mati</td><td>Lebih cepat setelah menit 18</td></tr></tbody></table></div>
<div class="catat"><p>Waktu ini berasal dari wiki komunitas dan bisa bergeser karena patch. Cocokkan dengan penghitung waktu di dalam game.</p></div>
<h3>Urutan prioritas setelah menang war</h3>
<ol><li>Turret atau base, kalau wave sudah dekat dan musuh yang mati minimal tiga.</li><li>Lord atau Turtle, kalau jungler musuh mati.</li><li>Buff dan camp musuh, kalau objektif tidak ada.</li><li>Pulang untuk belanja, kalau HP tim tipis.</li></ol>
<h3>Aturan wave</h3>
<ul><li>Dorong wave sebelum meninggalkan lane. Musuh terpaksa memilih antara farm dan membantu tim.</li><li>Jangan mengejar kill kalau wave besar sedang masuk ke turret sendiri.</li></ul>` },
    { id: 'counter', j: 'Counter dan draft', h: `
<p>Counter berarti kit satu hero mematahkan cara kerja hero lain. Pahami alasannya supaya kamu bisa menebak counter baru tanpa menghafal.</p>
<div class="gulir"><table><thead><tr><th>Musuh mengandalkan</th><th>Patahkan dengan</th><th>Contoh hero</th></tr></thead><tbody>
<tr><td>Dash dan lompatan</td><td>Pemblokir gerak</td><td>Khufra, Minsitthar, Phoveus</td></tr>
<tr><td>Heal dan lifesteal</td><td>Anti-heal dan burst</td><td>Baxia, Karina, Eudora</td></tr>
<tr><td>HP tebal</td><td>Damage persentase HP atau True Damage</td><td>Karrie, Lunox, Valir</td></tr>
<tr><td>Basic Attack cepat</td><td>Taunt, pantulan, kebal serangan</td><td>Belerick, Gatotkaca, Natalia</td></tr>
<tr><td>Combo CC satu tim</td><td>Pembersih CC dan formasi menyebar</td><td>Diggie, spell Purify</td></tr>
<tr><td>Proyektil</td><td>Perisai pemantul</td><td>Lolita</td></tr></tbody></table></div>
<h3>Cara membaca angka keunggulan</h3>
<p>Di halaman hero, angka <b>+3</b> berarti win rate naik sekitar 3 poin dibanding biasanya saat bertemu hero itu. Selisih di bawah 1 poin hampir tidak terasa. Skill pemain tetap lebih berpengaruh.</p>
<h3>Daftar periksa draft</h3>
<ol><li>Ada Physical dan Magic Damage, supaya musuh tidak cukup membeli satu jenis pertahanan.</li><li>Ada minimal satu orang yang bisa membuka war.</li><li>Ada orang yang tahan berdiri di depan.</li><li>Jelas siapa yang menghabisi Lord.</li><li>Hero yang mudah di-counter dipilih belakangan.</li></ol>
<p>Coba langsung di <a href="#/draft">alat bantu draft</a>.</p>` },
    { id: 'emblem', j: 'Emblem dan spell', h: `
<p>Emblem adalah bonus sejak detik pertama, sedangkan battle spell adalah skill tambahan. Keduanya menutup kelemahan hero.</p>
<div class="gulir"><table><thead><tr><th>Emblem</th><th>Bonus dasar</th><th>Cocok untuk</th></tr></thead><tbody>
<tr><td><b>Tank</b></td><td>+500 HP, +10 Hybrid Defense, +4 HP Regen</td><td>Pembuka war</td></tr>
<tr><td><b>Assassin</b></td><td>+14 Adaptive Penetration, +10 Adaptive Attack, +3% Movement Speed</td><td>Jungler dan burst</td></tr>
<tr><td><b>Mage</b></td><td>+30 Magic Power, +5% Cooldown Reduction, +8 Magic Penetration</td><td>Mid Lane</td></tr>
<tr><td><b>Fighter</b></td><td>+10% Hybrid Lifesteal, +16 Adaptive Attack, +8 Hybrid Defense</td><td>EXP Lane</td></tr>
<tr><td><b>Support</b></td><td>+12% Healing Effect, +10% Cooldown Reduction, +6% Movement Speed</td><td>Roam penyembuh</td></tr>
<tr><td><b>Marksman</b></td><td>+15% Attack Speed, +16 Adaptive Attack, +10% Adaptive Penetration</td><td>Gold Lane</td></tr></tbody></table></div>
<h3>Memilih battle spell</h3>
<ul><li><b>Retribution:</b> wajib untuk jungler.</li><li><b>Flicker:</b> memindahkan posisi seketika. Terbaik untuk tank pembuka war.</li><li><b>Purify:</b> menghapus CC. Pilih saat musuh punya Saber, Franco, atau Kaja.</li><li><b>Vengeance:</b> mengurangi dan membalas damage. Cocok untuk EXP Lane.</li><li><b>Execute dan Flameshot:</b> menambah damage penghabis.</li><li><b>Inspire:</b> mempercepat Basic Attack marksman.</li><li><b>Aegis:</b> perisai untuk menahan burst.</li><li><b>Arrival:</b> pindah antar lane, cocok untuk split push.</li></ul>` },
    { id: 'war', j: 'Teamfight', h: `
<p>War dimenangkan sebelum pecah, lewat posisi dan jumlah orang.</p>
<h3>Sebelum war</h3>
<ul><li>Hitung orang. Kalau musuh yang terlihat hanya tiga, dua lainnya mungkin mengepung.</li><li>Pastikan ultimate penting sudah siap. Pakai ping bawaan untuk memberi tahu tim.</li><li>Bersihkan wave terdekat supaya menang war bisa langsung jadi turret.</li></ul>
<h3>Saat war</h3>
<div class="gulir"><table><thead><tr><th>Role</th><th>Detik 0–2</th><th>Detik 2–5</th><th>Setelahnya</th></tr></thead><tbody>
<tr><td><b>Tank</b></td><td>Buka dengan CC terbesar</td><td>Berdiri di antara musuh dan core</td><td>Halangi yang kabur</td></tr>
<tr><td><b>Mage</b></td><td>Sambung CC tank</td><td>Damage area ke kerumunan</td><td>Mundur sambil mencicil</td></tr>
<tr><td><b>Marksman</b></td><td>Tunggu</td><td>Pukul musuh terdekat yang aman</td><td>Kejar jika CC musuh habis</td></tr>
<tr><td><b>Assassin</b></td><td>Tunggu dari samping</td><td>Masuk ke core musuh</td><td>Keluar atau pindah target</td></tr></tbody></table></div>
<h3>Kesalahan paling umum</h3>
<ul><li>Marksman mengejar target penting di belakang dan mati karena melewati tank.</li><li>Semua orang mengeluarkan ultimate ke satu target.</li><li>Menang war tetapi pulang tanpa mengambil objektif.</li></ul>` },
    { id: 'istilah', j: 'Istilah', h: `
<div class="gulir"><table><thead><tr><th>Istilah</th><th>Arti</th></tr></thead><tbody>
${[['Anti-heal', 'Efek yang mengurangi heal dan shield musuh, misalnya dari Sea Halberd, Dominance Ice, atau Glowing Wand.'], ['Backline', 'Garis belakang tim, biasanya marksman dan mage.'], ['Burst', 'Damage besar dalam waktu sangat singkat.'], ['CC', 'Crowd control. Efek yang membatasi gerak, seperti stun, slow, dan knock-up.'], ['CDR', 'Cooldown Reduction. Umumnya dibatasi sampai 40%.'], ['Core', 'Hero yang diprioritaskan mendapat gold, biasanya jungler dan marksman.'], ['EHP', 'Effective HP. HP setelah memperhitungkan pertahanan.'], ['Gank', 'Menyerang lane musuh dengan jumlah lebih banyak secara mendadak.'], ['Kiting', 'Menyerang sambil bergerak mundur agar tidak tersentuh.'], ['Last hit', 'Pukulan terakhir pada minion.'], ['Meta', 'Hero dan strategi yang paling efektif di patch saat ini.'], ['Penetrasi', 'Mengabaikan sebagian pertahanan target.'], ['Poke', 'Mencicil HP musuh dari jarak jauh.'], ['Power spike', 'Saat hero mendadak jauh lebih kuat, misalnya level 4 atau setelah item kedua.'], ['Rotasi', 'Berpindah lane untuk menciptakan keunggulan jumlah.'], ['Snowball', 'Keunggulan kecil yang terus membesar.'], ['Split push', 'Mendorong lane sendirian saat tim berada di tempat lain.'], ['True Damage', 'Damage yang tidak bisa dikurangi pertahanan.'], ['Zoning', 'Mencegah musuh memasuki suatu area.']].map(x => `<tr><td><b>${x[0]}</b></td><td>${x[1]}</td></tr>`).join('')}</tbody></table></div>` }
  ],
  jenis: [
    ['Menembus tank', 'Musuh membeli Physical Defense', ['malefic-roar', 'malefic-gun', 'demon-hunter-sword'], 'Penetrasi persen makin berharga ketika pertahanan target tebal.'],
    ['Menembus Magic Defense', 'Musuh membeli Radiant Armor atau sejenisnya', ['divine-glaive', 'genius-wand', 'glowing-wand'], 'Genius Wand di awal, Divine Glaive setelah musuh punya Magic Defense.'],
    ['Mengurangi heal', 'Ada Estes, Uranus, Alice, atau Yu Zhong', ['sea-halberd', 'dominance-ice', 'glowing-wand', 'necklace-of-durance'], 'Cukup satu atau dua orang yang membelinya.'],
    ['Menahan Magic Damage', 'Mage musuh yang paling sakit', ['radiant-armor', 'valkyrie-s-shield', 'tough-boots'], 'Radiant Armor untuk damage beruntun, Valkyrie\'s Shield untuk burst.'],
    ['Menahan Basic Attack', 'Marksman musuh sudah jadi', ['blade-armor', 'chastise-pauldron', 'wind-of-nature'], 'Blade Armor memantulkan damage, Wind of Nature kebal Physical Damage 2 detik.'],
    ['Bertahan dari culikan', 'Ada Saber, Gusion, atau Ling', ['winter-crown', 'immortality', 'rose-gold-meteor', 'queen-s-wings'], 'Winter Crown dipakai tepat setelah musuh melompat masuk.']
  ],
  latihan: [
    ['Minggu 1: dasar tangan', [
      ['Last hit 40 minion dalam 5 menit', 'Mode Custom tanpa musuh. Targetnya minimal 80% wave tidak terlewat.'],
      ['Satu hero, 20 kali combo bersih', 'Buka halaman hero, baca bagian combo, lalu ulangi di Practice sampai 20 kali tanpa salah urutan.'],
      ['Atur target dan sensitivitas', 'Nyalakan pilihan target manual, lalu coba memukul target tertentu di tengah minion.'],
      ['Mainkan 5 match dengan maksimal 3 kematian', 'Menang atau kalah tidak dihitung. Catat hanya jumlah kematian di jurnal.']]],
    ['Minggu 2: membaca peta', [
      ['Lirik minimap setiap 5 detik', 'Setiap selesai satu last hit, lihat minimap. Lakukan selama 3 match penuh.'],
      ['Sebut jungler musuh', 'Sebelum maju melewati sungai, sebutkan dalam hati di mana jungler musuh terakhir terlihat.'],
      ['Datang 20 detik sebelum Turtle', 'Hitung berapa kali kamu sudah di posisi pada 1:40. Target 4 dari 5 match.']]],
    ['Minggu 3: build dan counter', [
      ['Ubah minimal satu item sesuai musuh', 'Lihat papan skor di menit 6, tentukan ancaman terbesar, lalu beli item penangkalnya.'],
      ['Hafalkan 3 counter hero andalanmu', 'Buka halaman hero dan pahami alasan kalahnya, bukan hanya namanya.'],
      ['Rencanakan 5 draft', 'Pakai alat draft dengan komposisi dari match terakhirmu, lalu bandingkan pilihanmu.']]],
    ['Minggu 4: evaluasi', [
      ['Tonton ulang 2 kekalahan', 'Tandai tiga kematian pertama. Tulis penyebabnya di jurnal: posisi, vision, atau serakah.'],
      ['Kurangi hero jadi 3', 'Pilih tiga hero dengan hasil terbaik di jurnal dan mainkan hanya itu selama 20 match.'],
      ['Bandingkan dengan rata-rata', 'Bandingkan win rate jurnalmu dengan win rate hero di rank yang sama.']]]
  ]
};
