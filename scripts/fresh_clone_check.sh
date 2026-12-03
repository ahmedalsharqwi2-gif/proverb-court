#!/usr/bin/env bash
# Fresh-clone check: clone the repo to a temp dir, run the test suite, serve the
# app statically, and confirm HTTP 200 for app/, every hash route's main script,
# and every module the app imports.
#
# Usage:  scripts/fresh_clone_check.sh
# Env:    REPO_URL  clone source (default: the public GitHub repo)
#         BRANCH    branch to check (default: the current local branch, else main)
#         PORT      static server port (default: 8123)
# Needs:  git, node (>= 18), python3 (static server), curl.
# Only pushed commits are checked: push your branch first.
set -u
REPO_URL="${REPO_URL:-https://github.com/ahmedalsharqwi2-gif/proverb-court.git}"
BRANCH="${BRANCH:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)}"
PORT="${PORT:-8123}"
TMP="$(mktemp -d)"
SERVER_PID=""
cleanup() { [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null; rm -rf "$TMP"; }
trap cleanup EXIT

fail() { echo "FAIL: $*" >&2; exit 1; }
for tool in git node python3 curl; do command -v "$tool" >/dev/null || fail "missing tool: $tool"; done

echo "== 1. clone $REPO_URL ($BRANCH) into $TMP/repo"
git clone --quiet --depth 1 --branch "$BRANCH" "$REPO_URL" "$TMP/repo" || fail "clone failed (network blocked, or branch not pushed?)"
cd "$TMP/repo" || fail "cd"
echo "   commit: $(git rev-parse --short HEAD)"

echo "== 2. node --test tests/*.test.js"
node --test tests/*.test.js > "$TMP/test.log" 2>&1
TEST_RC=$?
grep -E '^# (tests|pass|fail)' "$TMP/test.log"
[ "$TEST_RC" -eq 0 ] || { tail -30 "$TMP/test.log"; fail "tests failed in the fresh clone"; }

echo "== 3. serve the repo root on http://127.0.0.1:$PORT"
python3 -m http.server "$PORT" --bind 127.0.0.1 >"$TMP/server.log" 2>&1 &
SERVER_PID=$!
for _ in $(seq 1 30); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.2; done

BASE="http://127.0.0.1:$PORT"
BAD=0
check() {
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' "$BASE/$1")"
  if [ "$code" = "200" ]; then echo "   200 $1"; else echo "   $code $1  <-- expected 200"; BAD=$((BAD+1)); fi
}

echo "== 4. app entry points"
check "app/"
check "app/index.html"
check "app/main.js"

echo "== 5. main script of each hash route (from app/route.js BARE_SCREENS)"
# Home/cases is rendered by ui.js; every other screen has app/<screen>.js.
ROUTE_FILES="$(node --input-type=module -e "
import { BARE_SCREENS } from './app/route.js';
console.log(['ui', ...BARE_SCREENS].map((s) => 'app/' + s + '.js').join('\n'));
")" || fail "could not read BARE_SCREENS"
for f in $ROUTE_FILES; do check "$f"; done

echo "== 6. data files the app fetches"
check "app/verdicts.json"
check "app/fr_results.json"
for id in C3 C1 C2 C6 G1 UK1 UK2; do check "claims/$id.json"; done

echo "== 7. every module reachable by static imports from app/main.js"
IMPORTS="$(node --input-type=module -e "
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
const seen = new Set(); const queue = ['app/main.js'];
while (queue.length) {
  const f = queue.pop(); if (seen.has(f)) continue; seen.add(f);
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/(?:import|export)\s[^;]*?from\s+'(\.[^']+)'|import\s+'(\.[^']+)'/g)) {
    queue.push(posix.normalize(posix.join(posix.dirname(f), m[1] || m[2])));
  }
}
console.log([...seen].sort().join('\n'));
")" || fail "import crawl failed"
for f in $IMPORTS; do check "$f"; done

echo
if [ "$BAD" -eq 0 ]; then echo "PASS: fresh clone of $BRANCH tests green and all URLs returned 200"; else fail "$BAD URL(s) did not return 200"; fi
