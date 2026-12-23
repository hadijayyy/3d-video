#!/bin/sh
# Scaffold a film:  sh new.sh <lowpoly|brick> <workspace-dir> <film-name>
#   <workspace>/_shared   timeline.js (story timing, shared by every film of the workspace), audio.py, master.py, make_srt.py
#   <workspace>/_voice    vox_tts.py + suara-1.wav (house voice), tts_id.py (fallback), lines.json (narration, made once, shared)
#   <workspace>/<film>    the style template: index.html, main.js, post.js (+ sea.js | bricks.js), mix.py, build.sh, CREDITS
# Existing files are never overwritten.
set -e
STYLE="$1"; WS="$2"; NAME="$3"
[ -n "$STYLE" ] && [ -n "$WS" ] && [ -n "$NAME" ] || { echo "usage: sh new.sh <lowpoly|brick> <workspace-dir> <film-name>"; exit 1; }
SK=$(cd "$(dirname "$0")/.." && pwd)
[ -d "$SK/templates/$STYLE" ] || { echo "unknown style '$STYLE' (lowpoly | brick)"; exit 1; }
mkdir -p "$WS/_shared" "$WS/_voice" "$WS/$NAME"
cpn() { [ -e "$2" ] || cp -r "$1" "$2"; }
for f in audio.py master.py timeline.js; do cpn "$SK/shared/$f" "$WS/_shared/$f"; done
cpn "$SK/scripts/make_srt.py" "$WS/_shared/make_srt.py"
for f in vox_tts.py vox_split.py suara-1.wav tts_id.py; do cpn "$SK/voice/$f" "$WS/_voice/$f"; done   # house voice (VoxCPM2) + edge-tts fallback
cpn "$SK/examples/rumah-panggung/lines.json" "$WS/_voice/lines.json"
for f in "$SK/templates/$STYLE"/*; do cpn "$f" "$WS/$NAME/$(basename "$f")"; done
cpn "$WS/_shared/timeline.js" "$WS/$NAME/timeline.js"
chmod +x "$WS/$NAME/build.sh"
echo "scaffolded $WS/$NAME ($STYLE). Next: edit _voice/lines.json → make the voice → set _shared/timeline.js → rewrite the scene in $NAME/main.js"
