---
name: lowpoly-brick-explainer
description: Bikin video explainer 3D pendek 9:16 (Reels/TikTok/Shorts, ±10–15 detik) dengan narasi Indonesia dalam dua gaya favorit — Low-poly Isometric Island (pulau hex pastel, kamera orthographic, bounce) dan Brick Toy (rumah bata mainan di meja kayu, makro + DOF, bata 12 fps). Satu naskah 4 kalimat → suara VoxCPM2 "suara 1" (pilihan user) + cek Whisper → timeline bersama → scene Three.js render(t) → musik & foley sintetis → master −14 LUFS → MP4. Pakai saat user minta video "gaya low poly" atau "gaya brick/lego/bata mainan", sample explainer sebelum/sesudah, atau mau mengulang format sample "Rumah Panggung".
---

# Low-poly / Brick Toy Explainer (9:16, narasi Indonesia)

Skill ini membekukan pipeline sample **"Rumah Panggung — kenapa tahan banjir"** (Des 2026) untuk dua gaya
yang paling disukai user: **Low-poly Island** dan **Brick Toy**. Keduanya dibangun di atas library
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) (MIT; gaya `lowpoly-island` dan `brick-toy`).
Contoh lengkap (naskah, treatment, timing) ada di `examples/rumah-panggung/`; sumber 4 film sample ada di
`lemo-samples/` di root repo ini.

Format satu film: 1080×1920, 24 fps, 10–12 s, 4 kalimat narasi, subtitle di-burn + `subtitles_id.srt`,
−14 LUFS / true peak ≤ −1,5 dBTP.

## Struktur cerita yang terbukti jalan (≈11 s, 120 bpm, 1 ketukan = 0,5 s)
**Sebelum/sesudah, satu objek, satu belokan.**
1. Setup (0–4,4 s): masalah sudah bergerak di frame 0 (hook), diukur ("air naik 1 meter").
2. Akibat (l2): objek versi lama gagal ("rumah di tanah terendam").
3. Hening dekat 0,5 s, lalu **belokan** di ketukan: objek yang *sama* berubah (tiang muncul satu per ketukan, rumah terangkat).
4. Hasil (l4) + dua angka tertahan sampai akhir ("AIR 1 m · LANTAI 2 m") yang menggemakan ukuran di pembuka.

Naskah: 4 kalimat pendek (≤ 8 kata), angka ditulis digit di subtitle tapi diucapkan sebagai kata
(field `say` di `lines.json`). Tunjukkan naskah + gaya ke user dulu sebelum bikin scene.

## Suara default: "suara 1" (VoxCPM2)
User memilih suara ini (Des 2026) sebagai acuan **semua voice-over berikutnya**: cowok muda Jakarta, ngobrol santai, nada sedang.
Pakai ini kecuali user minta suara lain. Tokoh lain dalam cerita boleh punya acuan sendiri (field `voice`).
- `voice/suara-1.wav` = rekaman acuan (sintetis, dibuat VoxCPM2 dari deskripsi, bukan suara orang sungguhan); `voice/suara-1.txt` = transkripnya.
- Pasang sekali per mesin (±6,5 GB, CPU cukup, ±4–5 detik proses per detik suara): `sh voice/vox_setup.sh ~/voxcpm2; export VOX=~/voxcpm2`
- Buat: `$VOX/venv/bin/python vox_tts.py lines.json wav --takes 3` → beberapa percobaan per kalimat, yang paling jelas dipilih dengan Whisper;
  semua percobaan ada di `wav/takes/`, skornya di `wav/takes.json`. Ganti pilihan: isi `"pick": n`, lalu jalankan lagi dengan `--pick-only`.
- **Paling bagus: tulis beberapa kalimat sebagai satu paragraf** (satu id di `passages.json`, 4 percobaan), lalu potong per kalimat dengan
  `python vox_split.py pass/takes/p1_2.wav lines.json wav --ids a,b,c`. Kalimat pendek yang dibuat satu-satu nadanya loncat (105–390 Hz);
  satu paragraf tetap di sekitar 126 Hz seperti suara 1. Pilih percobaan yang `match` tinggi **dan** `pitch` tengahnya 110–170 Hz.
- `style` ditulis pendek dalam bahasa Inggris ("casual, amused"). **Jangan minta teriak terus-menerus**: user menolak contoh yang terlalu teriak,
  kaku, dan logatnya aneh. Simpan teriakan untuk punchline dan beri 6–9 percobaan.
