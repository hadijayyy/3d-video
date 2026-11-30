#!/usr/bin/env python3
"""Split ONE long voice recording into per-beat clips (voice/<beat-id>.wav)
so the "files" voice engine can use it.

  python3 split_voice.py <projectDir> <recording.m4a> [--model small] [--lang id]

How: Whisper word timestamps -> match each beat's text to the transcript
(difflib on normalized words) -> cut at the middle of the nearest silence
(ffmpeg silencedetect) before each beat's first word. Prints the cut table so
you can sanity-check; override any cut with "cutAt": <seconds> on a beat.
Tip: write beat boundaries where the speaker actually pauses.
"""
import argparse, difflib, json, re, subprocess, sys
from pathlib import Path


def norm(w):
    return re.sub(r"[^\w]", "", w.lower())


def silences(path, noise="-38dB", d=0.1):
    r = subprocess.run(["ffmpeg", "-i", str(path), "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-"],
                       capture_output=True, text=True)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(st, en))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project"); ap.add_argument("recording")
    ap.add_argument("--model", default="small"); ap.add_argument("--lang")
    ap.add_argument("--window", type=float, default=1.2, help="max distance (s) from a beat start to a usable silence")
    a = ap.parse_args()
    proj = Path(a.project).resolve()
    story = json.loads((proj / "story.json").read_text())
    lang = a.lang or story.get("lang", "en")
    vdir = proj / "voice"; vdir.mkdir(exist_ok=True)
    wav = vdir / "_full.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.recording, "-ac", "1", "-ar", "48000", str(wav)], check=True)
    total = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)],
                                 capture_output=True, text=True).stdout)

    import whisper
    m = whisper.load_model(a.model)
    r = m.transcribe(str(wav), language=lang, word_timestamps=True, fp16=False)
    hw = [w for s in r["segments"] for w in s.get("words", [])]
    sil = silences(wav)

    # script words with beat index
    sw, owner = [], []
    for i, b in enumerate(story["beats"]):
        for tok in re.sub(r"[*\[\]]", "", b["text"]).split():
            sw.append(norm(tok)); owner.append(i)
    sm = difflib.SequenceMatcher(a=sw, b=[norm(w["word"]) for w in hw], autojunk=False)
    t_of = {}
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            t_of[blk.a + k] = hw[blk.b + k]["start"]

    first_t = []
    for i in range(len(story["beats"])):
        idx = [k for k, o in enumerate(owner) if o == i]
        ts = [t_of[k] - 0.05 * j for j, k in enumerate(idx[:4]) if k in t_of]  # first matched word, nudged back
        first_t.append(min(ts) if ts else None)

    speech0 = first_t[0] if first_t[0] is not None else (sil[0][1] if sil and sil[0][0] < 0.05 else 0.0)
    cuts = [max(0.0, speech0 - 0.3)]  # drop dead air before the hook
    for i in range(1, len(story["beats"])):
        b = story["beats"][i]
        if "cutAt" in b:
            cuts.append(float(b["cutAt"])); continue
        t = first_t[i] if first_t[i] is not None else cuts[-1] + 2
        near = [s for s in sil if abs((s[0] + s[1]) / 2 - t) <= a.window and (s[0] + s[1]) / 2 > cuts[-1] + 0.3]
        if near:
            s = min(near, key=lambda s: abs((s[0] + s[1]) / 2 - t) - 0.3 * min(0.6, s[1] - s[0]))
            cuts.append((s[0] + s[1]) / 2)
        else:
            cuts.append(t)
            print(f"  ! no silence near beat '{b['id']}' (t={t:.2f}); cutting on word start", file=sys.stderr)
    cuts.append(total)

    print(f"{'beat':<12}{'from':>8}{'to':>8}  text")
    for i, b in enumerate(story["beats"]):
        s, e = cuts[i], cuts[i + 1]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-ss", f"{s:.3f}", "-to", f"{e:.3f}", str(vdir / f"{b['id']}.wav")], check=True)
        print(f"{b['id']:<12}{s:8.2f}{e:8.2f}  {re.sub(r'[*]', '', b['text'])[:60]}")
    (vdir / "_cuts.json").write_text(json.dumps({"cuts": cuts, "transcript": r["text"]}, ensure_ascii=False, indent=1))
    print(f"-> {len(story['beats'])} clips in {vdir}. Next: voice.py (engine \"files\")")


if __name__ == "__main__":
    main()
