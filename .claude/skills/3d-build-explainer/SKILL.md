---
name: 3d-build-explainer
description: Bikin video Reels/TikTok 9:16 gaya "3D cutaway how-it's-built" (low-poly, voiceover, caption kata-per-kata, HUD MASALAH/SOLUSI/HASIL) yang memicu save & share. Dari topik → naskah rantai masalah-solusi → scene Three.js → TTS → render MP4 final. Pakai saat user minta video edukasi 3D, explainer konstruksi/teknik/sejarah, "gimana X dibuat", atau mau bikin konten mirip voxelwonder.3d.
---

# 3D Build Explainer (Reels/TikTok)

Format: penonton "membangun" sesuatu bersama narator. Solusi naif → gagal secara
dramatis → solusi lebih pintar → gagal lagi → … → hasil akhir megah + angka wow.
Bedah lengkap 3 video referensi ada di `references/analysis.md`.

Contoh siap salin di `examples/`:
- `bata-selang-seling/` — kerangka A (failure chain), suara TTS Piper, 1 objek utama.
- `dolar-naik/` — explainer ekonomi dari **rekaman suara user satu take** (split_voice.py),
  dunia besar yang dijelajahi kamera, uang/timbangan/label harga, sinkron per kata (`wordT`).

Pipeline (semua lokal, deterministik):
`story.json` (naskah per beat) → `voice.py` (TTS per beat → timings) → `align.py`
(Whisper → timing tiap kata) → `scene.js` (Three.js, pure function of t) →
`render.mjs --stills` (QA) → `render.mjs` (MP4) → `mix.py` (voice + SFX + musik, −14 LUFS).

## Setup (sekali)
```bash
cd <skill-dir> && npm install                    # three
# Playwright + Chromium: npm i -g playwright && npx playwright install chromium (skip kalau sudah ada)
pip install openai-whisper numpy                 # alignment caption
# TTS default = "suara 1" (VoxCPM2, pilihan user untuk semua voice-over): lihat ../lowpoly-brick-explainer/SKILL.md bagian "Suara default".
#   Buat lines.json dari beats (id + text), jalankan ../lowpoly-brick-explainer/voice/vox_tts.py lines.json projects/<slug>/voice,
#   lalu "voice": {"engine": "files"} di story.json. Pilihan lain di bawah hanya cadangan:
pip install piper-tts   # offline; voice: huggingface.co/rhasspy/piper-voices (id_ID-news_tts-medium, en_US-ryan-high)
pip install edge-tts    # gratis, butuh internet; id-ID-ArdiNeural / id-ID-GadisNeural / en-US-AndrewNeural
# atau ELEVENLABS_API_KEY untuk suara paling natural, atau rekam suara sendiri (engine "files")
```
ffmpeg wajib ada di PATH.

## Workflow

### 1. Topik & naskah
Baca `references/script-formula.md`. Pilih topik yang lolos ≥3 dari 5 kriteria
shareable. Tulis 6–12 beat dengan kerangka A (failure chain) atau B (proses
tersembunyi). Tunjukkan naskah ke user sebelum bikin scene — revisi naskah murah,
revisi scene mahal.

### 2. Buat project
```
projects/<slug>/story.json   # salin dari examples/bata-selang-seling/story.json
projects/<slug>/scene.js     # salin dari examples/bata-selang-seling/scene.js lalu ganti isinya
```
`story.json`:
```json
{ "title": "...", "handle": "@akun", "lang": "id",
  "voice": { "engine": "piper", "model": "/path/voice.onnx", "lengthScale": 0.82 },
  "gap": 0.1, "captionWords": 3,
  "beats": [
    { "id": "naif", "tag": "problem", "hud": "Bata [ditumpuk] lurus", "text": "Kalau kamu … *kata kunci* …" },
    { "id": "detail", "zoom": 3, "text": "..." },
    { "id": "hasil", "tag": "result", "hud": "Tembok [kokoh]", "hold": 0.6, "text": "..." } ] }
```
- `tag`: `problem | solution | twist | result` (diwarisi beat berikutnya). Label teks
  otomatis per bahasa (`id`: MASALAH/SOLUSI/TAPI…/HASIL), override via `tagText`.
