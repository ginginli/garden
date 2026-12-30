# GardenHorizons.org — YouTube Test Video System (TASK-026)

Last reviewed: 2026-12-30
Status: System and templates established. No channel exists, no video has been produced or published, and no external account action has been taken; recording/uploading requires the site owner's action.

## Video slate (tests and data-backed explainers)

| # | Working title (player question) | Core page to link | Data source | Test / evidence required |
| --- | --- | --- | --- | --- |
| 1 | Crop Value Formula Tested in Garden Horizons | `/calculator/#formula` | `data/plants.json`, `data/growth-stages.json`, `data/color-variants.json` | Weight, ripeness, variant tests (test-001, test-002, test-003) |
| 2 | Mutation Stacking Tested: Additive or Multiplicative? | `/guides/mutation-stacking/` | `data/mutations.json`, `data/stacking-rules.json` | Stacking test (test-005) and combo test (test-006) |
| 3 | Best Crops by Profit in Garden Horizons | `/best-crops-for-profit/` | Crop Value Dataset | Sell value and seed cost tests (test-007, test-009) |
| 4 | Weight Formula Explained (Why Weight Is Squared) | `/calculator/#formula` | Weight factor formula | Non-base weight test (test-001) |
| 5 | Latest Garden Horizons Update: What Data Changed | `/data/changelog/` | `data/data-change-log.json` | Game version recorded with `record-version` and post-update audit |
| 6 | Calculator vs In-Game Results | `/data/testing/` | Verification records + `/calculator/` | Completed test records with screenshot/video evidence |

Only record a "Tested" video when the corresponding test is completed in-game with evidence; otherwise label the video "Calculator walkthrough" or "Community-reported data" to match the site's status.

## Description template

```text
[Direct answer to the title question in 1-2 sentences, with numbers labelled Community Reported or Verified.]

Calculator / formula: https://gardenhorizons.org/calculator/
Full data and verification status: https://gardenhorizons.org/data/testing/
Data version: <data_version from data/meta.json> | Game version: <recorded version or "not recorded">

GardenHorizons.org is an independent Garden Horizons game data, calculator, and strategy resource for Roblox players. This is an unofficial fan site and is not affiliated with Roblox Corporation or the game's developers.

Sources: <links to /data/, /data/changelog/, and relevant pages>
```

## Syncing video tests back to the site

1. Record each in-game test with the verification CLI using the video URL as `--evidence`:

```bash
node scripts/verify-data.js complete test-001 \
  --result passed \
  --game-version "<observed version>" \
  --expected <calculated> \
  --observed <in-game> \
  --evidence "https://www.youtube.com/watch?v=<id>" \
  --tester "<tester>" \
  --date <YYYY-MM-DD>
```

2. Run `npm run build` — `/data/testing/` and `/data/verification/` then show the evidence link and result from the same dataset.
3. Update the video description's data version if the data changes later.
4. Do not embed a video on a page until the video is published; when available, embed it on the matching page with a transcript/direct-answer summary so the content stays crawlable without the video.

## Embedding and consistency rules

- One video per matching canonical page; embed via `youtube-nocookie.com` with an HTML text summary below.
- Video conclusions must match the current page data and verification labels; if a test fails, publish the failure and link `/data/changelog/`.
- Titles use real player questions; descriptions include the canonical URL, data version, and disclaimer.
