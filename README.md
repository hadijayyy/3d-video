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