- `hud`: judul kiri atas, `[kata]` = kotak kuning. Diwarisi kalau kosong.
- `*kata*` di `text` = kotak kuning di caption. `zoom` = badge ×N. `hold` = jeda ekstra
  setelah beat. `sfx`: `"pop"` atau `null` (default whoosh di tiap pergantian beat).
- `palette`, `drift`, `hideHud`, `hideCaptions` opsional.

### 3. Voice + timing
**User kirim rekaman suara sendiri (satu take panjang)?** Naskah = isi rekamannya.
Transkrip dulu (`whisper` model `small`/`turbo`, `language=id`), betulkan typo transkrip,
pecah jadi beat **di titik jeda alami**, tulis ke `story.json` dengan
`"voice": {"engine": "files", "trimDb": -40, "filter": "highpass=f=80,afftdn=nf=-28,acompressor=threshold=-20dB:ratio=3:attack=5:release=90"}`, lalu:
```bash
python3 scripts/split_voice.py projects/<slug> rekaman.m4a   # -> voice/<beat-id>.wav, cut di tengah jeda
```
Jeda panjang otomatis dipadatkan jadi `gap` (rekaman 115 s → 99 s) dan dead air sebelum hook dibuang.
Durasi > 75 s tetap OK kalau itu suara user — jangan potong isinya tanpa izin.

```bash
python3 scripts/voice.py projects/<slug>        # build/voice.wav + build/timings.json
python3 scripts/align.py projects/<slug>        # build/words.json (Whisper; --no-whisper utk draft)
```
Cek durasi: 45–75 s ideal. Terlalu lambat → `lengthScale` 0.8 (piper) / `rate +15%` (edge).
Re-generate satu beat saja: `voice.py … --only beatId`.

### 4. Scene
Baca `references/scene-cookbook.md` (API + pola animasi: drop-in, roboh, retak,
bocor, tuang/grow, gaya menyebar, cutaway). Prinsip:
- Satu beat = satu perubahan visual yang terbaca tanpa suara.
- Timing pakai fraksi beat (`st.B('id').p(t, 0.2, 0.6)`), bukan detik.
- Setiap masalah harus *kelihatan* gagal (roboh/retak/bocor) dengan label merah + panah merah.
- Setiap solusi: label kuning dengan nama teknisnya.
- Beat terakhir: kamera orbit + pull-out, label hijau berisi angka payoff.

### 5. QA cepat → render
```bash
node scripts/render.mjs projects/<slug> --stills     # build/contact.jpg (2 frame/beat, ~10 s)
```
Lihat `build/contact.jpg` (Read tool) dan jalankan checklist di cookbook. Ulangi sampai rapi.
```bash
node scripts/render.mjs projects/<slug> --fps 30     # build/video.mp4 (~2–5 fps render di CPU)
python3 scripts/mix.py projects/<slug> [--music bed.mp3]   # out/final.mp4
```
Atau sekali jalan: `bash scripts/make.sh projects/<slug>` (`--draft` = 15 fps tanpa Whisper).
Selalu kirim `out/final.mp4` + `build/contact.jpg` ke user.

### 6. Copy postingan
Buat caption + komentar pin + saran cover sesuai template di `references/script-formula.md`.

## Gotchas
- **Portrait 9:16 itu sempit** (lebar terlihat ≈ 0.41 × jarak kamera). Untuk wide shot dua lokasi,
  susun lokasinya *searah kedalaman* (kamera di belakang lokasi A melihat ke lokasi B), bukan kiri-kanan.
- Infografis (timbangan, tumpukan uang, angka) taruh di "lapangan" depan kamera, jarak kamera ≥ 2.5× lebarnya.
- Sinkronkan aksi ke kata yang diucapkan: `st.wordT('beatId', 'kata')` → detik saat kata itu mulai.
- Halaman di-serve lewat HTTP lokal oleh `render.mjs` (ES modules tidak jalan di `file://`).
- `edge-tts` butuh WebSocket ke Microsoft; di container cloud yang memblok WebSocket pakai piper.
- Whisper model `base` cukup untuk timing (teks caption tetap dari naskah, bukan hasil transkrip).
- Musik: pakai yang royalty-free atau tambahkan musik trending langsung di app IG/TikTok
  (lebih bagus buat reach) — render tanpa `--music`.
- Jangan meniru aset/branding akun referensi (handle, watermark, scene identik); ambil format & ritmenya.
