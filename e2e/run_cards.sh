#!/usr/bin/env bash
# Render every card to PNG in headless Chrome, then verify the files (e2e/verify_cards.py).
set -e
cd "$(dirname "$0")/.."
PORT=${PORT:-8765}
rm -rf e2e/out; mkdir -p e2e/out
python3 e2e/serve.py $PORT & SP=$!
trap 'kill $SP 2>/dev/null' EXIT
sleep 1
google-chrome --headless=new --no-sandbox --disable-gpu --user-data-dir=/tmp/pc-chrome-$$ --remote-debugging-port=0 \
  "http://127.0.0.1:$PORT/e2e/cards.html${QS}" >/tmp/pc-chrome.log 2>&1 & CP=$!
trap 'kill $SP $CP 2>/dev/null' EXIT
for i in $(seq 1 ${WAIT:-240}); do [ -f e2e/out/report.json ] && break; sleep 0.5; done
[ -f e2e/out/report.json ] || { echo "page did not finish"; tail -5 /tmp/pc-chrome.log; exit 1; }
echo "rendered $(ls e2e/out/*.png | wc -l) PNGs"
python3 e2e/verify_cards.py
