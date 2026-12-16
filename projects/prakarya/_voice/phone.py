"""Mak's last line comes through a phone: telephone band, light saturation. Run after tts_id.py; keeps the clean take as
wav/l14_clean.wav so running it twice is safe."""
import os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
P, CLEAN = 'wav/l14.wav', 'wav/l14_clean.wav'
if not os.path.exists(CLEAN): os.replace(P, CLEAN)
y, sr = sf.read(CLEAN)
y = sosfilt(butter(4, [280, 3800], 'band', fs=sr, output='sos'), y)
y = np.tanh(y / np.abs(y).max() * 1.4)
sf.write(P, y / np.abs(y).max() * .9, sr)
print('l14 phone')
