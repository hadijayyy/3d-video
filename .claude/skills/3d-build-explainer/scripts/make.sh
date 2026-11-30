#!/usr/bin/env bash
# One-shot build: voice -> word timings -> stills (QA) -> render -> mix
#   bash make.sh <projectDir> [--draft]      (--draft = 15 fps, skips whisper)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
P="$(cd "$1" && pwd)"; shift || true
DRAFT=0; [[ "${1:-}" == "--draft" ]] && DRAFT=1
# three.js is resolved (or auto-installed to ~/.cache/3d-build-explainer) by render.mjs
python3 "$HERE/voice.py" "$P"
if [[ $DRAFT == 1 ]]; then python3 "$HERE/align.py" "$P" --no-whisper; else python3 "$HERE/align.py" "$P"; fi
node "$HERE/render.mjs" "$P" --stills
if [[ $DRAFT == 1 ]]; then node "$HERE/render.mjs" "$P" --fps 15; else node "$HERE/render.mjs" "$P" --fps 30; fi
python3 "$HERE/mix.py" "$P" ${MUSIC:+--music "$MUSIC"}
echo "done -> $P/out/final.mp4"
