#!/bin/sh
# One command rebuilds this film: sh build.sh   (LIB = the Lemo-Opuscar library checkout with its .venv and node_modules)
# Voice (made once) → picture events → frames → mix → master + mux → poster + subtitles.
# Without a GPU (this was built on SwiftShader) set LEMO_ANGLE=swiftshader; PLAYWRIGHT_CHROME may point at a headless Chromium.
set -e
LIB=${LIB:-/home/user/lemomo-ai/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(dirname "$HERE"); PY="$LIB/.venv/bin/python"; NAME=$(basename "$HERE")
export LIB
[ -f "$ROOT/_voice/wav/l18_clean.wav" ] || (cd "$ROOT/_voice" && "$PY" tts_id.py lines.json wav --voice id-ID-ArdiNeural --rate +9% --pitch=-3Hz && "$PY" whisper.py)   # the cashier has her own voice in lines.json; whisper.py makes the hoarse whisper
cp "$ROOT/_shared/timeline.js" "$HERE/timeline.js"
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
[ -n "$SKIP_FRAMES" ] || node core/render/video.mjs "$HERE" --fps 24 --workers ${WORKERS:-4} --size 1080x1920 --q 'ssaa=1.5' --out "$HERE/out/video.mp4"
cd "$HERE"
"$PY" mix.py
"$PY" ../_shared/master.py out/video.mp4 out/mix.wav "$NAME.mp4"
ffmpeg -y -loglevel error -ss 77.4 -i "$NAME.mp4" -frames:v 1 -q:v 2 poster.jpg
"$PY" "$ROOT/_shared/make_srt.py" timeline.js subtitles_id.srt
echo "done: $HERE/$NAME.mp4"
