# GardenHorizons.org — Community Data Contribution (TASK-027)

Last reviewed: 2026-12-30
Status: Intake and review process established. There is no public backend form or account system; submissions arrive through the existing `/feedback/` page (or the owner's intake channel) and are reviewed locally with `scripts/verify-data.js`.

## What can be submitted

- Plant base value or base weight
- Seed cost
- Mutation multiplier or trigger
- Weather-to-mutation mapping
- Combination / incompatible mutation behavior
- New game version data (with announcement URL when available)
- Screenshot or recording evidence URLs

## Required fields

| Field | Required | Notes |
| --- | --- | --- |
| Contributor name / handle | Yes | Publishable credit unless the contributor asks to stay anonymous |
| Data point or dataset field | Yes | e.g. `plants:carrot base_value`, `mutations:foggy multiplier` |
| Observed value | Yes | What the game showed |
| Game version | Yes if identifiable | Use "not recorded" if not visible; do not guess |
| Test / observation date | Yes | Real date |
| Screenshot or video URL | Yes | Public, unedited evidence showing inputs and value |
| Notes | Optional | Conditions (weight, ripeness, variant, mutation) |

## Intake and moderation

1. Submission arrives via `/feedback/` (manual intake placeholder; no automated ingestion).
2. Triage for spam, abuse, or missing evidence: incomplete submissions are declined or held.
3. Evidence review by the site owner: check that the screenshot/recording matches the claim, inputs, and version.
4. Record a verification test with `node scripts/verify-data.js complete ...` (or `add` first if new) using the evidence URL and contributor name as `--tester` or in `--notes`.
5. Only a completed, passed test with evidence can promote a target to Verified via `--verify-target`; submissions are never auto-marked Verified.
6. Build and publish (`npm run build && npm test`); the change appears on `/data/testing/`, `/data/verification/`, `/data/changelog/`, and the affected pages.
7. Contributor credit is recorded in the changelog entry summary/notes and, for passed tests, the verification record `tester` field.

## Anti-spam rules

- Reject submissions without a direct evidence URL.
- Reject bulk promotional links or requests to alter data without evidence.
- One data point per test record; unrelated links or marketing copy are removed.
- Repeated false submissions are ignored; no public contributor ranking or karma system.

## Public contributor record

Currently the public record is the `tester` field in `data/verification-records.json` and the `data/data-change-log.json` entries. A dedicated `data/contributors.json` can be added when the first accepted community contribution exists; do not create placeholder contributor names.
