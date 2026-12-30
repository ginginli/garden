# GardenHorizons.org — External Reference Tracking (TASK-039)

Last reviewed: 2026-12-30
Status: Tracking schema and CSV established (`docs/external-references.csv`). No external references have been logged yet; only real, verified references should be added.

## What to track

- External websites citing or linking GardenHorizons.org data
- Reddit posts/comments referencing the site
- YouTube videos using the site or its data
- GitHub repositories using the JSON/CSV dataset
- Player wikis or other calculators referencing the site's data
- Other calculators reusing the dataset

External references do not have to link back; record the reference and whether attribution is present so citation quality can be encouraged.

## Schema

| Field | Description |
| --- | --- |
| Reference ID | `ref-001`, `ref-002`, … |
| Date found | YYYY-MM-DD |
| Platform | Website / Reddit / YouTube / GitHub / Player Wiki / Other Calculator |
| Reference URL | Public URL of the citing content |
| Referenced GardenHorizons URL | Which page, data card, or JSON/CSV endpoint was used |
| Attribution present | Yes / No / Partial (names GardenHorizons.org and links back) |
| Data version cited | Version cited by the external source, if stated |
| Status labels preserved | Yes / No / Unknown (Verified vs Community Reported kept intact) |
| Notes | Follow-up needed (e.g. ask for attribution, submit correction) |

The CSV template in `docs/external-references.csv` is the working database; add rows only for real observed references. Do not fabricate references, and do not log the site's own pages.
