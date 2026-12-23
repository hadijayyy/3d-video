Suara = VoxCPM2 "suara 1" (lihat skill `lowpoly-brick-explainer`, bagian "Suara default"). Berkas wav tidak disimpan di git.
1. d1a–d2b dan d4a–d4c dipotong dari `suara-1.wav` (rekaman acuan memang berisi kalimat ini):
   `python vox_split.py suara-1.wav lines.json wav --ids d1a,d1b,d2a,d2b,d4a,d4b,d4c`
2. d3, d5a–d5c, d6: `vox_tts.py passages.json pass`, ambil p1 percobaan 2, lalu
   `python vox_split.py pass/takes/p1_2.wav lines.json wav --ids d3,d5a,d5b,d5c,d6`
3. d7a, d7b (teriakan): `vox_tts.py lines.json wav --only d7a,d7b`, percobaan 0 dan 7.
