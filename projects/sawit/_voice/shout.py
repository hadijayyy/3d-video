"""Commentator's held "GOOOOOOL!": edge-tts can't hold a vowel, so stretch the steady vowel of l16 (phase vocoder, large FFT)
and lift its pitch gently toward the end. Run after tts_id.py; does nothing if l16 is already long (so it is safe to run twice)."""
import json, sys, numpy as np, soundfile as sf, librosa
P = 'wav/l16.wav'; y, sr = sf.read(P)
if len(y) / sr > 2.0: sys.exit(0)
f0, v, _ = librosa.pyin(y, fmin=80, fmax=500, sr=sr, frame_length=1024, hop_length=240)
r = librosa.feature.rms(y=y, frame_length=1024, hop_length=240)[0]
on = np.where((r > r.max() * .6) & v)[0]; a, b = int(on[0] * 240 + .06 * sr), int(on[-1] * 240 - .04 * sr)   # steady vowel
mid = librosa.effects.time_stretch(y[a:b], rate=.3, n_fft=4096, hop_length=512)
# slow upward bend over the held vowel (+0 → +2 semitones), then back — done in short overlapped blocks
blk, hop = 4096, 2048; out = np.zeros(len(mid) + blk); w = np.hanning(blk); norm = np.zeros_like(out)
for i in range(0, len(mid), hop):
    seg = mid[i:i + blk]; seg = np.pad(seg, (0, blk - len(seg)))
    u = i / len(mid); st = 2.0 * np.sin(np.pi * min(1, u * 1.15)) ** .7
    s = librosa.effects.pitch_shift(seg, sr=sr, n_steps=st, n_fft=1024)
    out[i:i + blk] += s * w; norm[i:i + blk] += w
mid = (out / np.maximum(norm, 1e-3))[:len(mid)]
x = int(.03 * sr); fi = np.linspace(0, 1, x)
mid[:x] = mid[:x] * fi + y[a:a + x] * (1 - fi)
tail = y[b:].copy(); tail[:x] = tail[:x] * fi + mid[-x:] * (1 - fi)
z = np.concatenate([y[:a], mid[:-x], tail]); z = z / np.abs(z).max() * np.abs(y).max()
sf.write(P, z, sr); d = json.load(open('wav/dur.json')); d['l16'] = round(len(z) / sr, 3); json.dump(d, open('wav/dur.json', 'w'), indent=1)
print('l16 held to', d['l16'], 's')
