# TREATMENT — "Rumah Panggung" (4 sample, ±10 detik, 9:16)

Satu naskah, satu narasi, empat gaya Lemo-Opuscar: Low-poly Isometric Island, Brick Toy,
Color-Coded Mechanism, Line-Art Cutaway. Format 1080×1920, 24 fps, narasi Bahasa Indonesia
(edge-tts `id-ID-ArdiNeural`), subtitle di-burn + `.srt`, −14 LUFS.

## 1. Tiga kandidat struktur

1. **Sebelum/sesudah, satu rumah** — rumah di tanah kebanjiran, lalu rumah yang *sama*
   terangkat ke atas tiang dan air lewat di bawahnya. Satu subjek, satu belokan, jelas dalam 10 detik.
2. **Dua rumah berdampingan** — rumah tanah dan rumah panggung, air naik bersamaan. Jelas, tapi di
   9:16 dua rumah jadi kecil (gagal aturan "subjek ≥ 1/3 tinggi frame").
3. **Hitung mundur ketinggian air** — penggaris naik 0 → 1 m → 2 m, rumah baru muncul di akhir.
   Ketegangan bagus, tapi solusinya datang terlambat untuk 10 detik.

**Pilihan: #1.** Belokan (rumah terangkat) adalah *native move* di keempat gaya: tile tumbuh
(low-poly), bata di-snap (brick), layer diangkat per sistem (mechanism), lift-on-the-beat (cutaway).
Pembuka: air **sudah bergerak di frame 0** (hook). Penutup: angka "AIR 1 m / LANTAI 2 m" tertahan,
menggemakan penggaris di pembuka.

## 2. Logline & arc

Air banjir naik satu meter dan merendam rumah di tanah; rumah yang sama diangkat ke atas tiang,
air lewat di bawahnya, lantai tetap kering.
Setup (0–4,4 s) → hening singkat (4,4–4,9 s) → belokan (4,9–7,0 s) → hasil (7,0–10,5 s).

## 3. Benchmark

- **Buku potongan-penampang bergambar (gaya "cross-section" klasik)** — pelajari: satu potongan yang
  memperlihatkan luar dan dalam sekaligus, skala manusia sebagai pembanding. Jangan ambil: gambar,
  tata letak, tokoh.
- **Explainer teknik sipil di YouTube (format sebelum/sesudah satu mekanisme)** — pelajari: satu
  variabel per layar, angka diukur di objeknya sendiri. Jangan ambil: grafik, suara, musik, logo.

## 4. Naskah (narasi bersama)

| id | Teks layar (subtitle) | Diucapkan (TTS) |
|---|---|---|
| l1 | Banjir datang, air naik 1 meter. | Banjir datang, air naik satu meter. |
| l2 | Rumah di tanah langsung terendam. | sama |
| l3 | Rumah panggung berdiri di atas tiang. | sama |
| l4 | Air mengalir di bawah, lantai tetap kering. | sama |

Angka ditulis digit di subtitle, diucapkan sebagai kata.

## 5. Beat sheet & cue map (120 bpm, 1 ketukan = 0,5 s, birama 4/4 = 2 s)

Waktu final dikunci ke durasi suara (lihat `_voice/timing.json`); rancangan:

| t (s) | Ketukan | Gambar | Suara |
|---|---|---|---|
| 0,0 | b1.1 | Rumah di tanah, air mulai naik (frame 0 sudah bergerak) | ambience air + pulse musik masuk |
| 0,2–2,3 | | l1. Air naik 0 → 1 m; penggaris/ukuran "1 m" tergambar di 1,6 s | swish/tick saat ukuran muncul |
| 2,6–4,3 | b2.2 | l2. Air melewati ambang pintu (lantai rumah tanah +0,3 m), interior terendam | gurgle air masuk |
| 4,4–4,9 | | **Hening dekat**: musik turun ke pad/room tone saja | hanya air pelan |
| 4,9 | b3.3 | **Belokan**: tiang pertama muncul — bunyi terpenting setelah hening | knock/clack/click material gaya |
| 4,9–6,6 | | l3. Rumah terangkat ke lantai +2 m, tiang demi tiang (satu ketukan per tiang), settle 6,5 | satu nada per tiang |
| 7,0–9,4 | b4.3 | l4. Air mengalir di bawah lantai; label "AIR 1 m · LANTAI 2 m"; lantai kering | aliran air, ding kecil saat label |
| 9,4–10,5 | b5.4 | Tahan komposisi akhir, musik resolve | resolusi akor |

## 6. Shot list per gaya (semua take panjang 1 shot kecuali disebut)

