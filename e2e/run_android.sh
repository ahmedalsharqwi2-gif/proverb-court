#!/usr/bin/env bash
# Android Chrome emulation: mobile UA + touch + 412px viewport. Checks the download anchor, the four
# share paths (files / link / copy / download) and the panel states; then screenshots the real app
# with a bet placed (deep link ...&bet=true) in EN and AR at phone width.
set -e
cd "$(dirname "$0")/.."
PORT=${PORT:-8766}
mkdir -p e2e/out; rm -f e2e/out/android.json
python3 e2e/serve.py $PORT & SP=$!
trap 'kill $SP $CP 2>/dev/null' EXIT
sleep 1
UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36'
google-chrome --headless=new --no-sandbox --disable-gpu --user-data-dir=/tmp/pc-chrome-a$$ --user-agent="$UA" --window-size=412,915 --touch-events=enabled \
  "http://127.0.0.1:$PORT/e2e/android.html" >/tmp/pc-chrome-a.log 2>&1 & CP=$!
for i in $(seq 1 120); do [ -f e2e/out/android.json ] && break; sleep 0.5; done
[ -f e2e/out/android.json ] || { echo "android page did not finish"; exit 1; }
kill $CP 2>/dev/null || true
cat e2e/out/android.json
for L in en ar; do
  google-chrome --headless=new --no-sandbox --disable-gpu --user-data-dir=/tmp/pc-chrome-s$$$L --user-agent="$UA" --window-size=412,${SHOTH:-7800} --hide-scrollbars --virtual-time-budget=15000 \
    --screenshot=e2e/out/app-share-$L.png "http://127.0.0.1:$PORT/app/index.html#lang=$L&claim=C1&interp=C1-a&place=cairo&bet=true" >/dev/null 2>&1 || true
done
ls e2e/out/app-share-*.png
