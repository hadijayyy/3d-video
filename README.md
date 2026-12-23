# 3d-video

Pabrik video Reels/TikTok bergaya **3D cutaway "how it's built"**: low-poly, voiceover,
caption kata-per-kata, HUD MASALAH → SOLUSI → HASIL.

Semua ada di skill Claude Code: [`.claude/skills/3d-build-explainer`](.claude/skills/3d-build-explainer/SKILL.md)

- `references/analysis.md` — bedah 3 video referensi (kenapa viral, struktur, grammar visual, transkrip)
- `references/script-formula.md` — formula naskah, aturan, bank topik, template caption
- `references/scene-cookbook.md` — API engine + pola animasi + checklist QA
- `engine/` — engine Three.js (HUD, caption, label, panah, kamera)
- `scripts/` — `voice.py` (TTS) → `align.py` (Whisper) → `render.mjs` (Playwright→MP4) → `mix.py` (audio)
- `examples/bata-selang-seling/` — contoh lengkap: "Kenapa bata disusun selang-seling"

Pakai: buka Claude Code di repo ini lalu minta, misalnya,
"bikin video 3D explainer: kenapa rumah panggung tahan banjir".

Manual:
```bash
cd .claude/skills/3d-build-explainer && npm install
bash scripts/make.sh examples/bata-selang-seling     # -> examples/bata-selang-seling/out/final.mp4
```

## Skill kedua: Low-poly / Brick Toy explainer

[`.claude/skills/lowpoly-brick-explainer`](.claude/skills/lowpoly-brick-explainer/SKILL.md) (paket: `lowpoly-brick-explainer.skill`)
— explainer 9:16 pendek (±11 s, narasi Indonesia) dalam dua gaya Lemo-Opuscar: **Low-poly Island** dan **Brick Toy**.
Naskah 4 kalimat → VoxCPM2 "suara 1" (edge-tts cadangan) + cek Whisper → timeline bersama → scene Three.js → musik & foley sintetis → master −14 LUFS.
Sumber empat film sample "Rumah Panggung" (Low-poly, Brick, Mechanism, Cutaway) ada di `lemo-samples/`.

Pakai: minta misalnya "bikin video gaya low poly / brick toy: kenapa genteng dipasang miring".
Manual: `sh .claude/skills/lowpoly-brick-explainer/scripts/new.sh lowpoly projects/<topik> <topik>-lowpoly`
lalu ikuti langkah di SKILL.md.
