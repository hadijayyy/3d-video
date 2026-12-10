#!/usr/bin/env python3
"""Voiceover per beat -> build/voice.wav + build/timings.json

One audio clip per beat is the trick that keeps visuals in sync: every beat's
animation starts exactly when its sentence starts.

  python3 voice.py <projectDir> [--engine piper|edge|elevenlabs|files] [--gap 0.12]

story.json "voice" block (all optional):
  {"engine": "piper", "model": "/path/id_ID-news_tts-medium.onnx", "lengthScale": 0.85}
  {"engine": "edge", "voice": "id-ID-ArdiNeural", "rate": "+12%"}            # needs `pip install edge-tts`
  {"engine": "elevenlabs", "voiceId": "...", "modelId": "eleven_multilingual_v2"}  # env ELEVENLABS_API_KEY
  {"engine": "pocket", "prompt": "voices/x.wav", "tempo": 0.82, "tries": 3}   # DEFAULT: male Indonesian narrator
      # Pocket TTS Indonesian (CC-BY-4.0) cloned from <skill>/voices/narrator-cowok-id.wav (Common Voice, CC0).
      # `pip install pocket-tts`; best of `tries` takes by Whisper match. No speed knob -> tempo (atempo) slows it.
  {"engine": "files"}   # you recorded voice/<beat-id>.wav (or .mp3/.m4a) yourself — best for a personal brand

Per beat, "say" (optional) replaces "text" for TTS only — spell out English terms the voice
mispronounces ("Bitcoin" -> "bitkoin", "NSA" -> "en es a"); captions still show "text".
"""
import argparse, difflib, json, os, re, subprocess, sys, tempfile, wave
from pathlib import Path

SR = 24000
SKILL = Path(__file__).resolve().parent.parent
POCKET_CFG = "hf://anak10thn/pocket-tts-indonesian/indonesian_6l.yaml@17257664e384561c957b02ac92edd1a24807f0e5"
POCKET_DEFAULTS = {"tempo": 0.82, "trimDb": -40, "filter": "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11"}
_asr = []


def asr_score(wav, ref):
    """0..1 match between what Whisper hears and the script (None if whisper isn't installed)."""
    try:
        if not _asr:
            import warnings, whisper
            warnings.filterwarnings("ignore")
            _asr.append(whisper.load_model(os.environ.get("VOICE_ASR_MODEL", "small")))
    except ImportError:
        return None
    norm = lambda x: re.sub(r"[^a-z0-9 ]", " ", x.lower().replace("-", " ")).split()
    heard = _asr[0].transcribe(str(wav), language="id")["text"]
    return difflib.SequenceMatcher(None, norm(heard), norm(ref)).ratio()


def clean(text):
    return re.sub(r"\s+", " ", re.sub(r"[*\[\]]", "", text)).strip()


