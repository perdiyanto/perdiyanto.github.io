// Level 6-50. t nama, h tema, s cerita, e penutup, c warna (dinding samping lantai lis pola), o pintu, d hiasan, dark = nomor langkah yang menyalakan lampu.
// n = langkah berurutan: posisi perabot syarat hadiah [posisi petunjuk, benda petunjuk]
// posisi: A/B/C = sisi ruangan, 1-3 dinding, 4-6 lantai. syarat: '.' ambil, '?' tersembunyi, nama barang, atau jenis puzzle. '>4' = setelah langkah 4.
const SPECS = [
{ t: 'Penjara|The Prison', h: 'Sel tahanan|Prison cell', c: '8b8d84 5d605a 55544e 6c6e66 brick', o: 'bars', nb: 1, d: 'A2 win,A5 bench,B4 sink,B6 barrel,C1 cam,C3 clockw,C6 table',
  s: 'Jendela yang menyala itu ternyata selmu. Di dinding ada goresan hari, dan di ranjang tertinggal topi yang masih hangat.|The lit window turns out to be your cell. Days are scratched into the wall, and a hat on the bed is still warm.', e: 'Di luar penjara, sebuah ambulans kosong menunggu dengan mesin menyala.|Outside the prison an empty ambulance waits with its engine running.',
  n: `A4 bunk ? screw
A1 vent screw bone
B5 locker bone fuse
B1 ebox fuse -
B3 wsafe tally>4 saw A3 hand
A6 cage saw ka
C4 desk levers>4 kb
C5 door mkey` },
{ t: 'Rumah Sakit|The Hospital', h: 'Rumah sakit misterius|Mysterious hospital', c: 'b7cdc6 86a39c 8b9a96 5f8078 tile', o: 'steel 9db4ae', nb: 1, d: 'A2 clockw,A6 plant,B1 poster,B6 gurney,C1 mirror,C6 bench',
  s: 'Ambulans itu berhenti di rumah sakit tanpa pasien. Pengeras suara terus memanggil namamu.|The ambulance stops at a hospital with no patients. The speaker keeps calling your name.', e: 'Di buku tamu, tanda tangan terakhir hanya bergambar topi, dengan alamat sebuah perpustakaan.|The last signature in the guest book is just a drawing of a hat, with the address of a library.',
  n: `A4 gurney . battery
A1 monitor battery -
A5 cabinet memory herb
B4 fridge count vial A3 paint
B5 desk potion skey
B3 jars sound>2 chip
C4 locker skey blank
C5 door card` },
{ t: 'Perpustakaan|The Library', h: 'Perpustakaan tua|Old library', c: '8a5a44 4f3228 5a3c2a 3a231a stripe', o: 'wood 6d3a2a', d: 'A1 paint,A6 shelf,B1 clockw,B4 shelf,C1 star,C4 shelf',
  s: 'Semua buku di sini berisi cerita yang sama: seseorang terkunci di sebuah ruangan. Halaman terakhirnya selalu disobek.|Every book here tells the same story: someone locked in a room. The last page is always torn out.', e: 'Halaman yang sobek itu ternyata peta laut, dengan satu kapal yang dilingkari merah.|The torn page is a sea chart, with one ship circled in red.',
  n: `A4 table . ringm
A5 desk order lens
B5 bust glass feather
C3 notes feather -
A3 wsafe word>4 knife B3 board
C6 case knife skey
B6 cabinet skey dkey1
C5 door dkey1` },
{ t: 'Kapal Terbengkalai|The Derelict Ship', h: 'Kapal misterius|Mysterious ship', c: '6f8a90 4a5f66 6a4c34 3f3024 plank', o: 'round', d: 'A1 port,A3 port,B1 map,B6 barrel,C1 bellw,C6 cannon',
  s: 'Kapal itu hanyut tanpa awak, tetapi kemudinya terus berputar sendiri. Seekor kucing hitam duduk di anjungan.|The ship drifts with no crew, yet its wheel keeps turning by itself. A black cat sits on the bridge.', e: 'Radio kapal memutar satu pesan berulang: koordinat sebuah bunker.|The ship\'s radio loops one message: the coordinates of a bunker.',
  n: `A4 crate . rope
A6 chest color hook B3 flag
A5 well grap wrench
B4 boiler wrench valve
B5 press valve -
C4 console pipes>5 rkey
C3 wsafe rkey handle
C5 door handle` },
{ t: 'Bunker Rahasia|The Secret Bunker', h: 'Fasilitas bawah tanah|Underground facility', c: '7d8a78 4f5a4c 4c504a 3a4038 metal', o: 'steel 5f6f58', nb: 1, dark: 3, d: 'A2 cam,A6 barrel,B2 clockw,B4 bunk,C1 radio,C6 locker',
  s: 'Bunker ini dibangun untuk menunggu akhir dunia. Kursi di depan monitornya masih berputar pelan.|This bunker was built to wait for the end of the world. The chair at the monitors is still slowly spinning.', e: 'Di layar terakhir tampil denah lima puluh ruangan. Kamu baru melewati sepuluh.|The last screen shows a plan of fifty rooms. You have passed only ten.',
  n: `A4 crate ? flash+battery
B1 vent flashon fuse
A1 ebox fuse -
B5 console pattern mask
A5 gen mask gear
B6 press gear blank
C4 safe cipher chip B3 board
C5 door card` },
{ t: 'Stasiun Kereta|The Train Station', h: 'Peron tengah malam|Midnight platform', c: 'c0a070 7d6244 6b655c 4f3f30 brick', o: 'wood 3f5f5c', nb: 1, d: 'A2 clockw,A5 bench,B3 map,B4 case,C1 poster',
  s: 'Bunker itu berujung di peron kereta. Papan jadwal hanya memuat satu keberangkatan: milikmu.|The bunker leads out to a railway platform. The board lists a single departure: yours.', e: 'Kereta datang tanpa masinis. Pintunya terbuka tepat di depanmu.|The train arrives with no driver. Its doors open right in front of you.',
  n: `A4 crate ? coin
A6 locker clocks scis B1 clockw
B5 sack scis bkey
B6 atm bkey oil
A1 wsafe slide crank
C6 cart oil -
C3 bellw crank>6 ticket
C4 vend coin -
C5 door ticket>8` },
{ t: 'Gerbong Malam|The Night Carriage', h: 'Kereta malam|Sleeper train', c: '6d3f3c 4a2a2a 4f3a30 c79a3c damask', o: 'wood 5d3a22', d: 'A1 win,A3 win,A5 bench,B1 win,B6 case,C1 win,C4 bench',
  s: 'Kereta melaju, tetapi pemandangan di jendela tidak pernah berubah. Di gerbong ini ada satu kursi yang dipesan atas namamu.|The train is moving, but the view never changes. One seat in this carriage is reserved in your name.', e: 'Kereta berhenti di depan hotel yang semua lampunya padam, kecuali satu.|The train stops at a hotel where every light is off but one.',
  n: `A4 case jigsaw match
A6 table . candle
B4 locker lit disc
B5 juke disc -
B3 wsafe time>4 gemr C3 notes
C6 chest gemr cheese
A2 vent cheese dkey1
C5 door dkey1` },
{ t: 'Hotel Senja|The Dusk Hotel', h: 'Lobi hotel|Hotel lobby', c: 'b8745c 7a4538 5a3a2c dcb13f damask', o: 'wood 8a4a30', d: 'A1 paint,A6 plant,B1 mirror,B6 bench,C3 paint,C4 bust',
  s: 'Resepsionisnya hanya sebuah boneka kayu yang memegang daftar tamu. Kamar 50 atas nama Tuan Topi.|The receptionist is only a wooden doll holding the guest list. Room 50 is booked to a Mr. Hat.', e: 'Kunci itu bukan untuk kamar, melainkan untuk dapur di belakang.|The key is not for a room at all, but for the kitchen at the back.',
  n: `A5 atm find bell
B3 bellw bell -
A4 dresser shapes>2 doll A3 glassw
B5 dollh doll skey
B4 case skey magnet
C6 table . rope
C1 vent magr rkey
C5 door rkey` },
{ t: 'Dapur Restoran|The Restaurant Kitchen', h: 'Dapur|Kitchen', c: 'd8c8a0 a3906a 7a7468 8a4a30 tile', o: 'steel b9bdb4', nb: 1, d: 'A2 clockw,B1 jars,B3 rack,B6 table,C1 poster,C6 barrel',
  s: 'Semua panci masih mendidih, tapi tidak ada juru masak. Pesanan di meja: "satu jalan keluar, setengah matang".|Every pot is boiling but there is no cook. The order on the table reads: "one way out, medium rare".', e: 'Di balik kulkas ada lorong yang berujung di toko penuh jam.|Behind the fridge is a passage that ends in a shop full of clocks.',
  n: `A4 cabinet ? bucket
A6 sink bucket bwater
B5 stove bwater knife
B4 sack knife cheese
A5 fridge cheese hammer
C4 vend hammer cable
A1 radio cable -
C3 wsafe dice>7 skey A3 notes
C5 door skey` },
{ t: 'Toko Jam|The Clock Shop', h: 'Toko jam|Clock shop', c: '7f8f7a 5a4a34 6a4a30 4a3020 stripe', o: 'wood 6d4a2a', d: 'A2 clockw,A6 gclock,B1 clockw,B4 gclock,C1 clockw,C6 gclock',
  s: 'Ratusan jam berdetak, semuanya menunjukkan waktu yang berbeda. Hanya satu yang benar.|Hundreds of clocks are ticking, each telling a different time. Only one is right.', e: 'Saat jam yang benar berbunyi, dinding belakang terbuka ke sebuah museum.|When the right clock strikes, the back wall opens into a museum.',
  n: `A4 desk pattern crank
B5 juke crank gear
A5 press gear lens
A1 wsafe time>3 ringm A3 paint
C3 star glass -
B6 dresser rings>5 skey
C4 cabinet skey disc
B3 radio disc dkey1
C5 door dkey1` },
{ t: 'Museum|The Museum', h: 'Museum malam|Museum at night', c: '5f7488 3f4f60 7a746a d8d2c4 stripe', o: 'steel 8a9298', nb: 1, dark: 2, d: 'A2 cam,A6 armor,B1 paint,B6 bust,C1 maskw,C6 pillar',
  s: 'Semua patung di museum ini menghadap ke arahmu, dan tidak satu pun yang tadi berdiri di situ.|Every statue in this museum faces you, and none of them stood there a moment ago.', e: 'Di bawah lukisan terakhir ada undangan: pertunjukan malam ini, satu penonton.|Beneath the last painting is an invitation: tonight\'s show, audience of one.',
  n: `A4 crate . fuse
B3 ebox fuse -
A5 sarc roman crown A3 hand
B5 throne crown gemb
C4 globe gemb blade+stick
B4 crate axe hammer
A1 wsafe hammer bkey
C3 shield bkey card
C5 door card` },
{ t: 'Teater|The Theatre', h: 'Panggung teater|Theatre stage', c: '7a2f34 4a1f26 6a4630 dcb13f stripe', o: 'curtain', d: 'A2 maskw,A6 bench,B1 flag,B6 harp,C1 maskw,C4 bench',
  s: 'Tirai terbuka dan lampu sorot menyala. Naskahnya hanya satu baris: "Pemeran utama mencari jalan keluar".|The curtain rises and the spotlight comes on. The script has one line: "The lead looks for a way out".', e: 'Tepuk tangan bergema dari kursi kosong. Seseorang mengirim bunga lewat kantor pos.|Applause echoes from empty seats. Someone has sent flowers through the post office.',
  n: `A4 chest memory mask
A1 vent mask bulb
B4 console bulb -
B5 harp sound>3 rose
A5 bust rose flash
C6 case mirror battery C3 mirror
B3 paint flashon scis
A3 rack scis dkey1
C5 door dkey1` },
{ t: 'Kantor Pos|The Post Office', h: 'Kantor pos tua|Old post office', c: 'a8a878 6d6a48 5f564a 4a5a50 stripe', o: 'wood 3f5f8a', d: 'A2 clockw,A6 sack,B1 map,B6 sack,C1 poster,C4 bench',
  s: 'Ribuan surat tidak pernah terkirim, semuanya ditujukan kepadamu. Yang tertua bertanggal lima puluh tahun lalu.|Thousands of letters never sent, all addressed to you. The oldest is dated fifty years ago.', e: 'Di dalam surat terakhir ada kunci kotak penyimpanan di bank kota.|Inside the last letter is a key to a deposit box at the city bank.',
  n: `A4 mail find feather
B3 notes feather -
A5 desk word>2 ka A3 board
B4 cart ? crow
C6 crate crow coin
B5 vend coin scis
A1 rack scis kb
C3 wsafe mkey ticket
C5 door ticket` },
{ t: 'Bank|The Bank', h: 'Ruang brankas|Bank vault', c: '9a8f70 5f5844 55585a 3a3a36 metal', o: 'round 8a9298', nb: 1, d: 'A2 cam,A6 plant,B1 clockw,B4 bench,C1 cam,C6 locker',
  s: 'Alarmnya sudah berbunyi sebelum kamu masuk. Kotak nomor 50 terbuka dan kosong.|The alarm was already ringing before you came in. Box number 50 is open and empty.', e: 'Di dasar kotak ada gambar sebuah menara jam, digambar dengan tanganmu sendiri.|At the bottom of the box is a drawing of a clock tower, in your own handwriting.',
  n: `A4 atm weigh rtube
A5 cabinet shapes btube A3 paint
B6 locker acid wrench
A1 vent wrench chip
B3 wsafe lights blank
B5 console card -
C4 safe cipher>6 crank C3 notes
C5 door crank` },
{ t: 'Menara Jam|The Clock Tower', h: 'Mesin jam raksasa|Giant clockwork', c: '6a7a8a 48545f 6a4a34 4a3324 brick', o: 'wood 7a5a3c', d: 'A2 win,A4 pillar,B1 bellw,B6 crate,C1 win,C4 gclock',
  s: 'Kamu berdiri di dalam mesin jam raksasa. Dari sini terlihat kota yang tidur, dan pria bertopi tinggi di atap seberang.|You are standing inside a giant clock. Below lies the sleeping city, and on the far roof a man in a top hat.', e: 'Dia melambaikan tangan lalu melompat. Topinya jatuh perlahan menuju hutan di luar kota.|He waves, then jumps. His hat drifts slowly down toward the forest beyond the city.',
  n: `A5 press ? oil
A6 chest oil gear
B5 press gear -
A1 clockw clocks>3 magnet A3 poster
B4 table . rope
C6 well magr handle
B3 ebox handle -
C3 gauge rings>7 bell
C5 door bell` },
{ t: 'Kabin Hutan|The Forest Cabin', h: 'Kabin di tengah hutan|Cabin in the woods', c: '8a6844 5f4530 5a3f2a 3a2a1c plank', o: 'wood 5f4028', d: 'A2 win,A6 bench,B1 win,B4 stump,C1 rack',
  s: 'Topi itu mendarat di depan sebuah kabin. Pintunya tertutup sendiri begitu kamu masuk.|The hat landed in front of a cabin. The door shuts by itself once you step inside.', e: 'Jejak kaki kucing di tanah basah menuju sebuah rumah kaca yang bercahaya.|Cat tracks in the wet soil lead to a glowing greenhouse.',
  n: `A4 stump . blade
A5 hearth ? stick
B5 crate axe match+candle
B6 barrel lit bone
A3 head bone rkey
C6 chest rkey gemr
B3 wsafe color skey C3 flag
A1 shield gemr ka
C4 desk skey kb
C5 door mkey` },
{ t: 'Rumah Kaca|The Greenhouse', h: 'Rumah kaca|Greenhouse', c: 'a9c89a 6f9070 6a5a40 4f6b45 leaf', o: 'steel a9c4b0', d: 'A2 win,A6 plant,B1 win,B4 plant,C1 win,C6 plant',
  s: 'Tanaman di sini tumbuh saat kamu tidak melihat. Sulurnya sudah menutup jalan masuk.|The plants here grow when you are not looking. Vines have already covered the way in.', e: 'Di bawah akar terbesar ada lubang, dan di dalamnya rel tambang.|Beneath the largest root is a hole, and inside it, mine rails.',
  n: `A4 pot ? herb
A5 sink jugs vial
B5 cabinet potion shovel
B6 cart shovel bucket
C4 tub bucket bwater
C3 sconce bwater gemg
A3 glassw gemg knife
B3 rack knife dkey1
C5 door dkey1` },
{ t: 'Tambang|The Mine', h: 'Tambang tua|Old mine', c: '7a624c 4f3f32 54483c - rock', o: 'wood 6a4a2c', nb: 1, dark: 3, d: 'A2 pipew,A6 barrel,B1 sconce,B4 cart,C1 rack,C6 sack',
  s: 'Lampu tambang padam dan lift berhenti di tengah jalan. Dari bawah terdengar ketukan: tiga pendek, tiga panjang.|The mine lamps are out and the lift has stopped halfway. Knocking rises from below: three short, three long.', e: 'Ketukan itu berhenti di depan dinding yang berkilau.|The knocking stops in front of a wall that glitters.',
  n: `A4 cart ? flash+battery
B3 vent flashon fuse
A1 ebox fuse -
B5 gen pipes>3 crow
A5 crate crow gear
C4 press gear hammer
B6 crystal hammer gemb
C3 hand gemb handle
C5 door handle` },
{ nl: 1, t: 'Gua Kristal|The Crystal Cave', h: 'Gua kristal|Crystal cave', c: '5a6a94 38466a 4a5068 - rock', o: 'stone', nb: 1, d: 'A2 web,A6 crystal,B1 hand,B4 crystal,C1 web,C6 crystal',
  s: 'Kristal-kristal ini menyanyikan nada yang sama dengan kotak musik di rumah tua dulu.|The crystals hum the same tune as the music box in the old house.', e: 'Di ujung gua, dinding batu berubah menjadi bata berhieroglif.|At the end of the cave, rock gives way to bricks carved with hieroglyphs.',
  n: `A4 crystal sound gemr
A5 altar gemr rope
B5 pillar sym magnet A3 star
C4 well magr gemg
B3 hand gemg lens
B6 scope lens gemb
A1 glassw gemb rose
C3 maskw rose crown
C5 door crown` },
{ nl: 1, t: 'Makam Piramida|The Pyramid Tomb', h: 'Makam kuno|Ancient tomb', c: 'd0ac68 9a7a44 a88a58 7a5a30 brick', o: 'stone', nb: 1, d: 'A2 hand,A6 pillar,B1 sconce,B4 pot,C1 hand,C6 sarc',
  s: 'Hieroglif di dinding menggambarkan seorang raja bertopi tinggi yang menguji setiap tamu.|The hieroglyphs show a king in a tall hat who tests every guest.', e: 'Peti raja itu kosong, tapi alasnya anak tangga menuju rimba.|The king\'s coffin is empty, but its floor is a stair into the jungle.',
  n: `A4 pot . cloth
A5 chest maze stick+match
B5 sarc fire gemb
B6 altar gemb feather
B3 hand feather -
A1 wsafe shapes>5 gemr A3 hand
C4 throne gemr crown
C3 maskw weigh -
C5 door crown>8` },
{ nl: 1, t: 'Kuil Rimba|The Jungle Temple', h: 'Kuil di rimba|Jungle temple', c: '7f9466 4f6040 5f5a44 4a5538 rock', o: 'stone', nb: 1, d: 'A2 maskw,A6 plant,B4 pillar,C1 maskw,C6 plant',
  s: 'Akar pohon memeluk kuil ini seperti tangan. Setiap langkahmu dijawab langkah lain dari balik dinding.|Roots hold this temple like fingers. Each of your steps is answered by another behind the wall.', e: 'Dari puncak kuil terlihat laut, dan cahaya mercusuar yang berkedip memanggil.|From the temple top you see the sea, and a lighthouse blinking as if to call you.',
  n: `A4 bust ? knife
B3 rack knife herb
A5 well jugs vial
B5 altar potion doll
C4 throne doll gemg
A1 hand count shell B6 pot
C3 shield gemg stick+blade
A3 vent axe bell
B1 hand shell -
C5 door bell>9` },
{ t: 'Mercusuar|The Lighthouse', h: 'Mercusuar|Lighthouse', c: 'd8d4c4 8a9aa4 6a5a4a a63a2b brick', o: 'wood 3c6ea8', d: 'A2 port,A6 barrel,B1 win,B6 bench,C1 port,C4 case',
  s: 'Lampu mercusuar mati tepat saat kamu masuk. Buku catatan penjaga berhenti di tanggal hari ini.|The lamp dies the moment you enter. The keeper\'s log stops at today\'s date.', e: 'Cahayanya menyala kembali dan menyorot sebuah kapal selam di teluk.|The light returns and falls on a submarine in the bay.',
  n: `A4 stove ? match
A5 chest order oil
B5 press oil cloth+stick
B4 ice fire crank
B3 wsafe tally lens A3 map
C6 scope crank -
A1 gauge slide handle
C3 ebox handle>6 -
C5 door lens>8` },
{ t: 'Kapal Selam|The Submarine', h: 'Kapal selam|Submarine', c: '7a8a80 4a5852 46504c 33403c metal', o: 'round', nb: 1, dark: 3, d: 'A2 port,A6 locker,B1 port,B4 bunk,C1 port,C6 boiler',
  s: 'Kapal selam ini menyelam sendiri. Di luar jendela bundar, sesuatu yang besar ikut berenang.|The submarine dives by itself. Outside the porthole, something large keeps pace.', e: 'Kapal muncul ke permukaan dengan menembus es kutub.|The submarine surfaces by breaking through polar ice.',
  n: `A4 crate . wrench
B3 vent wrench fuse
A1 ebox fuse -
B5 boiler pipes>3 valve
C3 pipew valve -
A5 console levers>5 battery
C4 console battery -
A3 monitor sound>7 card
C5 door card` },
{ t: 'Stasiun Kutub|The Polar Station', h: 'Stasiun kutub|Polar station', c: 'b4ccd6 7f9cac 8fa4ac 5f7f90 metal', o: 'steel d0dce0', nb: 1, d: 'A2 win,A6 ice,B1 win,B6 ice,C1 map,C4 bunk',
  s: 'Badai salju mengubur stasiun ini. Ada dua cangkir kopi di meja, dan keduanya masih mengepul.|A blizzard has buried the station. Two cups of coffee stand on the table, both still steaming.', e: 'Radio menangkap sinyal dari observatorium di puncak gunung.|The radio picks up a signal from an observatory on the mountain.',
  n: `A4 case ? cloth
A5 stove hanoi match
B4 crate . stick
B5 ice fire battery
A1 radio battery -
A3 wsafe time>5 saw C3 notes
B3 vent saw blank
C6 fridge odd chip
C5 door card` },
{ t: 'Observatorium|The Observatory', h: 'Observatorium|Observatory', c: '3f4a70 2a3352 4a4660 c79a3c stars', o: 'steel 6a7898', d: 'A2 star,A6 globe,B1 star,B6 shelf,C1 star,C4 scope',
  s: 'Teleskopnya tidak mengarah ke bintang, tetapi ke jendela kamarmu yang pertama.|The telescope is not aimed at the stars, but at the window of your very first bedroom.', e: 'Di antara bintang ada rasi baru berbentuk tenda sirkus.|Among the stars is a new constellation shaped like a circus tent.',
  n: `A4 desk sudoku lens
B5 scope lens gemb
A5 globe gemb gear
B4 press gear ringm
A1 clockw clocks>4 disc B3 star
C6 juke disc coin
A3 gauge coin lens
C3 notes glass dkey1
C5 door dkey1` },
{ t: 'Sirkus|The Circus', h: 'Tenda sirkus|Circus tent', c: 'd8b060 a63a2b 7a5a3c a63a2b stripe', o: 'curtain', d: 'A2 poster,A6 drum,B1 flag,B6 drum,C1 maskw,C4 cage',
  s: 'Tidak ada penonton, hanya tawa rekaman. Tuan Topi memperkenalkanmu sebagai "pesulap yang bisa menghilang".|No audience, only recorded laughter. Mr. Hat introduces you as "the magician who can vanish".', e: 'Kamu melangkah ke dalam kotak sulap, lalu keluar di antara ratusan cermin.|You step into the magic box and come out among hundreds of mirrors.',
  n: `A4 drum ? bone
A5 cage bone coin
B4 vend coin doll
B5 dollh doll bell
C3 bellw bell -
A1 wsafe count>5 scis B3 flag
C6 case scis gemr
A3 maskw gemr ticket
C5 door ticket` },
{ t: 'Rumah Cermin|The Mirror House', h: 'Labirin cermin|Hall of mirrors', c: 'a4a8c8 6a6e94 6a6880 c9ccc4 check', o: 'wood 7a6a9a', d: 'A2 mirror,A6 pillar,B1 mirror,B6 pillar,C1 mirror,C4 bust',
  s: 'Bayanganmu bergerak sedikit terlambat. Salah satunya bahkan tidak bergerak sama sekali.|Your reflections move a little late. One of them does not move at all.', e: 'Bayangan yang diam itu menunjuk ke bawah, ke arah suara mesin pabrik.|The still reflection points down, toward the noise of factory machines.',
  n: `A4 chest maze gemb
A3 mirror gemb hammer
B5 dresser hammer ka
B3 wsafe mirror feather A1 mirror
C3 paint feather gemg
A5 altar gemg kb
C6 cabinet mkey skey
B4 case slide -
C5 door skey>8` },
{ t: 'Pabrik Mainan|The Toy Factory', h: 'Pabrik mainan|Toy factory', c: 'd89a80 8a5a4c 6f6a60 4a6a8a check', o: 'steel d0a040', nb: 1, d: 'A2 poster,A6 robot,B1 clockw,B6 dollh,C1 pipew,C4 crate',
  s: 'Mainan di ban berjalan semuanya berbentuk dirimu, dan setiap boneka memegang kunci kecil.|Every toy on the belt is shaped like you, and each doll is holding a tiny key.', e: 'Ban berjalan membawamu ke gedung sebelah yang berbau cokelat.|The conveyor carries you next door, where everything smells of chocolate.',
  n: `A4 crate find gear
B5 press gear battery
A5 robot battery screw
A1 vent screw doll
B4 dollh doll crank
C6 juke crank -
B3 wsafe color>6 handle A3 flag
C3 gauge handle dkey1
C5 door dkey1` },
{ t: 'Pabrik Cokelat|The Chocolate Factory', h: 'Pabrik cokelat|Chocolate factory', c: '8a5a40 5a3828 4f3a30 d8a870 tile', o: 'steel b07a4a', nb: 1, d: 'A2 pipew,A6 barrel,B1 pipew,B4 boiler,C1 poster,C6 vend',
  s: 'Sungai cokelat mengalir ke arah yang salah. Di cetakan terbesar tertulis: "untuk tamu ke-34".|The chocolate river flows the wrong way. The largest mould is marked: "for guest number 34".', e: 'Kertas pembungkusnya dilukis tangan oleh seorang seniman di lantai atas.|The wrapping paper was hand-painted by an artist upstairs.',
  n: `A4 sack ? cheese
A5 barrel cheese valve
B5 boiler valve -
B6 press weigh>3 wrench
B3 vent wrench coin
C4 vend coin shell
C3 hand shell oil
A1 gauge oil fuse
A3 ebox fuse -
C5 door jugs>9` },
{ t: 'Studio Lukis|The Painter\'s Studio', h: 'Studio seniman|Artist\'s studio', c: 'c8b8a0 8f7a68 7a5f48 5f4a3a leaf', o: 'wood 8a6a9a', d: 'A2 paint,A6 bust,B1 paint,B6 table,C1 paint,C4 bench',
  s: 'Semua lukisan di sini menggambarkan ruangan yang sudah kamu lewati. Satu kanvas masih basah.|Every painting here shows a room you have already passed. One canvas is still wet.', e: 'Di kanvas yang basah itu tergambar sebuah kelas, dengan namamu di papan tulis.|The wet canvas shows a classroom with your name on the board.',
  n: `A4 desk jigsaw feather
A3 notes feather rose
B5 pot rose herb
C3 jars count vial A1 paint
B4 chest potion knife
B3 paint knife skey
A5 dresser skey lens+ringm
C6 bust glass dkey1
C5 door dkey1` },
{ t: 'Sekolah Malam|The Night School', h: 'Ruang kelas|Classroom', c: '9ab09a 5f7a68 7a6248 4f3f2c stripe', o: 'wood 5f7a5a', d: 'A2 clockw,A6 desk,B1 map,B4 desk,C1 win,C6 shelf',
  s: 'Bel berbunyi tengah malam. Di papan tulis tertulis: "Ujian: temukan pintunya. Waktu: selamanya".|The bell rings at midnight. The board says: "Exam: find the door. Time allowed: forever".', e: 'Nilaimu sempurna. Hadiahnya perjalanan ke sebuah kastil.|You scored full marks. The prize is a trip to a castle.',
  n: `A4 locker math ringm A1 board
A5 desk sudoku lens
A3 poster glass skey
B5 desk skey magnet
B6 globe order rope
C4 sink magr bell
B3 bellw bell -
C3 wsafe word>7 mkey B2 board
C5 door mkey` },
{ t: 'Kastil|The Castle', h: 'Aula kastil|Castle hall', c: '9a8f88 5f5854 6a5a50 7a2f34 brick', o: 'wood 6a4a34', d: 'A2 shield,A6 armor,B1 sconce,B6 pillar,C1 head,C4 armor',
  s: 'Singgasana kosong, tetapi baju zirah di sepanjang aula menundukkan kepala saat kamu lewat.|The throne is empty, but the suits of armour bow their heads as you pass.', e: 'Mahkota itu membuka jalan rahasia ke bawah kastil.|The crown opens a secret way down beneath the castle.',
  n: `A4 chest rings blade
A3 rack . stick
B4 crate axe bone
A5 throne bone gemr
B3 shield gemr handle
C6 cannon handle gemb
A1 glassw gemb ka
C3 wsafe sym kb B2 flag
B5 chest mkey crown
C5 door crown` },
{ t: 'Penjara Kastil|The Castle Dungeon', h: 'Bawah tanah kastil|Beneath the castle', c: '6f6a64 45413d 484440 - brick', o: 'bars', nb: 1, dark: 4, d: 'A2 web,A6 cage,B1 sconce,B4 barrel,C1 web,C6 bench',
  s: 'Seseorang sudah lama dikurung di sini. Tulisannya di dinding persis seperti tulisanmu.|Someone was held here for a long time. The writing on the wall is exactly like yours.', e: 'Tangga melingkar naik tanpa akhir, menuju menara penyihir.|A spiral stair climbs without end, up to a wizard\'s tower.',
  n: `A4 bunk ? candle
A5 crate . match
B5 sack lit fuse
B3 ebox fuse -
A1 wsafe tally>4 rtube C3 hand
B6 chest hanoi btube
C4 cage acid cheese
A3 vent cheese oil
B2 pipew oil saw
C5 door saw` },
{ t: 'Menara Penyihir|The Wizard\'s Tower', h: 'Menara sihir|Tower of magic', c: '6a5a8a 44386a 5a4a5a c79a3c stars', o: 'wood 5a4a8a', d: 'A2 star,A6 shelf,B1 star,B6 crystal,C1 maskw,C4 globe',
  s: 'Kuali itu mendidih sendiri. Buku mantranya terbuka di halaman "Cara membuat ruangan tanpa pintu".|The cauldron boils by itself. The spell book lies open at "How to make a room without a door".', e: 'Mantra itu salah ucap, dan seluruh menara berubah menjadi es.|The spell is misspoken, and the whole tower turns to ice.',
  n: `A4 plant ? herb
A5 cabinet memory vial
B5 hearth potion gemr
B4 altar gemr feather
C3 notes feather gemb
A3 star gemb gemg
B3 glassw gemg rose
C6 pot rose ka
A1 wsafe sym>8 kb B2 hand
C5 door mkey` },
{ t: 'Istana Es|The Ice Palace', h: 'Istana beku|Frozen palace', c: 'b8d8e4 88b0c4 9ac0d0 6a9ab4 check', o: 'steel c4e0e8', nb: 1, d: 'A2 mirror,A6 pillar,B1 win,B6 crystal,C1 glassw',
  s: 'Napasmu membeku menjadi huruf-huruf di udara. Kalau dibaca, isinya hanya satu kata: "pulang".|Your breath freezes into letters in the air. Read together they spell one word: "home".', e: 'Atap istana retak, dan sebuah pesawat menurunkan tangganya.|The palace roof cracks open, and a plane lowers its stairs.',
  n: `A4 harp sound cloth
A5 chest lights stick
B4 throne ? match
B5 ice fire gemb
C4 altar gemb crown
B3 shield crown hammer
A3 mirror hammer bkey
C3 wsafe roman>5 bell A1 hand
C6 cabinet bkey -
C5 door bell>9` },
{ t: 'Pesawat|The Airliner', h: 'Kabin pesawat|Airliner cabin', c: 'd0d4d0 9aa4aa 5a6a80 3c6ea8 metal', o: 'round d8dcd8', nb: 1, d: 'A1 port,A3 port,A6 bench,B1 port,B4 bench,C1 port,C4 bench',
  s: 'Semua kursi kosong dan pilot otomatis menghitung mundur. Tujuannya tertulis: "Ruangan 50".|Every seat is empty and the autopilot is counting down. The destination reads: "Room 50".', e: 'Kamu melompat dengan parasut dan mendarat di atap stasiun radio.|You jump with a parachute and land on the roof of a radio station.',
  n: `A4 case math screw B3 poster
A2 vent screw cable
B6 console cable -
A5 vend hanoi fuse
C3 ebox fuse -
B5 locker memory>3 chip
C6 cabinet pipes>5 blank
C5 door card` },
{ t: 'Stasiun Radio|The Radio Station', h: 'Studio siaran|Broadcast studio', c: '8a6a78 5a4450 4f4a50 dcb13f stripe', o: 'steel 9a6a7a', nb: 1, dark: 2, d: 'A6 plant,B1 poster,B4 bench,C1 poster,C4 bench',
  s: 'Lampu "sedang siaran" berkedip. Suara di pengeras suara adalah suaramu, dari malam pertama.|The "on air" light blinks. The voice on the speakers is yours, from the very first night.', e: 'Siaran itu dikirim dari sebuah pusat data di bawah tanah.|The broadcast was being sent from an underground data centre.',
  n: `A4 desk . fuse
B3 ebox fuse -
A5 juke sound>2 battery
A3 radio battery -
B5 console pattern>4 -
B6 table odd>5 magnet+rope
C6 well magr crank
C3 gauge crank -
A1 wsafe time>8 card A2 clockw
C5 door card` },
{ t: 'Pusat Data|The Data Centre', h: 'Ruang server|Server room', c: '5a7078 34464e 3f484c 2a3438 metal', o: 'steel 6a8088', nb: 1, dark: 3, d: 'A2 cam,A6 locker,B4 locker,B6 locker,C1 cam',
  s: 'Server ini menyimpan rekaman setiap ruangan yang kamu lewati. Ada folder berjudul "Percobaan ke-50".|These servers store footage of every room you have passed. One folder is titled "Attempt 50".', e: 'Kamu mengunduh berkas terakhir: jadwal peluncuran ke stasiun antariksa.|You download the last file: a launch schedule to a space station.',
  n: `A4 locker ? screw
A1 vent screw fuse
B3 ebox fuse -
B5 console lights>3 battery
A3 monitor battery -
A5 cabinet cipher>5 chip C3 board
C6 robot memory>3 blank
C4 press card handle
B1 gauge handle -
C5 door sudoku>9` },
{ t: 'Stasiun Antariksa|The Space Station', h: 'Modul orbit|Orbital module', c: 'c4ccd0 8f9ca4 6a747c 3f5f8a metal', o: 'round e0e4e4', nb: 1, d: 'A2 port,A4 locker,B1 port,B6 plant,C1 port,C4 bunk',
  s: 'Bumi terlihat kecil dari jendela. Di dinding luar stasiun, seseorang bertopi tinggi mengetuk kaca.|Earth looks tiny from the window. On the outer hull, someone in a top hat is tapping on the glass.', e: 'Kapsul penyelamat hanya punya satu tujuan: planet merah.|The escape pod has only one destination: the red planet.',
  n: `A5 console levers valve
B4 boiler valve -
B5 case ? wrench
A1 vent wrench battery
C6 robot battery mask
C3 pipew mask gear
A6 press gear gemb
B3 monitor pipes>2 -
A3 star gemb handle
C5 door handle>8` },
{ t: 'Koloni Mars|The Mars Colony', h: 'Kubah koloni|Colony dome', c: 'c88a68 8a5440 9a5c44 6a3a2c metal', o: 'round c9a08a', nb: 1, d: 'A2 port,A5 gen,B4 console,C1 port',
  s: 'Koloni ini dibangun untuk seratus orang. Hanya ada satu kursi, satu piring, dan satu topi.|The colony was built for a hundred people. There is one chair, one plate and one hat.', e: 'Di bawah kubah ada sumur, dan di dasar sumur ada laut.|Beneath the dome is a well, and at the bottom of the well is a sea.',
  n: `A4 crate . shovel
A6 pot shovel herb
B5 sink jugs vial
B6 plant potion rkey
C4 locker rkey hammer
C6 crystal hammer gemr
C3 monitor gemr -
A1 wsafe dice>7 fuse B3 hand
B1 ebox fuse -
C5 door rings>9` },
{ nl: 1, t: 'Kota Bawah Laut|The Sunken City', h: 'Kota tenggelam|Drowned city', c: '4f8a90 2f5a64 4a6a64 c9a868 stars', o: 'stone', nb: 1, d: 'A2 port,B1 port,B4 pillar,C1 port,C6 tank',
  s: 'Kamu bisa bernapas di sini, dan itu bagian yang paling mengkhawatirkan. Ikan-ikan berenang membentuk panah.|You can breathe down here, which is the most worrying part. The fish swim in the shape of an arrow.', e: 'Kamu berenang ke cahaya di permukaan, lalu terbangun di sebuah ranjang.|You swim toward the light at the surface, and wake up in a bed.',
  n: `A4 chest find shell
A1 hand shell -
A5 altar pattern>2 rope
B5 bust ? magnet
B6 well magr ka
C4 tank count hammer B3 port
C3 glassw hammer kb
A6 chest mkey gemb
A3 maskw gemb bell
C5 door bell` },
{ t: 'Ruang Mimpi|The Dream Room', h: 'Di dalam mimpi|Inside a dream', c: 'b49ac8 7a6494 8a78a4 e8d0a0 stars', o: 'curtain', d: 'A2 port,A6 crystal,B1 star,C1 web',
  s: 'Ranjang ini melayang di antara bintang. Kamu tahu ini mimpi, tetapi pintunya tetap terkunci.|The bed floats among the stars. You know this is a dream, yet the door is still locked.', e: 'Mimpi itu mengecil dan mengecil sampai muat di dalam rumah boneka.|The dream shrinks and shrinks until it fits inside a dollhouse.',
  n: `A4 bunk slide feather
A3 notes feather rose
B5 pot rose disc
B4 juke disc candle
A5 gclock ? match
C6 dollh lit doll
B6 cage doll coin
C3 clockw time>7 ringm B3 mirror
A1 vent coin lens
C4 desk glass dkey1
C5 door dkey1` },
{ t: 'Rumah Boneka|The Dollhouse', h: 'Di dalam rumah boneka|Inside the dollhouse', c: 'e0a8b0 a86a78 b08a6a f1e4d0 check', o: 'wood d8a0a8', d: 'A2 win,A6 bust,B1 win,C1 paint',
  s: 'Sekarang kamu setinggi pion catur. Di atas, sebuah mata raksasa mengintip dari jendela.|You are now the size of a chess pawn. Above you a giant eye peers in through the window.', e: 'Sebuah tangan besar membuka atap dan meletakkanmu kembali di tempat semua ini dimulai.|A huge hand lifts the roof and sets you back where it all began.',
  n: `A4 dollh order doll
A5 dollh doll blade
B5 bench ? stick
B4 crate axe cheese
A3 vent cheese skey
B6 dresser skey gemg
C3 shield gemg crown
C4 throne crown ka
C6 case word kb B3 board
C5 door mkey` },
{ t: 'Kamar Misterius, Lagi|The Bedroom, Again', h: 'Kamar yang sama|The same bedroom', c: '8fa593 e9e0ca 6f6250 c3cba4 leaf damask', o: 'wood', d: 'A2 win,A5 plant,B2 paint,C1 paint,C6 bench',
  s: 'Kamu terbangun di kamar yang sama. Jamnya sekarang berdetak, dan foto di bawah ranjang sudah utuh: itu fotomu.|You wake in the same bedroom. The clock is ticking now, and the photo under the bed is whole: it is a photo of you.', e: 'Kali ini lorong di balik pintu hanya punya satu pintu lagi.|This time the corridor behind the door has only one door left.',
  n: `A4 bunk ? skey
A6 cabinet skey flash
B5 dresser clocks battery A3 clockw
C4 case flashon ka
B3 paint jigsaw gemr
A1 mirror gemr scis
B6 sack scis kb
C3 clockw time>7 - B1 notes
C5 door mkey>8` },
{ t: 'Pintu Terakhir|The Last Door', h: 'Ruangan 50|Room 50', c: '4a3a44 2a2028 3a2c30 dcb13f damask', o: 'wood a63a2b', d: 'B2 flag,B6 pillar,A6 pillar,C1 mirror',
  s: 'Tuan Topi duduk di singgasana, membelakangimu. "Aku membuat semua ruangan ini," katanya, "karena aku tidak pernah menemukan jalan keluarnya. Tolong bukakan."|Mr. Hat sits on his throne, his back to you. "I built all these rooms," he says, "because I never found the way out. Please, open it."', e: 'Pintu terakhir terbuka ke pagi yang cerah. Tuan Topi melepas topinya, dan wajahnya adalah wajahmu. Kucing hitam itu berjalan keluar lebih dulu. Kamu bebas.|The last door opens onto a bright morning. Mr. Hat takes off his hat, and his face is your own. The black cat walks out first. You are free.',
  n: `A4 chest memory gemr
A3 shield gemr candle
B4 altar ? match
B5 throne lit gemb
B3 glassw gemb gemg
A5 bust gemg crown
C4 armor crown ka
A1 wsafe cipher>7 feather B1 notes
C3 map feather -
C6 gclock time>9 kb A2 clockw
C5 door mkey>10` }
];
// Gambar perangko: perabot yang paling jarang dipakai di level lain
const propsOf = d => [...(d.n + ',' + d.d).matchAll(/(?:^|[\n,]\s*)[ABC]([1-6]) (\w+)/g)].filter(m => m[2] !== 'door').map(m => ({ wall: m[1] < 4, prop: m[2] }));
const USED = {}; SPECS.forEach(d => new Set(propsOf(d).map(p => p.prop)).forEach(p => USED[p] = (USED[p] || 0) + 1));
SPECS.forEach((d, k) => {
  const i = k + 5, l = buildLevel(d, i); LEVELS.push(l);
  const p = propsOf(d).sort((x, y) => USED[x.prop] - USED[y.prop])[0], art = p.wall ? `<g transform="translate(50 46) scale(.46)">${WL[p.prop][1]()}</g>` : `<g transform="translate(50 78) scale(${r1(58 / Math.max(FL[p.prop][1], 140))})">${FL[p.prop][2]()}</g>`;
  let edge = ''; for (let a = 0; a < 8; a++) edge += `<circle cx="${10 + a * 11.4}" cy="6"  r="3.4"/><circle cx="${10 + a * 11.4}" cy="94" r="3.4"/><circle cx="6" cy="${10 + a * 11.4}" r="3.4"/><circle cx="94" cy="${10 + a * 11.4}" r="3.4"/>`;
  RELICS.push([PAIR(d.t, (s, g) => (g ? 'Stamp: ' : 'Perangko: ') + s), PAIR(d.t, (s, g) => g ? `Issue ${k + 1} of 45. Hidden in "${s}".` : `Seri ${k + 1} dari 45. Tersembunyi di "${s}".`), R(6, 6, 88, 88, '#f4ecdf', 4) + R(15, 15, 70, 70, l.c.wall, 3) + art + `<g fill="${K}">${edge}</g>`]);
});
