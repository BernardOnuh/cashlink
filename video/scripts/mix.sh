#!/usr/bin/env bash
# Loudness-normalise to -14 LUFS, true peak -1 dB; video stream copied.
set -euo pipefail
cd "$(dirname "$0")/.."
IN=${1:-out/demo_raw.mp4}
OUT=${2:-out/Cashlink_Demo.mp4}
npx remotion ffmpeg -y -v error -i "$IN" -c:v copy -af "loudnorm=I=-14:TP=-1:LRA=11" -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$OUT"
echo "wrote $OUT"
