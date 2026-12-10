# Sampel suara narator cowok (Bahasa Indonesia)

Semua sampel membaca kalimat yang sama, dibuat dengan Pocket TTS Indonesian (CC-BY-4.0) yang meniru suara dari rekaman contoh, tempo 0.88.

| # | File | Karakter | Pitch | Rekaman contoh (di `../voices/`) |
|---|------|----------|-------|----------------------------------|
| 1 | suara-1-sekarang-di-video.mp3 | yang dipakai di video sekarang | ~111 Hz | narrator_cv_id_22918082.wav (Common Voice, CC0) |
| 2 | suara-2-berat-dalam.mp3 | berat, gaya pembaca berita | ~96 Hz | narrator_cv_id_19961910.wav (Common Voice, CC0) |
| 3 | suara-3-berat-santai.mp3 | berat, lebih santai | ~99 Hz | narrator_fleurs_1329248240609642904.wav (Google FLEURS, CC-BY-4.0) |
| 4 | suara-4-sedang-jernih.mp3 | sedang, jernih | ~112 Hz | narrator_fleurs_6356419149660696247.wav (Google FLEURS, CC-BY-4.0) |
| 5 | suara-5-tinggi-semangat.mp3 | lebih tinggi, energik ala komentator | ~143 Hz | narrator_fleurs_16707101961221361898.wav (Google FLEURS, CC-BY-4.0) |

Ganti suara video: `python3 gen_voice.py voices/<file>.wav --tempo 0.82 --tries 4`, lalu jalankan voice.py → align.py → render → audio.py.
