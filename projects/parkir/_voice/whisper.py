"""The attendant's line as a hoarse whisper: LPC-vocode the clean take with breath noise, keep a thread of the voiced
signal for intelligibility. Clean take is kept as wav/l18_clean.wav, so running it twice is safe."""
import os, numpy as np, soundfile as sf, librosa
from scipy.signal import lfilter, butter, sosfilt
P, C = 'wav/l18.wav', 'wav/l18_clean.wav'
if not os.path.exists(C): os.replace(P, C)
y, sr = sf.read(C); y = y / np.abs(y).max()
n, hop = 720, 180; win = np.hanning(n); rng = np.random.default_rng(3); out = np.zeros(len(y) + n); src = rng.standard_normal(len(y) + n)
pre = np.append(y[0], y[1:] - .9 * y[:-1])
for i in range(0, len(y) - n, hop):
    f = pre[i:i+n] * win; e = np.sqrt((f ** 2).mean())
    if e < 1e-3: continue
    a = librosa.lpc(f + 1e-6 * rng.standard_normal(n), order=26)
    s = lfilter([1], a, src[i:i+n] * win); out[i:i+n] += s / (np.sqrt((s ** 2).mean()) + 1e-9) * e * win
w = lfilter([1], [1, -.55], out[:len(y)]); w = sosfilt(butter(2, 180, 'high', fs=sr, output='sos'), w); w /= np.abs(w).max()
z = np.tanh(1.3 * (w * .75 + y * .42)); sf.write(P, z / np.abs(z).max() * .9, sr); print('l18 whisper', len(y) / sr)
