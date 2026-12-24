Narator = VoxCPM2 "suara 1" (lihat skill `lowpoly-brick-explainer`, bagian "Suara default"). Berkas wav tidak disimpan di git. `S` = folder `voice/` skill itu, `VOX` = folder kerja.
1. Narator: `python $S/vox_tts.py passages.json $VOX/br/n`. Percobaan yang dipakai: n1→1, n2→0, n3→1, n4→1, n5→1, n6→1, n7→2, n8→2.
2. Potong per kalimat: `python $S/vox_split.py $VOX/br/n/takes/n1_1.wav lines.json $VOX/br/cut/n1 --ids n1a,n1b,n1c,n1d` (n2–n8 sama caranya).
3. Klien & teman: `vox_tts.py clients.json $VOX/br/k`, dipakai ibuB percobaan 0 dan temanA percobaan 0.
4. Beo: `vox_tts.py beo.json $VOX/br/beo`, percobaan 5, lalu `VOX=… python beo.py`.
5. `VOX=… python rapikan.py` (jeda panjang dipendekin, level disamain) → `wav/` + `dur.json`.
6. `python jadwal.py` → `_shared/timeline.js`.
