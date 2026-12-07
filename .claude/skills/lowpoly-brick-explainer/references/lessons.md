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