- Hindari tanda seru beruntun; tulis `say` seperti orang bicara ("Fiks", "Nggak"). Kirim contoh ke user kalau ada kata aneh atau teriakan.
- Jangan jalankan dua proses VoxCPM sekaligus di mesin 16 GB (±7 GB per proses, bisa mati kehabisan memori).
- Cadangan kalau VoxCPM2 tidak bisa dipasang: edge-tts (`tts_id.py`, Ardi/Gadis). Bilang ke user kalau suaranya diganti.

## Setup (sekali per mesin)
```bash
git clone https://github.com/lemomo-ai/lemo-opuscar ~/lemo-opuscar && cd ~/lemo-opuscar
sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice music   # .venv (numpy/scipy/soundfile/librosa/edge-tts/faster-whisper/numba) + node_modules
sh tools/fetch.sh hdri                                             # Brick Toy butuh HDRI Poly Haven (studio loft)
export LIB=~/lemo-opuscar
```
- Tanpa GPU (container cloud): `export LEMO_ANGLE=swiftshader`; kalau Playwright tidak menemukan browser:
  `export PLAYWRIGHT_CHROME=/opt/pw-browsers/chromium_headless_shell` (path di container ini).
- Di balik proxy TLS: `voice/tts_id.py` mengarahkan certifi ke `/root/.ccr/ca-bundle.crt` bila ada; untuk
  Whisper set `REQUESTS_CA_BUNDLE=/root/.ccr/ca-bundle.crt`. Jangan pernah mematikan verifikasi TLS.
- ffmpeg 6.1 cukup: mastering pakai `shared/master.py` (bukan `core/render/mux.sh` library yang minta ffmpeg 7).

## Workflow
SK = folder skill ini, WS = folder kerja (mis. `projects/<topik>`).

1. **Scaffold**: `sh $SK/scripts/new.sh lowpoly $WS <topik>-lowpoly` (dan/atau `brick … <topik>-brick`).
   Hasil: `$WS/_shared` (timeline, audio, master, srt), `$WS/_voice`, `$WS/<film>` (template gaya).
2. **Naskah → suara** (sekali, dipakai semua gaya):
   ```bash
   cd $WS/_voice   # edit lines.json: id, text (subtitle), say (ucapan, opsional), asr (yang diharapkan Whisper, opsional)
   $VOX/venv/bin/python vox_tts.py lines.json wav --takes 3        # suara 1; cadangan: tts_id.py --voice id-ID-ArdiNeural --rate +4%
   REQUESTS_CA_BUNDLE=/root/.ccr/ca-bundle.crt $LIB/.venv/bin/python $LIB/core/tts/asr_check.py lines.json wav --lang id --model small
   ```
   Kalau Whisper salah dengar satu kata, ganti kata di naskah (mis. "lewat" → "mengalir"), jangan dipaksa.
   Durasi tiap kalimat ada di `wav/dur.json`.
3. **Timeline** (`$WS/_shared/timeline.js`, satu sumber kebenaran untuk gambar, subtitle dan suara):
   - `LINES[i].t` = mulai suara; `cue` = subtitle on/off, tahan ≥ max(1,8 s; durasi ucapan + 0,6 s), tidak tumpang tindih.
     Kalau tidak muat, panjangkan `DUR` (sample jadi 11 s, bukan 10).
   - `T` = momen cerita di ketukan (0,25 + 0,5k). Salin juga angka `T` dan `water_level` ke `_shared/audio.py`
     (bagian "timeline") supaya musik & bed suara ikut.
   - Salin ulang `timeline.js` ke tiap folder film (build.sh melakukannya otomatis).
4. **Scene** (`<film>/main.js`, kontrak halaman: `window.DUR`, `render(t)` murni fungsi waktu, `READY`, `EV`, `TEXTS(t)`).
   Ganti objeknya, pertahankan "kit" gayanya — lihat bagian *Kit gaya* di bawah.
5. **Cek still** sebelum render penuh (murah):
   ```bash
   cd $LIB && node core/render/still.mjs $WS/<film> 1.2 4.4 6.0 9.5 --size 1080x1920 --q ssaa=1 --out $WS/<film>/stills
   ```
   Cek: subjek ≥ 1/3 tinggi frame, label tidak menimpa objek/subtitle, subtitle di atas 300 px terbawah (safe zone Reels).
6. **Cek waktu baca**: `node core/render/readcheck.mjs $WS/<film> --size 1080x1920 --q ssaa=0.5 --step 0.08` → semua OK.
   Teks angka yang berjalan (live reading) laporkan dengan digit diganti `0` supaya dihitung satu teks.