**Low-poly Island** (orthographic, siang pastel → senja hangat saat hasil)
- 0–4,4: 3/4 wide terkunci, sedikit turntable azimuth (az 35° → 45°), rumah + tile pulau tenggelam
  sebagian. Alasan: melihat air "menelan" pulau tile.
- 4,9–6,6: close-up orthographic (frustum mengecil) pada tiang yang naik dengan bounce + splash ring.
  Alasan: bounce adalah daya tarik gaya ini.
- 6,6–10,5: zoom out murni + elevasi turun (33° → 26°), lampu jendela menyala hangat. Alasan: hasil.

**Brick Toy** (meja kayu, makro, DOF; bata 12 fps, kamera 24 fps)
- 0–4,4: low angle setinggi rumah, air = plat bening biru bertumpuk naik (efek dari bata).
- 4,9–6,6: frontal close, tiang bata bulat terbang melengkung dan *snap* satu per satu, rumah terangkat.
- 6,6–10,5: crane naik ke high 3/4 + rack focus dari tiang ke lantai kering.

**Color-Coded Mechanism** (latar off-white, cel 2 tone, outline warna sendiri, section cut)
- Peran warna: kuning = sumber gaya (air banjir), hijau-abu = transmisi (tiang menyalurkan beban ke tanah),
  ungu-abu = kontrol/ukur (penanda ketinggian), aksen merah-oranye = lantai (protagonis) saat "kering".
- 0–4,4: rumah terpotong (section, hatching di permukaan potong), orbit pelan; air di-*dye* naik.
- 4,9–6,6: side view, layer "struktur" naik: tiang di-dye hijau dari tanah ke atas, rumah terangkat.
- 6,6–10,5: push-in ke lantai, lantai jadi aksen; gauge ungu menghitung 1,0 m vs 2,0 m dari model.

**Line-Art Cutaway** (kertas putih hangat bergrid, garis hitam 3 tingkat, satu aksen = jalur air)
- 0–4,4: section sweep membuka rumah; jalur air (aksen) naik dan membanjiri lantai.
- 4,9–6,6: tip-over + crane naik saat tiang-tiang tergambar dan rumah terangkat (lift on the beat).
- 6,6–10,5: jalur air aksen mengalir *di bawah* lantai; dimension line 1 m dan 2 m terukur di model.

## 7. Tabel sound design

| Bagian | Ambience | Foley utama | Musik |
|---|---|---|---|
| Setup 0–4,4 | air mengalir, low-pass | swish penggaris, gurgle air masuk | pulse ringan (marimba/glock sesuai gaya) |
| Hening 4,4–4,9 | air saja | – | turun ke nol / satu pad |
| Belokan 4,9–6,6 | air | knock/clack/click per tiang (material gaya) | satu nada per tiang, naik |
| Hasil 6,6–10,5 | air di bawah, lebih tenang | ding label, tick dimensi | resolve ke akor tonik |

Palet instrumen per gaya: low-poly = marimba/kalimba/celesta (pentatonik, no piano no strings);
brick = glockenspiel/toy-ish pluck + klik plastik; mechanism = marimba/vibraphone + tick logam;
cutaway = vibraphone/glockenspiel + plotter tick. Semua disintesis numpy (tanpa sample library).

## 8. Subtitle & judul

Bahasa film = Indonesia, satu baris, di posisi baris atas gaya masing-masing.
Safe zone Reels: subtitle diletakkan di atas 300 px terbawah. Tidak ada kartu judul (10 detik terlalu
pendek untuk tahan judul ≥ 4 s); angka akhir berfungsi sebagai penutup.

## 9. Catatan penyimpangan sengaja (karena durasi 10 detik)

- "Minimal 2 hening": hanya 1 hening dekat (4,4–4,9 s) — film 10 detik.
- "≥ 4 gerakan kamera": 2–3 gerakan per film.
- Mastering: `mux.sh` library butuh ffmpeg 7; container ini ffmpeg 6.1 → mastering dibuat ulang di
  `_shared/master.py` (ukur ebur128 → gain ke −14 LUFS → limiter true-peak 4× oversampling ≤ −1,5 dBTP → mux AAC,
  ukur ulang file jadi) dan diverifikasi manual (durasi audio = durasi gambar, LUFS, true peak).
- Durasi 11,0 s (bukan 10): subtitle harus tahan ≥ max(1,8 s; ucapan + 0,6 s) tanpa tumpang tindih, dan empat kalimat
  narasi butuh 11 s untuk itu.
- Line-Art Cutaway: aksen satu warna = biru (#1E63FF), karena jalurnya adalah air banjir; demo gaya memakai oranye.
- Musik keempat film memakai satu cue bersama (Am7 → Fmaj7 → hening → G naik per tiang → C, F → G → C) dengan palet
  instrumen per gaya, semua disintesis (`_shared/audio.py`).
