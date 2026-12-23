"""timeline.js LINES (cue [t0, t1] + text) → subtitles_<lang>.srt.   python make_srt.py timeline.js subtitles_id.srt"""
import re, sys
src = open(sys.argv[1], encoding='utf-8').read()
cues = [(a, b, c or d) for a, b, c, d in re.findall(r"""cue:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]\s*,\s*text:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")""", src)]
if not cues: sys.exit('no LINES with cue/text found in ' + sys.argv[1])
ts = lambda s: f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{int(s % 60):02d},{round(s % 1 * 1000):03d}'
with open(sys.argv[2], 'w', encoding='utf-8') as f:
    for i, (a, b, text) in enumerate(cues, 1): f.write(f'{i}\n{ts(float(a))} --> {ts(float(b))}\n{text}\n\n')
print(sys.argv[2], len(cues), 'cues')
