# GardenHorizons.org — AI Answer Page Standard (TASK-028/029/030/031)

Last reviewed: 2026-12-30

## Unified template (TASK-028)

Implemented as `answerPage` in `scripts/lib/components.js` and enforced by `assertAnswerPageStandards` in `scripts/build.js`. Every generated page must have a `<title>`, one H1, canonical URL, `<main>`, and `id="direct-answer"`; a build fails otherwise.

Template sections in order:
1. H1 + hero intro/badge
2. Direct Answer (`directAnswerHtml`)
3. Key Facts Table (`keyFactsTable`)
4. Data Coverage panel where relevant (`dataCoveragePanel`)
5. How It Works / tables (`section`, `dataTable`)
6. Methodology & Limitations
7. Sources & Verification (`sourcesVerification`)
8. FAQ (`faqSection`, at least 5 questions)
9. Related Pages (`relatedPages`)
10. Data Changelog (`dataChangelogSection`)

All values are generated from `data/*.json` via `node scripts/build.js`; components support Direct Answer, data tables, formula boxes, source lists, verification badges, last verified, game version, FAQ, and internal links.

## Direct Answer standard (TASK-029)

- 40–80 English words. Verified current counts for generated pages: 47–73 words (mutation page trimmed to stay within 80).
- Starts by answering the target question directly; no "Welcome", no long background preamble.
- Contains a clear fact or decision framework, not generic filler.
- Marks version/scope when relevant; labels unverified values as Community Reported or "not recorded" rather than presenting unverified precise values as confirmed.
- Does not repeat the question; sits in `id="direct-answer"` before the interactive tool or tables so anonymous crawlers see it immediately.

## Sources & Verification component (TASK-030)

Implemented as `sourcesVerification` in `scripts/lib/components.js`, outputting:
`Game Version`, `Last Verified`, `Test Method`, `Source Type`, `Evidence`, `Known Exceptions`, `Data Status`.

Source types: Official Game Source / In-Game Test / Developer Announcement / Community Report / Independent Cross-Check (`data/sources.json`, labelled via `SOURCE_TYPE_LABELS`). Community sources are never labelled Official.

## FAQ (TASK-031)

Every answer page includes 6 substantive, page-specific FAQs generated from the same data as the page tables. FAQ answers link to relevant data pages where applicable and do not simply copy the Direct Answer or another page's FAQ.
