#!/usr/bin/env python3
"""Final mux: video + voice + generated SFX (+ optional music, ducked) -> out/final.mp4

  python3 mix.py <projectDir> [--music bed.mp3] [--music-db -26] [--no-sfx]

SFX are synthesized (no licensing issues): a soft whoosh on every beat change and
a light "tick" on beats that set `"sfx": "pop"`. Loudness is normalized to -14 LUFS,
which is what Reels/TikTok target.
"""
import argparse, json, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000


def whoosh(d=0.45, seed=0):
    r = np.random.default_rng(seed)
    n = int(SR * d)
    x = r.standard_normal(n)
    # sweep a one-pole low-pass from dark to bright and back
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    cut = 0.02 + 0.25 * env
    y = np.zeros(n); acc = 0.0
    for i in range(n):
        acc += cut[i] * (x[i] - acc)
        y[i] = acc
    return y * env * 0.5


def pop(d=0.09):
    n = int(SR * d); t = np.arange(n) / SR
    f = 900 * np.exp(-t * 30) + 500
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45) * 0.35


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--music")
    ap.add_argument("--music-db", type=float, default=-24)
    ap.add_argument("--sfx-db", type=float, default=-20)
    ap.add_argument("--no-sfx", action="store_true")
    ap.add_argument("--out", default="out/final.mp4")
    a = ap.parse_args()
    proj = Path(a.project).resolve()
    story = json.loads((proj / "story.json").read_text())
    tim = json.loads((proj / "build" / "timings.json").read_text())
    total = tim["duration"]
    track = np.zeros(int(SR * (total + 1)))
    if not a.no_sfx:
        for i, (b, d) in enumerate(zip(tim["beats"], story["beats"])):
            kind = d.get("sfx", "whoosh" if i else None)
            if not kind:
                continue
            s = whoosh(seed=i) if kind == "whoosh" else pop()
            st = max(0, int(SR * (b["start"] - (0.25 if kind == "whoosh" else 0))))
            track[st:st + len(s)] += s[: len(track) - st]
    g = 10 ** (a.sfx_db / 20) / max(1e-6, np.abs(track).max() or 1)
    sfx = proj / "build" / "sfx.wav"
    with wave.open(str(sfx), "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(track * g, -1, 1) * 32767).astype(np.int16).tobytes())

    out = proj / a.out
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(proj / "build" / "video.mp4"), "-i", str(proj / "build" / "voice.wav"), "-i", str(sfx)]
    if a.music:
        cmd += ["-stream_loop", "-1", "-i", a.music]
        fc = (f"[1:a]aresample={SR},asplit=2[v][vk];[3:a]aresample={SR},volume={a.music_db}dB[m];"
              f"[m][vk]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[md];"
              f"[v][2:a][md]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
    else:
        fc = f"[1:a]aresample={SR}[v];[2:a]aresample={SR}[s];[v][s]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]"
    cmd += ["-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-ar", str(SR), "-shortest", "-movflags", "+faststart", str(out)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    print("final:", out)


if __name__ == "__main__":
    main()
