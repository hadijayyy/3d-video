"""Master + mux for ffmpeg 6.1 (the library's mux.sh needs ffmpeg 7):
  python master.py <video.mp4> <mix.wav> <out.mp4>
1. measure the mix's integrated loudness with ffmpeg's ebur128 filter;
2. gain to −14 LUFS, then a 4× oversampled look-ahead limiter so the true peak stays ≤ −1.5 dBTP; repeat once so the
   limiter's loss is made up (target ±0.5 LU);
3. mux: picture copied untouched (no grain), audio AAC 192 kb/s 48 kHz, padded/cut to the picture's exact length;
4. measure the finished file (I, true peak) and lower the ceiling and re-encode if AAC pushed the true peak above −1 dBTP."""
import os, re, sys, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

def ebur(path, stream_args=()):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, *stream_args, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    s = r.stderr[r.stderr.rfind('Summary:'):]
    I = float(re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', s).group(1)); tp = float(re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', s).group(1))
    lra = float(re.search(r'LRA:\s+(-?[\d.]+) LU', s).group(1))
    return I, tp, lra

def tp_limit(x, sr, ceil_db):
    """true-peak limiter: the gain is computed from the 4× oversampled peak envelope, applied (smoothed, 5 ms look-ahead) at the base rate"""
    ceil = 10 ** (ceil_db / 20); look = int(.005 * sr)
    up = np.stack([resample_poly(x[:, c], 4, 1) for c in range(x.shape[1])], 1)
    pk = np.abs(up).max(1).reshape(-1, 4).max(1)[:len(x)]
    pk = np.pad(pk, (0, len(x) - len(pk)))
    m = maximum_filter1d(pk, 2 * look + 1)
    g = np.minimum(1, ceil / np.maximum(m, 1e-9))
    g = uniform_filter1d(g, look)
    g = np.minimum(g, uniform_filter1d(np.minimum(1, ceil / np.maximum(m, 1e-9)), 1))
    return x * g[:, None]

def main(video, mix, out):
    x, sr = sf.read(mix, always_2d=True)
    tmpw = out + '.master.wav'
    vdur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout)
    ceil = -1.5
    I0, _, _ = ebur(mix)
    y = x * 10 ** ((-14 - I0) / 20)
    for it in range(3):
        z = tp_limit(y, sr, ceil)
        sf.write(tmpw, z.astype(np.float32), sr, subtype='FLOAT')
        I, tp, _ = ebur(tmpw)
        if abs(I + 14) <= .3: break
        y = y * 10 ** ((-14 - I) / 20)
    for attempt in range(3):
        tmpv = out + '.tmp.mp4'
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', video, '-i', tmpw, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
                        '-af', f'apad,atrim=0:{vdur:.3f}', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', f'{vdur:.3f}', '-movflags', '+faststart', tmpv], check=True)
        I, tp, lra = ebur(tmpv, ('-map', '0:a'))
        if tp <= -1.0: break
        ceil -= .5; z = tp_limit(y, sr, ceil); sf.write(tmpw, z.astype(np.float32), sr, subtype='FLOAT')
    os.replace(tmpv, out); os.remove(tmpw)
    print(f'{out}: I {I:.1f} LUFS, true peak {tp:.1f} dBTP, LRA {lra:.1f} LU, duration {vdur:.3f} s', '' if abs(I + 14) <= 1 and tp <= -1 else '  !! OFF TARGET')

if __name__ == '__main__':
    main(*sys.argv[1:4])
