#!/bin/bash
# keyframes at 540x960 from the Pudding short: tools/kf_pudding.sh <outdir> <frames,comma,separated> [composition]
export REMOTION_BROWSER=${REMOTION_BROWSER:-$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}
node tools/keyframes.mjs shorts/pudding/index.ts ${3:-PuddingNoCaptions} "$1" "$2" --scale=0.5 --gl=swangle