7. **Build**: `sh $WS/<film>/build.sh` → events → frames → `mix.py` → `master.py` → `<film>.mp4`, `poster.jpg`, `subtitles_id.srt`.
   Render lambat di software WebGL: Low-poly ≈2,5 s/frame @ssaa1 (pakai 1,5), Brick ≈7 s/frame @ssaa1 (pakai 1,25),
   2 worker → 12–25 menit per film. Jalankan di background, kerjakan yang lain sambil menunggu.
8. **QA akhir**: ekstrak 6–7 frame jadi contact sheet; `ffmpeg -vf blackdetect` = 0; Whisper pada MP4 jadi
   (semua kalimat terbaca benar); master.py mencetak I ≈ −14 LUFS dan TP ≤ −1 dBTP. Isi `CREDITS`.

## Kit gaya

### Low-poly Island (`templates/lowpoly/`)
- Dunia: pulau hex (axial radius 4; jenis grass/sand/hill/rock), material `flatShading`, tanpa tekstur; air = `sea.js` (gelombang low-poly).
- Kamera **orthographic**, 3 shot dengan hard cut di ketukan (`SHOT_B`, `SHOT_C`), frustum asimetris `oy` untuk menaruh subjek di atas subtitle.
- Gerak khas: objek **pop/bounce** (`pop()` di timeline), splash ring saat menyentuh air, langit berpindah overcast → golden (`SKY` keyframes), jendela menyala di akhir.
- HUD: subtitle Quicksand tanpa kotak + ikon hex, label Josefin Sans yang huruf-hurufnya naik dari garis air (`LABELS`, `place()`).
- Musik: marimba (pulse) + kalimba (satu nada per tiang) + celesta (resolve); **tanpa piano/strings**; foley air + kayu + kaca.

### Brick Toy (`templates/brick/`)
- Set nyata: meja walnut + HDRI studio + teko/cangkir Poly Haven jauh di belakang (DOF), baseplate hijau 25×21 stud; `bricks.js` membuat bata/plate/round generik (tanpa logo LEGO).
- **Bata bergerak di 12 fps** (`s12(t)`), kamera di 24 fps. Bata terbang melengkung lalu *snap* (`fly()`), rumah "hop" lalu mendarat di tiang (`lift()`).
- Air = 5 lapis plate biru bening yang menumpuk per dua frame; riak bergerak seperti conveyor setelah `T.flow`.
- Kamera bola `[az, el, dist, tx, ty, tz]` per shot + `setViewOffset` 5 % ke bawah; DOF fokus ke subjek.
- HUD: subtitle Fredoka di pil gelap + ikon bata; label = tile cetak kecil yang pop di "twos".
- Musik: glockenspiel + music box + marimba bass; foley klik plastik per bata (`sfx.click/clack`), satu suara per frame meski 3 kolom snap bersamaan.

### Audio bersama (`shared/audio.py`)
Satu cue 120 bpm untuk semua gaya: Am7 pulse (air naik) → Fmaj7 (terendam) → hening → G + satu nada naik per tiang
(G4 C5 E5 G5) → C saat mendarat → F → G → C resolve; palet instrumen per gaya di `PALETTES`. `bus()` membuat suara
±10 dB di atas musik (ducking + dip 300 Hz–4 kHz), `water_bed()` mengikuti level air. Semua sintetis (tanpa sampel).
Untuk topik lain: ubah `score()` (akor/waktu) dan foley di `mix.py` tiap film dari `events.json`.

## Aturan yang wajib (dari DIRECTOR.md Lemo-Opuscar)
- Teks di layar tahan ≥ huruf/15 + 1,5 s; subtitle ≥ max(1,8 s; ucapan + 0,6 s); tidak ada kartu judul di film 10 s.
- −14 LUFS, true peak ≤ −1 dBTP, tanpa frame hitam; tanpa tanda tangan "LemoLab" di film.
- Deliverable per film: `<film>.mp4`, `poster.jpg`, `subtitles_id.srt`, `TREATMENT.md`, `CREDITS`, `build.sh`.
- Suara VoxCPM2: tulis di CREDITS "VoxCPM2, OpenBMB, Apache-2.0, suara sintetis"; penandaan konten AI mengikuti aturan platform.
- Suara edge-tts = layanan online Microsoft: tulis di CREDITS bahwa pemakaian ulangnya mengikuti ketentuan Microsoft.

Pelajaran teknis & jebakan yang sudah ketemu: `references/lessons.md`.
