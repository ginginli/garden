#!/bin/bash
# SessionStart hook: verify the latest Friday 00:00 UTC sync succeeded.
# If it is missing or stale, run the weekly pipeline once and report the result.
set -u
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT" || exit 0
mkdir -p "$ROOT/reports"

MARKER="$ROOT/reports/fandom-sync-last-success.json"

if node - "$MARKER" <<'NODE'
const fs = require('fs');
const now = new Date();
const day = now.getUTCDay();
const daysSinceFriday = (day - 5 + 7) % 7;
const due = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceFriday));
const dueDate = due.toISOString().slice(0, 10);
let marker = null;
try { marker = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); } catch {}
if (marker && marker.ok === true && typeof marker.date === 'string' && marker.date >= dueDate) process.exit(0);
process.exit(1);
NODE
then
  exit 0
fi

LOG="$ROOT/reports/fandom-sync-catchup-$(date -u +%F).log"
{
  echo "SessionStart catch-up triggered at $(date -u +%FT%TZ)"
  bash "$ROOT/scripts/fandom-sync-weekly.sh"
  echo "EXIT_CODE=$?"
} > "$LOG" 2>&1

if grep -q '^SUCCESS ' "$LOG"; then
  STATUS="success"
  SUMMARY="$(grep -E 'Included new entries:|Applied:|SUCCESS |No data changes|Pushed commit ' "$LOG" | tr '\n' ' ')"
else
  STATUS="failed"
  SUMMARY="$(tail -n 12 "$LOG" | tr '\n' ' ')"
fi

node - "$STATUS" "$SUMMARY" "$LOG" "$ROOT/reports/fandom-sync-last-success.json" <<'NODE'
const [status, summary, logPath, markerPath] = process.argv.slice(2);
let markerDate = 'unknown';
try { markerDate = JSON.parse(require('fs').readFileSync(markerPath, 'utf8')).date; } catch {}
const text = status === 'success'
  ? `Weekly Fandom Wiki sync catch-up ran on session start and succeeded (${summary.trim()}). Log: ${logPath}`
  : `Weekly Fandom Wiki sync catch-up ran on session start but FAILED; nothing was pushed. Details: ${summary.trim()} Log: ${logPath}`;
console.log(JSON.stringify({
  systemMessage: status === 'success' ? `Fandom Wiki catch-up succeeded (${markerDate}).` : `Fandom Wiki catch-up failed; see ${logPath}`,
  hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text }
}));
NODE
exit 0
