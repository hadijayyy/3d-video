#!/usr/bin/env python3
"""Word timestamps for captions -> build/words.json

Transcribes each beat clip with Whisper (word_timestamps) and snaps the result
onto the *script* words, so captions always show your exact spelling, and
*starred* words are marked as keywords (boxed in yellow).

  python3 align.py <projectDir> [--model base] [--no-whisper]

--no-whisper (or if whisper isn't installed): distributes each beat's words
across its clip proportionally to word length. Good enough for drafts.
"""
import argparse, difflib, json, re, sys, wave
from pathlib import Path


def norm(w):
    return re.sub(r"[^\w]", "", w.lower())


def script_words(text):
    out = []
    for tok in re.sub(r"\s+", " ", text.replace("[", "").replace("]", "")).strip().split(" "):
        key = "*" in tok
        out.append({"w": tok.replace("*", ""), "key": key})
    # a *multi word phrase* -> every word inside is a key
    inside = False
    for tok, o in zip(text.split(), out):
        if tok.startswith("*"):
            inside = True
        if inside:
            o["key"] = True
        if tok.rstrip(".,!?;:…—").endswith("*"):
            inside = False
    return out


def clip_dur(p):
    with wave.open(str(p)) as w:
        return w.getnframes() / w.getframerate()


def proportional(words, d):
    lens = [max(2, len(w["w"])) + 1 for w in words]
    tot, t = sum(lens), 0.0
    for w, l in zip(words, lens):
        w["s"], w["e"] = t * d / tot, (t + l * 0.92) * d / tot
        t += l


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--model", default=None)
    ap.add_argument("--no-whisper", action="store_true")
    a = ap.parse_args()
    proj = Path(a.project).resolve()
    story = json.loads((proj / "story.json").read_text())
    tim = json.loads((proj / "build" / "timings.json").read_text())
    lang = story.get("lang", "en")

    model = None
    if not a.no_whisper:
        try:
            import whisper  # openai-whisper
            name = a.model or story.get("whisperModel") or "base"
            model = whisper.load_model(name)
        except Exception as e:  # noqa
            print(f"whisper unavailable ({e}); using proportional timing", file=sys.stderr)

    allw = []
    for i, (b, bt) in enumerate(zip(story["beats"], tim["beats"])):
        clip = proj / "build" / "audio" / f"{i:02d}_{b['id']}.wav"
        sw = script_words(b["text"])
        d = clip_dur(clip)
        proportional(sw, d)  # baseline
        if model is not None:
            A = [norm(w["w"]) for w in sw]
            best = None
            # plain pass first; the script-as-prompt pass sometimes makes Whisper skip the clip, so keep the better one
            for prompt in (None, re.sub(r"[*\[\]]", "", b["text"])):
                r = model.transcribe(str(clip), language=lang, word_timestamps=True, fp16=False, initial_prompt=prompt)
                cand = [w for s in r["segments"] for w in s.get("words", [])]
                sm0 = difflib.SequenceMatcher(a=A, b=[norm(w["word"]) for w in cand], autojunk=False)
                score = sum(blk.size for blk in sm0.get_matching_blocks())
                if best is None or score > best[0]:
                    best = (score, cand, sm0)
                if score >= 0.8 * len(A):
                    break
            _, hw, sm = best
            matched = [False] * len(sw)
            for blk in sm.get_matching_blocks():
                for k in range(blk.size):
                    sw[blk.a + k]["s"], sw[blk.a + k]["e"] = hw[blk.b + k]["start"], hw[blk.b + k]["end"]
                    matched[blk.a + k] = True
            # interpolate unmatched runs between matched neighbours
            j = 0
            while j < len(sw):
                if matched[j]:
                    j += 1; continue
                k = j
                while k < len(sw) and not matched[k]:
                    k += 1
                t0 = sw[j - 1]["e"] if j > 0 else 0.0
                t1 = sw[k]["s"] if k < len(sw) else d
                n = k - j
                for m in range(n):
                    sw[j + m]["s"] = t0 + (t1 - t0) * m / n
                    sw[j + m]["e"] = t0 + (t1 - t0) * (m + 0.9) / n
                j = k
            print(f"{b['id']}: matched {sum(matched)}/{len(sw)} words")
        for w in sw:
            allw.append({"w": w["w"], "key": w["key"], "beat": i,
                         "s": round(bt["start"] + w["s"], 3), "e": round(bt["start"] + w["e"], 3)})
    # monotonic safety
    for k in range(1, len(allw)):
        allw[k]["s"] = max(allw[k]["s"], allw[k - 1]["s"] + 0.02)
        allw[k]["e"] = max(allw[k]["e"], allw[k]["s"] + 0.05)
    (proj / "build" / "words.json").write_text(json.dumps(allw, ensure_ascii=False, indent=0))
    print(f"{len(allw)} words -> build/words.json")


if __name__ == "__main__":
    main()
