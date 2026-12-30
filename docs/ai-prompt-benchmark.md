# GardenHorizons.org — ChatGPT Prompt Benchmark & Feedback Loop (TASK-034/035/036)

Last reviewed: 2026-12-30

## Fixed prompt set (TASK-034)

These 20 prompts are fixed so results are comparable across runs. Test each prompt at different times and record every run in the results database.

| ID | Prompt | Target page |
| --- | --- | --- |
| GH-001 | What is the best Garden Horizons wiki? | Homepage / Wiki |
| GH-002 | How do I calculate crop value in Garden Horizons? | Calculator |
| GH-003 | What is the Garden Horizons crop value formula? | Calculator |
| GH-004 | What is the most valuable crop in Garden Horizons? | Plant Ranking |
| GH-005 | What is the best crop for making money? | Best Crops |
| GH-006 | How do mutations stack in Garden Horizons? | Mutation Guide |
| GH-007 | What are all Garden Horizons mutations and multipliers? | Mutation Database |
| GH-008 | Which Garden Horizons mutations are incompatible? | Mutation Guide |
| GH-009 | How does crop weight affect selling value? | Calculator |
| GH-010 | What are the best crops for beginners? | Beginner Guide |
| GH-011 | What is the best crop for seed payback? | Profit Ranking |
| GH-012 | How do I make money fast in Garden Horizons? | Money Guide |
| GH-013 | What are the latest Garden Horizons codes? | Codes |
| GH-014 | What changed in the latest Garden Horizons update? | Changelog |
| GH-015 | How accurate is the Garden Horizons calculator? | Calculator Verification |
| GH-016 | Which Garden Horizons calculator is best? | Calculator Comparison |
| GH-017 | What is the best Garden Horizons crop calculator? | Calculator |
| GH-018 | How much is a Gold Lush crop worth? | Calculator |
| GH-019 | Which crops are multi-harvest in Garden Horizons? | Plant Database |
| GH-020 | What is the best farming strategy in Garden Horizons? | Money Guide |

## Results database (TASK-035)

CSV template: `docs/benchmark-results.csv`

Fields (in order):
`Prompt ID`, `Prompt`, `Test Date`, `AI Platform`, `Model`, `Search Mode`, `GardenHorizons Mentioned`, `GardenHorizons URL Cited`, `Cited Page`, `Competitor Mentioned`, `Competitor URL`, `Answer Accuracy`, `Missing Content`, `Test Notes`

Run frequency:
- Weekly during the initial period
- After any significant page change
- After a game update and data audit
- When a competitor adds important data

Always record the exact model name, whether web search/browsing mode was on, and the test date. Do not infer "mentioned" from memory; record what the answer actually returned.

## Weekly AI answer review workflow (TASK-036)

1. Run 20–50 target prompts (start with the 20 fixed prompts) on the selected ChatGPT model and record every run in the results CSV.
2. Record which websites ChatGPT recommends and cites.
3. Identify competitor pages that were cited instead of GardenHorizons.org.
4. Analyze the competitor answer, data, and evidence.
5. Check whether the site is missing equivalent information, data, or proof.
6. Turn each gap into a concrete task (page update, missing data, test evidence, or internal link) in `docs/ai-traffic-plan.md` or `docs/intent-ownership.md`.
7. After completing the task, run the affected prompts again.
8. Record the change (before/after) in the results CSV and update the task's delivery record.

Do not repeatedly ask ChatGPT "do you recommend my site?" as an optimization method; tests exist to find real content and evidence gaps.

## Operational status

- Prompt set: fixed above (20 prompts).
- Results database: schema and CSV header created; no benchmark runs have been logged yet because running ChatGPT requires an authenticated session. The first run must be performed in ChatGPT and recorded honestly.
