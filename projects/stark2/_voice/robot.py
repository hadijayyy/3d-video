"""The chatbot's line (l10) sounds like a cheap customer-service bot: phone band, a light ring modulator, sample-rate
and bit reduction. Run after tts_id.py; it keeps the clean take as wav/l10_clean.wav so running it twice is safe."""
import os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
P, CLEAN = "wav/l10.wav", "wav/l10_clean.wav"
if not os.path.exists(CLEAN): os.replace(P, CLEAN)
y, sr = sf.read(CLEAN)
t = np.arange(len(y)) / sr
y = sosfilt(butter(4, [380, 3600], 'band', fs=sr, output='sos'), y)
y = .85 * y + .15 * y * np.sin(2 * np.pi * 70 * t)                  # metallic edge
k = 2; y = np.repeat(y[::k], k)[:len(t)]                              # 8 kHz-ish sample-and-hold
q = 2 ** 7; y = np.round(y / np.abs(y).max() * q) / q                 # 7-bit steps
y = sosfilt(butter(2, 5000, 'low', fs=sr, output='sos'), y)
sf.write(P, y / np.abs(y).max() * .9, sr)
print('l10 robotised')
