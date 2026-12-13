#!/bin/sh
# Contact sheets of a clip, to look it over without playing it.
#   ./review.sh out/papercap-demo.mp4 [seconds-between-frames] [out-dir]
set -e
clip="$1"; step="${2:-5}"; dir="${3:-$(dirname "$clip")/review}"
mkdir -p "$dir"; rm -f "$dir"/sheet-*.jpg
ffmpeg -y -loglevel error -i "$clip" -vf "fps=1/$step,scale=640:360:flags=lanczos,tile=3x3:padding=6:color=0x202020" -q:v 3 "$dir/sheet-%02d.jpg"
ls "$dir"
