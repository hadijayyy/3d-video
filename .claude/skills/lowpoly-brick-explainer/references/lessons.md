# Pelajaran dari sample "Rumah Panggung" (Des 2026)

## Lingkungan
- **ffmpeg 7 tidak tersedia** (container Ubuntu: 6.1) dan unduhannya bisa diblokir → `core/render/video.mjs` tetap jalan
  dengan 6.1, tapi `core/render/mux.sh` menolak. Pakai `shared/master.py` (ebur128 → gain → limiter true-peak 4×
  oversampling → mux AAC 192k → ukur ulang, turunkan ceiling kalau TP > −1 dBTP).
- **edge-tts `CERTIFICATE_VERIFY_FAILED`** di balik proxy: `voice/tts_id.py` mengganti `certifi.where()` ke CA bundle proxy.
  Whisper (faster-whisper) mengunduh model lewat `requests` → `REQUESTS_CA_BUNDLE`.
- Software WebGL (SwiftShader) lambat: render still dulu di `ssaa=1`, video final di `ssaa` 1,25–1,5 dengan 2 worker
  di background. 4 CPU → maksimal ±4 worker total untuk semua render yang jalan bersamaan.
- Halaman film dilayani di `/@film/`; file library pakai URL absolut (`/core/lib.js`, `/node_modules/three/...`), jangan `../..`.

## Naskah & suara
- **VoxCPM2**: PyTorch baru tidak punya `torch.jit.script` → `vox_tts.py` menggantinya dengan fungsi kosong. Deskripsi suara dengan kata
  "loud/heboh/energetic" menghasilkan teriakan 300–390 Hz; "relaxed, natural podcast conversation" menghasilkan 105–150 Hz yang disukai user.
  Tanpa rekaman acuan, warna suara berubah tiap kali → selalu pakai `suara-1.wav`.
- Whisper membaca angka sebagai digit: beri field `asr` ("air naik 1 meter.") supaya cek lolos; `say` untuk ucapan ("satu meter").
- Kata yang konsisten salah dengar → ganti katanya di naskah (l4 "lewat" → "mengalir").
- Empat kalimat × (ucapan + 0,6 s) + jeda → 11 s; jangan paksakan 10 s kalau subtitle jadi tumpang tindih.

## Gambar
- Framing 9:16: subjek cenderung terlalu tinggi/terpotong. Low-poly: frustum asimetris (`top = fh(.5+oy)`), `fh` lebih lebar;
  Brick: kamera bola + jarak lebih jauh + `setViewOffset(W,H,0,H*.05,W,H)`.
- Objek kecil pembanding (tiang ukur, teko) gampang keluar frame atau tertutup atap: cek tiap shot di still.
- Label: tentukan posisi di layar (`place()`), jangan biarkan mengikuti anchor bebas — mudah menimpa subtitle.
- Brick: definisikan material (mis. `winMat`) sebelum blok yang memakainya (hoisting `const` → error diam-diam = scene kosong).
- Brick post-processing: sembunyikan objek transparan saat pass GTAO (kalau tidak, air bening jadi kotor).
- `THREE.ColorManagement.enabled = false` untuk ShaderMaterial mentah, kalau tidak warna palet jadi gelap/jenuh.

## Suara
- `from audio import *` mengekspor semua nama global → jangan pakai nama `HERE` di modul bersama (dulu output mix
  tertulis ke folder yang salah); modul bersama memakai `_HERE`.
- Vibrafon dengan T60 panjang menumpuk → turunkan `mus_db` (`bus(..., mus_db=-7.5)`) sampai "voice over bed" ≈ 10 dB.
- Foley yang terjadi di frame yang sama (3 kolom snap) → satu suara saja, kalau tidak jadi terlalu keras.

## QA yang dipakai
- `still.mjs` contact sheet per shot · `readcheck.mjs` (semua OK) · `ffmpeg blackdetect` = 0 ·
  Whisper pada MP4 final · master.py: I −14,0 LUFS, TP −1,4…−1,5 dBTP, durasi audio = gambar = 11,000 s.

## Pengucapan nama asing (Des 2026, Stark Ep 2)
- Whisper bukan juri pengucapan: "Aiyen Men" lolos Whisper sebagai "Iron Man", tapi di telinga user terdengar aneh.
  Untuk nama/istilah asing yang menonjol (terutama di hook), bikin 4–5 varian ejaan `say`, gabung jadi satu mp3
  berjeda 1 s, dan minta user memilih dengan telinga sebelum produksi.
- Naskah 18 kalimat / 150+ kata dengan narator Ardi = ±70 s. Untuk target 60 s, batasi ±16 kalimat / ±120 kata.

## Kualitas visual turun padahal render sama (Stark Ep 3, Des 2026)
- Penyebabnya art direction, bukan setting render: interior gelap (tembok biru-abu), kamera jauh, banyak shot papan/tanda di tembok kosong, karakter kecil/dari belakang.
- Resep yang mengembalikan level Ep 1: tembok krem/putih hangat + list lantai gelap untuk kontras; dressing tanpa teks (jendela kota, lukisan abstrak, rak, tanaman, papan pengumuman); minimal satu muka karakter per shot (close-up reaksi pada punchline, orang di foreground yang cuek).
- Papan teks di video 9:16: bikin potret (≈1,7 × 2,3), bukan lanskap — papan lanskap 2,6 m kepotong kecuali kamera mundur 6 m+. readcheck tidak melaporkan teks yang kepotong (onScreen gagal) → teks itu diam-diam hilang dari log; cek setiap id teks muncul di log.
