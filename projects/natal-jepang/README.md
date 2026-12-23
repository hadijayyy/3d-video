# natal-jepang

Reel 9:16 gaya vinyl toy: kenapa orang Jepang makan ayam goreng tiap Natal. Suara VoxCPM2. Urutan build:

```bash
python vox.py --seed 2 --pitch 105,145   # venv terpisah: voxcpm + torch 2.8 -> voice/*.wav
python3 voice.py && python3 ../../.claude/skills/3d-build-explainer/scripts/align.py . && python3 tighten.py && python3 audio.py --mouth
node render.mjs stills             # build/sheet.jpg
node render.mjs render             # build/video.mp4 (--resume melanjutkan)
python3 audio.py                   # out/final.mp4
```
`engine.js`, `sculpt.py`, dan karakter bersama (host, chef, fan1-4) dipakai dari `../thai-fandom`; karakter lokal ada di `characters/`.
Dependensi JS di `~/.cache/vinyl-toy`: sama seperti thai-fandom, ditambah `@fontsource/dela-gothic-one`.
