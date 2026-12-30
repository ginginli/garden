# GardenHorizons.org — Topic Graph (TASK-032)

Last reviewed: 2026-12-30

## Topic structure

```text
Garden Horizons
├── Plants
│   ├── /plants/                     Plant Database (core entry)
│   ├── /best-crops/                 Best Crops
│   ├── /best-crops-for-profit/      Crop Profit Ranking
│   ├── /seeds/                      Seed Database / Seed Cost & ROI
│   └── /guides/make-money-fast/     Money Making Guide
├── Crop Value
│   ├── /calculator/                 Crop Value Calculator + #formula
│   ├── /calculator/#formula         Formula / Weight Formula / Color Variants breakdown
│   └── /guides/mutation-stacking/   Worked calculation examples
├── Mutations
│   ├── /mutations/                  Mutation Database (core entry)
│   ├── /mutations/#mutation-<id>    Individual mutation anchors
│   ├── /guides/mutation-stacking/   Mutation Stacking
│   └── /mutations/#incompatible     Compatibility / Incompatible pairs
├── Weather
│   ├── /weather/                    Weather Database (core entry)
│   ├── /weather/#weather-<id>       Individual weather anchors
│   └── /mutations/                  Mutation Weather
├── Updates & Data
│   ├── /data/changelog/             Data Changelog (core entry)
│   ├── /updates/                    Existing game updates page
│   ├── /codes/                      Codes
│   ├── /data/                       Game Data Dataset
│   ├── /data/verification/          Verification Status
│   ├── /data/testing/               Testing Evidence
│   ├── /data/citation-policy/       Citation Policy
│   └── /about/                      About & Policies
```

## Core entry pages and required links

| Topic | Core entry page | Required outgoing context links | Evidence |
| --- | --- | --- | --- |
| Plants | `/plants/` | `/calculator/?plant=<id>` on every detail card, `/seeds/`, `/best-crops/` | `scripts/pages/plants.js` calculatorCell + relatedPages; generated `plants/index.html` |
| Crop Value | `/calculator/` | `/plants/`, `/mutations/`, `/calculator/#formula`, `/data/`, `/data/testing/` | `scripts/pages/calculator.js`; generated `calculator/index.html` |
| Mutations | `/mutations/` | `/weather/`, `/guides/mutation-stacking/`, `/calculator/`, `/data/verification/` | `scripts/pages/mutations.js`; generated `mutations/index.html` |
| Mutation Stacking | `/guides/mutation-stacking/` | `/mutations/`, `/calculator/`, `/data/verification/`, `/weather/` | `scripts/pages/mutation-stacking.js`; generated `guides/mutation-stacking/index.html` |
| Farming | `/guides/make-money-fast/` | `/best-crops-for-profit/`, `/best-crops/`, `/seeds/`, `/calculator/` | `scripts/pages/make-money-fast.js` relatedPages |
| Weather | `/weather/` | `/mutations/`, `/guides/mutation-stacking/`, `/calculator/`, `/plants/` | `scripts/pages/weather.js` |
| Seed Cost & ROI | `/seeds/` | `/best-crops-for-profit/`, `/best-crops/`, `/guides/make-money-fast/`, `/plants/` | `scripts/pages/seeds.js` |
| Data & Verification | `/data/` | `/data/verification/`, `/data/testing/`, `/data/changelog/`, `/data/citation-policy/`, `/about/`, `/calculator/` | `scripts/pages/data.js` |
| Changelog | `/data/changelog/` | `/data/`, `/data/verification/`, `/calculator/`, `/mutations/` | `scripts/pages/data-changelog.js` |

## Link rule evidence

- Every generated page footer (`scripts/lib/html.js` `FOOTER_LINK_GROUPS`) links core pages: Calculator, Plant Database, Mutation Database, Best Crops, Codes, Profit Ranking, Money Making Guide, Mutation Stacking Guide, Weather Database, Seed Database, and all data/verification/policy pages.
- Calculator links directly to Plants, Mutations, Formula, data coverage, testing evidence, and dataset (`scripts/pages/calculator.js`).
- Best Crops links to Calculator and `/best-crops-for-profit/`; Profit Ranking links to Calculator, Seeds, and Money Guide.
- Money Guide links to Crop Profit Ranking, Best Crops, Seeds, and Calculator.
- Mutation Stacking Guide links to Mutation Database, Weather Database, Calculator, and Verification records.
- Data Changelog entries link to affected pages via `entry.links`; the 2026-12-30 entry links `/calculator/`, `/mutations/`, `/data/changelog/`.
- Dataset tables link to database anchors (`/plants/#plant-<id>`, `/mutations/#mutation-<id>`, `/weather/#weather-<id>`, `/data/testing/#test-<id>`).

## Build-time link check

`node scripts/build.js` checks every internal `href` in generated pages against generated/static routes, with `/api/data/*` mapped to the generated `data/api/*` files. Current build output: no broken internal links.
