# GardenHorizons.org — Update Tracking Workflow (TASK-024)

Last reviewed: 2026-12-30

Garden Horizons is a live Roblox game, so recorded values can become outdated after a game update. This workflow keeps the game version, data audit queue, and update dates real — no dates or versions are generated from deployment or rebuild events.

## Current status

- Game Data Version: Not recorded (`data/meta.json` `game_version: null`)
- Data Version: 2026-12-30 (`data/meta.json` `data_version`)
- Last Verified: Not recorded (`data/meta.json` `last_verification: null`)
- Data Status: Community Reported
- Update Announcement: Not recorded (`data/game-versions.json` `versions: []`)
- Verification / modification queue: 10 pending tests, 0 failed (`data/verification-records.json`)

The same values are shown on `/data/` under "Data Version, Sources & Update History".

## Version detection and recording

1. At each game update, verify the game version in-game (or from the official update announcement).
2. Record the observed version and announcement URL with the local CLI:

```bash
node scripts/verify-data.js record-version \
  --version "<observed game version>" \
  --date 2026-12-30 \
  --announcement-url "<official announcement URL>" \
  --notes "What changed in the update"
```

This command:
- updates `data/meta.json` `game_version`;
- updates `data/game-versions.json` (`current_version` and `versions[]` with version, `recorded_at`, `announcement_url`, notes);
- appends a `Game version recorded` entry to `data/data-change-log.json` with the previous version, new version, date, and announcement URL;
- does **not** change any data entry's verification status — existing values keep their status until re-tested.

Run `npm run build` afterwards so `/data/` and `/data/changelog/` show the new version and announcement link.

## Post-update data audit and expiry reminder

Run the audit script after every game update and before citing data as current:

```bash
npm run audit
# or: node scripts/check-data-freshness.js --max-age-days 30
```

It reports:
- Game Data Version, Data Version, Last Verified, Data Status;
- Update Announcement URL (or "Not recorded");
- days since the last data update, with a warning when older than `--max-age-days` (default 30);
- warnings when game version, verification date, or announcement URL is missing;
- the modification queue: pending and failed verification records;
- important data update dates from the changelog.

It is read-only and exits with warnings while data is unverified or stale; it never invents a version or verification date.

## Audit task flow after a game update

1. Record the game version and announcement URL with `record-version`.
2. Run `npm run audit` to see stale-data warnings and the current queue.
3. Add audit tests to the queue for changed formulas or values:

```bash
node scripts/verify-data.js add --test-type weight_formula --plant carrot --notes "Re-test after update X"
```

4. Complete tests with real in-game evidence using `node scripts/verify-data.js complete ...`; passed tests can promote targets with `--verify-target`.
5. Failed tests stay in the queue; correct the data via `set-status` or a completed passing test and log the change in the changelog.
6. Run `npm run build && npm test` and re-run the AI prompt benchmark (see `docs/ai-prompt-benchmark.md`) after significant changes.

## Automated Fandom Wiki crawl

The community Fandom Wiki is crawled automatically so tracked values do not drift from the wiki without review:

```bash
npm run sync-fandom              # dry run: report only, no data writes
node scripts/sync-fandom.js --apply   # write changes to data/ and the changelog
node scripts/sync-fandom.js --apply --include-new   # also append complete new wiki entries
```

- Source access uses the wiki's public MediaWiki API (`https://garden-horizons.fandom.com/api.php`), not HTML scraping — the article HTML is behind a Cloudflare challenge, while the API is the intended machine interface. Requests batch up to 50 page titles and pause between calls with a descriptive User-Agent.
- What it syncs for already-tracked entries, only when the wiki value parses cleanly: plant `rarity`, `base_value`, `base_weight`, `seed_cost`, and mutation `multiplier`. Verified in-game entries are never overwritten.
- Weekly scheduled runs use `--apply --include-new` (Qoder local automation, UTC Friday 00:00): new wiki plants with complete fields (`rarity`, `base_value`, `base_weight`; `seed_cost` optional) and all new non-variant mutations are appended directly to `data/plants.json` / `data/mutations.json` and appear as cards/anchors on the existing `/plants/` and `/mutations/` pages. Incomplete plant pages (e.g. rarity only or missing the `{{Seeds}}` template) stay in the report and are picked up automatically once the wiki fills in the fields. New plants try to download their wiki thumbnail into `calculator/images/plants/` and fall back to `/icon.png`.
- Included entries are added as `community_reported` with `last_verified: null`, `harvest_type: null`, `grow_time_seconds: null`, and notes stating they were imported automatically from the Fandom Wiki. New mutation entries keep the wiki's tab category (`weather` / `combo` / `admin`) and obtainment text as the trigger.
- Untouched by automation: in-game verification status, game version, harvest type, and grow time.
- Every successful crawl writes `reports/fandom-sync-YYYY-MM-DD.{json,md}`. With `--apply` and real differences, it updates `data/plants.json` / `data/mutations.json`, bumps `data/meta.json` `data_version`, sets `data/sources.json` `fandom-wiki.retrieved_at`, and appends a `${date}-fandom-wiki-sync` entry to `data/data-change-log.json` (all changes remain Community Reported).
- Weekly automation: a Qoder local agent runs every Friday 00:00 UTC (`0 0 * * 5`, UTC) in this repo: `node scripts/sync-fandom.js --apply --include-new` → `npm run build` → `npm test` → if tests pass and files changed, `git commit` and `git push` to `main`; on failure nothing is pushed and the report records the error. Auto-publish follows the same rule as manual runs: only publish when build and tests pass.
- `.github/workflows/fandom-sync.yml` is kept as a manual-dispatch backup (`workflow_dispatch`) that runs the same crawl with `--apply --include-new` → build → test → commit and push only when files changed. The report is uploaded as a workflow artifact.
- First recorded run (2026-12-30): 67 wiki plant pages and 23 mutation rows scanned; 11 plant fields and 2 mutation multipliers updated (e.g. tomato base value 60 → 120, orange 1000 → 1800, olive 10000 → 9000, salad/banned multiplier 20 → 10); 26 complete new plants (Mango, Bamboo, Pineapple, Inferno Pepper, etc.) and 4 new mutations (Strange ×2, Void ×4.5, Party ×11.5, Ancient ×7.5) included, bringing the dataset to 52 plants and 21 mutations; 15 incomplete plant pages remain reported only.

## Data modification queue sources

- `data/verification-records.json`: `pending` records (planned tests) and `failed` records (need correction).
- `data/data-change-log.json`: every applied data change, correction, or game version recording.
- `data/game-versions.json`: recorded game versions and announcement URLs.
- Qoder local weekly Fandom Wiki agent (UTC Friday 00:00) and `.github/workflows/fandom-sync.yml` manual backup: crawl with `--include-new`, rebuild pages, run tests, and commit/push only when everything passes and data changed.
- GitHub Actions `crawl-monitor.yml` (inactive until pushed): daily fetchability check; it is not a game update detector.

## Page display (from `/data/`)

```text
Game Data Version: Not recorded
Data Version: 2026-12-30
Last Verified: Not recorded
Data Status: Community Reported
Latest Data Update: December 30, 2026
Update Announcement: Not recorded
Data Audit Queue: 10 pending verification tests, 0 failed tests
```
