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

## Data modification queue sources

- `data/verification-records.json`: `pending` records (planned tests) and `failed` records (need correction).
- `data/data-change-log.json`: every applied data change, correction, or game version recording.
- `data/game-versions.json`: recorded game versions and announcement URLs.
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