def sh(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode:
        sys.exit(f"command failed: {' '.join(map(str, cmd))}\n{r.stderr[-2000:]}")
    return r.stdout


def to_wav(src, dst, trim=True, pre=None, thr=-45):
    """normalize any audio to mono 24k wav (optional cleanup filter first), trimming leading/trailing silence.
    start_duration ignores short noise blips (mouth clicks, phone handling) before the first word."""
    tr = f"silenceremove=start_periods=1:start_duration=0.12:start_threshold={thr}dB:start_silence=0.04,areverse," \
         f"silenceremove=start_periods=1:start_duration=0.12:start_threshold={thr}dB:start_silence=0.08,areverse"
    af = ",".join(x for x in (pre, tr if trim else None) if x) or "anull"
    sh(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", af, "-ac", "1", "-ar", str(SR), str(dst)])


def dur(path):
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def synth(engine, text, out, cfg, beat, proj):
    tmp = Path(tempfile.mkdtemp())
    if engine == "piper":
        model = cfg.get("model") or os.environ.get("PIPER_MODEL")
        if not model:
            sys.exit("piper: set voice.model in story.json or PIPER_MODEL (an .onnx voice from huggingface.co/rhasspy/piper-voices)")
        model = str((proj / model).resolve()) if not os.path.isabs(model) else model
        raw = tmp / "raw.wav"
        subprocess.run([sys.executable, "-m", "piper", "-m", model, "-f", str(raw),
                        "--length-scale", str(cfg.get("lengthScale", 0.9))], input=text, text=True, check=True, capture_output=True)
    elif engine == "edge":
        raw = tmp / "raw.mp3"
        sh(["edge-tts", "--voice", cfg.get("voice", "id-ID-ArdiNeural"), f"--rate={cfg.get('rate', '+10%')}",
            "--text", text, "--write-media", str(raw)])
    elif engine == "elevenlabs":
        key = os.environ.get("ELEVENLABS_API_KEY")
        if not key:
            sys.exit("elevenlabs: export ELEVENLABS_API_KEY first")
        raw = tmp / "raw.mp3"
        body = json.dumps({"text": text, "model_id": cfg.get("modelId", "eleven_multilingual_v2"),
                           "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.3}})
        sh(["curl", "-sS", "-f", "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voiceId']}",
            "-H", f"xi-api-key: {key}", "-H", "content-type: application/json", "--data-binary", body, "-o", str(raw)])
    elif engine == "pocket":
        prompt = cfg.get("prompt") or str(SKILL / "voices" / "narrator-cowok-id.wav")
        prompt = prompt if os.path.isabs(prompt) else str((proj / prompt) if (proj / prompt).exists() else SKILL / prompt)
        # the model drops/garbles "!" and "..." -> plain punctuation; quotes confuse it too
        t = re.sub(r"\s+", " ", re.sub(r"[\"“”]", "", text).replace("...", ",").replace("!", ".")).strip(" ,")
        best = None
        for k in range(int(cfg.get("tries", 3))):
            raw = tmp / f"raw{k}.wav"
            sh(["pocket-tts", "generate", "-q", "--config", cfg.get("config", POCKET_CFG), "--voice", prompt,
                "--text", t, "--eos-threshold", str(cfg.get("eos", -6.0)), "--output-path", str(raw)])
            sc = asr_score(raw, t)
            if sc is None:
                best = (0, raw); break
            if not best or sc > best[0]:
                best = (sc, raw)
            if sc > 0.93:
                break
        raw = best[1]
        print(f"    take match {best[0]:.2f}")
    elif engine == "files":
        cands = [proj / "voice" / f"{beat['id']}{ext}" for ext in (".wav", ".mp3", ".m4a", ".ogg")]
        raw = next((c for c in cands if c.exists()), None)
        if not raw:
            sys.exit(f"files: record voice/{beat['id']}.wav (read: \"{text}\")")
    else:
        sys.exit("unknown engine " + engine)
    # optional cleanup filter (e.g. phone recordings: "highpass=f=80,afftdn=nf=-28") runs before trimming
    to_wav(raw, out, pre=cfg.get("filter"), thr=cfg.get("trimDb", -45))
    af = []
    tempo = float(cfg.get("tempo", 1.0))
    if abs(tempo - 1) > 1e-3:
        af.append(f"atempo={tempo}")
    if af:
        t2 = out.with_suffix(".t.wav")
        sh(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-af", ",".join(af), str(t2)])
        t2.replace(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--engine")
    ap.add_argument("--gap", type=float, default=None, help="silence between beats (s)")
    ap.add_argument("--only", help="re-synthesize only these beat ids (comma list)")
    a = ap.parse_args()
    proj = Path(a.project).resolve()
    story = json.loads((proj / "story.json").read_text())
    cfg = story.get("voice", {})
    engine = a.engine or cfg.get("engine", "pocket")
    if engine == "pocket":
        cfg = {**POCKET_DEFAULTS, **cfg}
    gap = a.gap if a.gap is not None else story.get("gap", 0.12)
    lead, tail = story.get("leadIn", 0.15), story.get("tail", 1.0)
    bdir = proj / "build" / "audio"
    bdir.mkdir(parents=True, exist_ok=True)
    only = set(a.only.split(",")) if a.only else None

    clips = []
    for i, b in enumerate(story["beats"]):
        out = bdir / f"{i:02d}_{b['id']}.wav"
        if only is None or b["id"] in only or not out.exists():
            spoken = clean(b.get("say") or b["text"])  # "say" = pronunciation override (captions keep "text")
            print(f"[{engine}] {b['id']}: {spoken}")
            synth(engine, spoken, out, cfg, b, proj)
        clips.append(out)

    # concat: lead-in, clip, gap, clip, ... tail
    lst = proj / "build" / "concat.txt"
    sil = bdir / "_gap.wav"
    sh(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", str(gap), str(sil)])
    leadf = bdir / "_lead.wav"; tailf = bdir / "_tail.wav"
    sh(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", str(lead), str(leadf)])
    sh(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", str(tail), str(tailf)])
    t = lead
    beats = []
    parts = [leadf]
    for i, (b, c) in enumerate(zip(story["beats"], clips)):
        d = dur(c)
        extra = float(b.get("hold", 0))  # extra silent seconds after this beat (let a visual breathe)
        beats.append({"id": b["id"], "start": round(t, 3), "audioEnd": round(t + d, 3)})
        parts.append(c)
        g = gap + extra
        if extra:
            ex = bdir / f"_hold{i}.wav"
            sh(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", str(g), str(ex)])
            parts.append(ex)
        elif i < len(clips) - 1:
            parts.append(sil)
        t += d + (g if (extra or i < len(clips) - 1) else 0)
    parts.append(tailf)
    total = t + tail
    for i, b in enumerate(beats):
        b["end"] = beats[i + 1]["start"] if i + 1 < len(beats) else round(total, 3)
    lst.write_text("".join(f"file '{p}'\n" for p in parts))
    sh(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "pcm_s16le", str(proj / "build" / "voice.wav")])
    (proj / "build" / "timings.json").write_text(json.dumps({"duration": round(total, 3), "beats": beats}, indent=1))
    print(f"voice.wav {total:.1f}s, {len(beats)} beats -> build/timings.json")


if __name__ == "__main__":
    main()
