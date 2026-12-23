#!/bin/sh
# Install VoxCPM2 (Apache-2.0, 2B, 48 kHz, CPU is fine) once per machine: sh vox_setup.sh [dir]   → dir/venv + dir/model (about 6.5 GB)
set -e
D=${1:-$HOME/voxcpm2}; mkdir -p "$D/model"; cd "$D"
[ -f /root/.ccr/ca-bundle.crt ] && export REQUESTS_CA_BUNDLE=/root/.ccr/ca-bundle.crt SSL_CERT_FILE=/root/.ccr/ca-bundle.crt
[ -d venv ] || python3 -m venv venv
venv/bin/pip install -q torch torchaudio --index-url https://download.pytorch.org/whl/cpu
venv/bin/pip install -q "transformers>=4.36.2,<5" einops inflect addict wetext huggingface-hub pydantic tqdm simplejson sortedcontainers soundfile librosa safetensors argbind faster-whisper
venv/bin/pip install -q --no-deps voxcpm          # its full dependency list pulls gradio, funasr… which generation does not need
venv/bin/hf download openbmb/VoxCPM2 --local-dir model > /dev/null
echo "ready: $D/venv/bin/python vox_tts.py lines.json wav   (VOX=$D)"
