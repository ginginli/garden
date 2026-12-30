# GardenHorizons.org — Reddit Content Citation Strategy (TASK-025)

Last reviewed: 2026-12-30
Status: Strategy and rules established. No Reddit account, post, comment, or automated activity has been created or scheduled; any posting requires the site owner's explicit action and must follow each subreddit's rules.

## Principles

- Do not automate posting, commenting, or voting.
- Do not create fake users, fake testimonials, fake test claims, or disguised ads.
- No link-dropping: only link when the linked page directly answers the question with data.
- State the site's relationship ("I maintain GardenHorizons.org") when relevant.
- Never describe Community Reported data as verified or official.

## Finding player questions

Monitor real player questions in Garden Horizons communities (subreddit search, "new" and "question" flair, YouTube comments, Discord feedback relayed by the owner) using these recurring query themes:

- crop value / weight formula / how much is X worth
- mutation stacking / additive vs multiplicative / incompatible mutations
- best crop for money / best crop for beginners / seed cost
- weather to mutation mapping
- data verification / calculator accuracy

Record each recurring question as a candidate in `docs/intent-ownership.md` or as a test idea in `data/verification-records.json` when it reveals missing evidence.

## Matching a question to the canonical page

| Player question | Canonical page to link |
| --- | --- |
| Crop value formula / calculator | `/calculator/` or `/calculator/#formula` |
| Mutation stacking | `/guides/mutation-stacking/` |
| Incompatible mutations | `/mutations/#incompatible` |
| Mutation list / multipliers | `/mutations/` |
| Weather triggers | `/weather/` |
| Best crops | `/best-crops/` |
| Profit / seed payback | `/best-crops-for-profit/` or `/seeds/` |
| Money making | `/guides/make-money-fast/` |
| Plant list | `/plants/` |
| Data / verification / citation | `/data/`, `/data/verification/`, `/data/citation-policy/` |

Link one canonical URL per answer, not a cluster of links.

## Comment structure (when the owner chooses to reply)

1. Answer the question directly in plain text first (numbers labelled Community Reported when unverified).
2. Show the short calculation or rule (for example the weight formula or weight factor squared).
3. Link the one canonical page that contains the full table or calculator.
4. Disclose maintenance only if recommending the site's own page.
5. Never claim in-game testing that has not been recorded on `/data/testing/`.

## Compliance and cadence

- Read each subreddit's self-promotion rules before posting; many limit link frequency or require flair.
- Prefer answering without a link when the question does not need the site; link only when it adds data the comment cannot hold.
- Keep a manual log of links shared in `docs/external-reference-tracking.md`.
- No bulk posting, no alt accounts, no vote manipulation, no DM outreach.
