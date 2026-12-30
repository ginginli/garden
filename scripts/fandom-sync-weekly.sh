#!/bin/bash
# Runs the weekly Fandom Wiki sync pipeline and records a success marker only
# after crawl, build, tests, and push (when needed) all succeed.
set -uo pipefail
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1
mkdir -p "$ROOT/reports"

LOCK="$ROOT/reports/.fandom-sync-weekly.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "Another Fandom Wiki sync is already running; skipping."
  exit 0
fi
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT

UTC_DATE="$(date -u +%F)"
echo "== Fandom Wiki weekly sync $UTC_DATE =="

echo "Step 1/4: crawl and apply (--include-new)"
if ! node scripts/sync-fandom.js --apply --include-new; then
  echo "SYNC_FAILED: crawl or data apply failed; nothing was committed or pushed."
  exit 1
fi

echo "Step 2/4: build"
if ! npm run build; then
  echo "BUILD_FAILED: nothing was committed or pushed."
  exit 1
fi

echo "Step 3/4: test"
TEST_OUT="$(npm test 2>&1)"
TEST_CODE=$?
printf '%s\n' "$TEST_OUT" | tail -n 8
if [ "$TEST_CODE" -ne 0 ]; then
  echo "TEST_FAILED: nothing was committed or pushed."
  exit 1
fi

echo "Step 4/4: commit and push"
COMMIT=""
if [ -n "$(git status --porcelain)" ]; then
  if ! git add -A; then
    echo "STAGE_FAILED: nothing was committed or pushed."
    exit 1
  fi
  if ! git commit -m "Sync game data from Fandom Wiki ($UTC_DATE UTC)" >/dev/null; then
    echo "COMMIT_FAILED: nothing was pushed."
    exit 1
  fi
  COMMIT="$(git rev-parse --short HEAD)"
  if ! git push origin main; then
    echo "PUSH_FAILED: commit $COMMIT kept locally; marker not updated."
    exit 1
  fi
  echo "Pushed commit $COMMIT"
else
  echo "No data changes; nothing to commit or push."
fi

REPORT="reports/fandom-sync-$UTC_DATE.md"
node -e '
const fs = require("fs");
const [date, commit, report] = process.argv.slice(1);
const marker = { ok: true, date, completed_at: new Date().toISOString(), commit: commit || null, report };
fs.writeFileSync("reports/fandom-sync-last-success.json", JSON.stringify(marker, null, 2) + "\n");
' "$UTC_DATE" "$COMMIT" "$REPORT"

echo "SUCCESS $UTC_DATE"
