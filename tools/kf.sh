#!/bin/bash
# keyframes at 540x960 from the Bridge short: tools/kf.sh <outdir> <frames,comma,separated> [composition]
export REMOTION_BROWSER=${REMOTION_BROWSER:-$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}
node tools/keyframes.mjs shorts/bridge/index.ts ${3:-BridgeNoCaptions} "$1" "$2" --scale=0.5 --gl=swangle
