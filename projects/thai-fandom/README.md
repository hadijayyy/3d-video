# thai-fandom

Reel 9:16 gaya vinyl toy, suara VoxCPM2. Urutan build:

```bash
python vox.py                      # venv terpisah: voxcpm + torch 2.8 -> voice/*.wav (±12 menit di 4 core)
python3 voice.py && python3 ../../.claude/skills/3d-build-explainer/scripts/align.py . && python3 audio.py --mouth
node render.mjs stills             # build/sheet.jpg
node render.mjs render             # build/video.mp4 (--resume melanjutkan)
python3 audio.py                   # out/final.mp4
```
`engine.js` dan `sculpt.py` berasal dari skill vinyl-toy-3d-video, diperluas: banyak karakter, mulut bicara, caption, rambut baru.
Dependensi JS di `~/.cache/vinyl-toy`: jalankan `vt.mjs setup` dari skill itu, lalu tambah `world-atlas topojson-client @fontsource/kanit`.
