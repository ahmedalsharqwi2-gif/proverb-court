#!/usr/bin/env bash
# Used by the "test-after-agent-turn" hook (Stop trigger, runs in Kiro Web too).
# Runs the suite only when engine/app/claims/tests files have uncommitted changes.
# Prints nothing on success; on failure prints the tail of the log to stderr and exits 1.
cd "$(dirname "$0")/.." || exit 0
CHANGED="$(git status --porcelain 2>/dev/null | cut -c4-)"
echo "$CHANGED" | grep -Eq '(^|/)(engine|app)/.*\.js$|(^|/)claims/.*\.json$|(^|/)tests/.*\.js$' || exit 0
LOG="$(mktemp)"
if node --test tests/*.test.js >"$LOG" 2>&1; then rm -f "$LOG"; exit 0; fi
echo "node --test tests/*.test.js failed:" >&2
tail -40 "$LOG" >&2
rm -f "$LOG"
exit 1
