'use strict';

const { renderDocument, webPageJsonLd, escapeHtml } = require('../lib/html');
const {
  statusBadge,
  section,
  directAnswerHtml,
  keyFactsTable,
  dataTable,
  faqSection,
  faqSchema,
  sourcesVerification,
  dataCoveragePanel,
  relatedPages,
  dataChangelogSection,
  answerPage
} = require('../lib/components');
const { formatDate, dataCoverage } = require('../lib/data');
const {
  cropMetrics,
  bySellValue,
  bySeedPayback,
  byProfitPerHarvest,
  byBeginner,
  byFreeOrPack,
  byBestMutation,
  bestForBudget,
  rankingMeta,
  plantCell,
  fmtNumber,
  fmtMoney,
  fmtRatio,
  highestWeatherMutation,
  isSeedShopPlant
} = require('../lib/rankings');

const ROUTE = '/best-crops/';
const TITLE = 'Best Crops in Garden Horizons – Sell Value, Seed Payback & Profit Rankings';
const META_DESCRIPTION = 'Compare the best Garden Horizons crops by sell value, seed payback, profit per harvest, beginner budget, seed packs, and mutation conditions. Every ranking states its formula, conditions, and data verification status.';

const BUDGETS = [100, 200, 1000, 5000, 50000, 200000, 1000000, 2000000];

function limited(metrics, count = 10) {
  return metrics.slice(0, count);
}

function rankingTable(metrics, columns, rowFn) {
  return dataTable({
    columns: ['Rank', ...columns],
    rows: metrics.map((metric, index) => [String(index + 1), ...rowFn(metric)]),
    className: 'rank-table'
  });
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const metrics = cropMetrics(data);
  const seedShopCount = data.plants.filter(isSeedShopPlant).length;
  const packCount = data.plants.length - seedShopCount;
  const topMutation = highestWeatherMutation(data);

  const sellValue = bySellValue(metrics);
  const payback = bySeedPayback(metrics);
  const profit = byProfitPerHarvest(metrics);
  const beginner = byBeginner(metrics);
  const freePack = byFreeOrPack(metrics);
  const mutationRanking = byBestMutation(metrics);

  const directAnswer = directAnswerHtml([
    'The best crop in Garden Horizons depends on what you want to optimize: selling value per harvest, seed payback, repeat-harvest income, or profit over time.',
    'This guide compares crops using clearly defined farming conditions and traceable plant data from the unified dataset — not selling value alone. Every value is currently Community Reported and has not been verified in-game yet, so each ranking states its formula and conditions.'
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Plants compared', String(data.plants.length)],
      ['Seed-shop plants with a documented seed cost', String(seedShopCount)],
      ['Pack, code, or event plants without a seed cost', String(packCount)],
      ['Ranking categories', '8 (sell value, seed payback, profit per harvest, repeat harvest, beginner, budget, free/pack, mutation conditions)'],
      ['Highest single weather mutation', `${escapeHtml(topMutation.name)} ×${escapeHtml(topMutation.multiplier)} (Community Reported)`],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')],
      ['Full profit table', '<a href="/best-crops-for-profit/">Crop Profit Ranking</a>']
    ])
  );

  const sellValueSection = section(
    'best-sell-value',
    'Best Crop by Sell Value',
    rankingMeta(ctx, {
      formula: 'Ripened sell value = round(Base Value × Ripeness ×2.0); ranked highest first. Weight factor is ×1 at base weight, color variant None (×1.0), no mutations.'
    }) + rankingTable(limited(sellValue), ['Plant', 'Rarity', 'Base Value', 'Ripened Sell Value', 'Seed Cost', 'Verified'], (m) => [
      plantCell(m.plant),
      escapeHtml(m.plant.rarity || 'Not documented'),
      escapeHtml(m.plant.base_value),
      fmtNumber(m.ripenedValue),
      m.seedCost == null ? 'Not documented' : fmtNumber(m.seedCost),
      { html: statusBadge(m.plant.verification_status) }
    ]) + `<p class="coverage-note">Top 10 of ${metrics.length} plants. The full table is on the <a href="/plants/">Plant Database</a>. This ranking measures raw selling value only; it ignores seed cost, which is why <a href="#best-profit-per-harvest">profit per harvest</a> and <a href="#best-seed-payback">seed payback</a> are ranked separately.</p>`
  );

  const paybackSection = section(
    'best-seed-payback',
    'Best Crop by Seed Payback',
    rankingMeta(ctx, {
      formula: 'Seed payback ratio = Ripened sell value ÷ Seed Cost (higher is faster). Seed Payback Harvests = ceiling(Seed Cost ÷ Ripened sell value), assuming the crop is sold once at Ripened.',
      seedCost: 'Required — only seed-shop plants are ranked'
    }) + rankingTable(limited(payback), ['Plant', 'Seed Cost', 'Ripened Sell Value', 'Payback Ratio', 'Harvests to Recover Seed', 'Verified'], (m) => [
      plantCell(m.plant),
      fmtNumber(m.seedCost),
      fmtNumber(m.ripenedValue),
      fmtRatio(m.paybackRatio),
      `${m.seedPaybackHarvests} harvest${m.seedPaybackHarvests === 1 ? '' : 's'} (if single-harvest)`,
      { html: statusBadge(m.plant.verification_status) }
    ]) + `<p class="coverage-note">Top 10 of ${seedShopCount} seed-shop plants. Harvest Type is not documented for any plant, so "Harvests to Recover Seed" assumes you sell the crop once at Ripened; a true multi-harvest payback cannot be calculated yet.</p>`
  );

  const profitSection = section(
    'best-profit-per-harvest',
    'Best Crop by Profit per Harvest',
    rankingMeta(ctx, {
      formula: 'Profit per harvest = Ripened sell value − Seed Cost, using one harvest at base weight, Ripened, no variant, and no mutations.',
      seedCost: 'Required — only seed-shop plants are ranked'
    }) + rankingTable(limited(profit), ['Plant', 'Ripened Sell Value', 'Seed Cost', 'Profit per Harvest', 'Payback Ratio', 'Verified'], (m) => [
      plantCell(m.plant),
      fmtNumber(m.ripenedValue),
      fmtNumber(m.seedCost),
      fmtMoney(m.profitPerHarvest),
      fmtRatio(m.paybackRatio),
      { html: statusBadge(m.plant.verification_status) }
    ]) + `<p class="coverage-note">Top 10 of ${profit.length} seed-shop plants with a documented seed cost. Full table, including plants with negative profit at base conditions, on <a href="/best-crops-for-profit/">Crop Profit Ranking</a>.</p>`
  );

  const repeatSection = section(
    'best-repeat-harvest',
    'Best Repeat-Harvest Crop',
    `<p><strong>Not ranked yet.</strong> Harvest Type is <code>null</code> for all ${metrics.length} plants in the unified dataset, so the site cannot say which crops regrow after harvest.</p>
        <ul class="answer-list">
            <li>No repeat-harvest ranking is published, because guessing which crops are multi-harvest would violate the data verification rules.</li>
            <li>An in-game harvest test (record <code>test-010</code>) is queued on the <a href="/data/verification/#records">Verification Status page</a>.</li>
            <li>Until then, the <a href="/best-crops-for-profit/">Crop Profit Ranking</a> models each seed as a single harvest at Ripened and labels that assumption explicitly.</li>
        </ul>`
  );

  const beginnerSection = section(
    'best-for-beginners',
    'Best Crop for Beginners',
    rankingMeta(ctx, {
      formula: 'Lowest Seed Cost among seed-shop plants with positive Profit per Harvest (Ripened sell value − Seed Cost &gt; 0); ties broken by name.',
      seedCost: 'Required — only seed-shop plants ranked'
    }) + rankingTable(limited(beginner, 8), ['Plant', 'Seed Cost', 'Ripened Sell Value', 'Profit per Harvest', 'Payback Ratio', 'Verified'], (m) => [
      plantCell(m.plant),
      fmtNumber(m.seedCost),
      fmtNumber(m.ripenedValue),
      fmtMoney(m.profitPerHarvest),
      fmtRatio(m.paybackRatio),
      { html: statusBadge(m.plant.verification_status) }
    ]) + `<p class="coverage-note">Corn is not in this list: with a seed cost of 100 coins and a Ripened sell value of 30 coins, it loses 70 coins per harvest at base conditions. Check <a href="/best-crops-for-profit/">Crop Profit Ranking</a> for the full profit table.</p>`
  );

  const budgetSection = section(
    'best-by-budget',
    'Best Crop by Budget',
    rankingMeta(ctx, {
      formula: 'For each seed budget, pick the seed-shop plant with Seed Cost ≤ budget that has the highest Profit per Harvest (Ripened sell value − Seed Cost); plants with negative profit are excluded.',
      seedCost: 'Budget limits the seed price directly'
    }) + dataTable({
      columns: ['Seed Budget', 'Best Crop', 'Seed Cost', 'Profit per Harvest', 'Payback Ratio'],
      rows: BUDGETS.map((budget) => {
        const best = bestForBudget(metrics, budget);
        if (!best) return [fmtMoney(budget), 'None with positive profit', '—', '—', '—'];
        return [fmtMoney(budget), plantCell(best.plant), fmtNumber(best.seedCost), fmtMoney(best.profitPerHarvest), fmtRatio(best.paybackRatio)];
      })
    }) + `<p class="coverage-note">Budgets are seed-price thresholds, not a total wallet strategy. Leftover coins are not compounded here; see the <a href="/guides/make-money-fast/">Money Making Guide</a> for budget-based strategies.</p>`
  );

  const freePackSection = section(
    'best-free-pack-crop',
    'Best Free / Seed Pack Crop',
    rankingMeta(ctx, {
      formula: 'Highest Ripened sell value among plants with no documented Seed Cost (obtained from Gardener Pack, Dawn Pack, codes, or events); ranked highest first.',
      seedCost: 'Not applicable — these plants have no documented seed price'
    }) + rankingTable(limited(freePack), ['Plant', 'Acquisition', 'Rarity', 'Ripened Sell Value', 'Seed Cost', 'Verified'], (m) => [
      plantCell(m.plant),
      escapeHtml(m.plant.acquisition || 'Not documented'),
      escapeHtml(m.plant.rarity || 'Not documented'),
      fmtNumber(m.ripenedValue),
      'Not documented',
      { html: statusBadge(m.plant.verification_status) }
    ]) + `<p class="coverage-note">All ${freePack.length} plants without a documented seed cost are listed. Pack contents and drop rates are not documented in the dataset, so this ranks only the documented plants, not the value of buying a pack.</p>`
  );

  const mutationSection = section(
    'best-under-mutations',
    'Best Crop Under Mutation Conditions',
    rankingMeta(ctx, {
      formula: `Lush (×3.0) × Gold (×5.0) × ${topMutation.name} (×${topMutation.multiplier}) applied at base weight: round(Base Value × 3.0 × 5.0 × ${topMutation.multiplier}). Single mutation only — stacking is not applied because stacking rules are unverified.`,
      ripeness: 'Lush (×3.0)',
      variant: 'Gold (×5.0)',
      mutation: `${topMutation.name} (×${topMutation.multiplier}) — highest single weather mutation; admin mutations excluded`
    }) + rankingTable(limited(mutationRanking), ['Plant', 'Base Value', 'Lush + Gold + ' + topMutation.name + ' Value', 'Base-only Ripened Value', 'Verified'], (m) => [
      plantCell(m.plant),
      fmtNumber(m.plant.base_value),
      fmtNumber(m.bestMutationValue),
      fmtNumber(m.ripenedValue),
      { html: statusBadge(m.plant.verification_status) }
    ]) + `<p class="coverage-note">Top 10 of ${metrics.length} plants. Admin-applied mutations (Tidal ×2, Galactic ×5, Nova ×6.5, Meteoric ×10, Salad ×20, Banned ×20) are excluded because they are not natural weather mutations. Adding a second mutation would require the unverified stacking rule — the <a href="/calculator/">Calculator</a> flags multi-mutation results as Unverified/Conflicting. See the <a href="/guides/mutation-stacking/">Mutation Stacking Guide</a> and <a href="/weather/">Weather Database</a>.</p>`
  );

  const howItWorks = section(
    'how-rankings-are-calculated',
    'How These Rankings Are Calculated',
    `<ol class="answer-steps">
            <li>All values come from <code>data/plants.json</code> and are calculated with the same shared formula as the <a href="/calculator/#formula">Crop Value Calculator</a>: <code>round(Base Value × Ripeness × Color Variant × Mutation × (Weight ÷ Base Weight)²)</code>.</li>
            <li>Each ranking fixes the other factors (base weight, Ripened unless stated, no variant, no mutations) so the comparison is like-for-like, and states those conditions above its table.</li>
            <li>Seed-cost rankings include only plants with a documented seed cost (${seedShopCount} plants). Pack, code, and event plants (${packCount}) are ranked separately as free / seed pack crops.</li>
            <li>Ties are broken alphabetically by plant name. Every table shows the plant's verification status.</li>
            <li>Because Harvest Type is not documented, all profit figures assume one harvest at Ripened and are labelled accordingly.</li>
        </ol>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li><strong>Data source:</strong> unified GardenHorizons.org dataset (<code>/data/plants.json</code>, <code>/data/mutations.json</code>, <code>/data/growth-stages.json</code>, <code>/data/color-variants.json</code>).</li>
            <li><strong>Verification:</strong> ${coverage.plants.verified} of ${coverage.plants.total} plant entries and ${coverage.mutations.verified} of ${coverage.mutations.total} mutation entries are Verified. Every number here is Community Reported from the Fandom Wiki until in-game tests are recorded.</li>
            <li><strong>Not modeled:</strong> multi-harvest regrowth, grow time, pack contents, drop rates, and mutation stacking. None of these are guessed.</li>
            <li><strong>Ranking formula ownership:</strong> full profit-per-harvest and seed-payback tables live on <a href="/best-crops-for-profit/">Crop Profit Ranking</a>; farming strategy lives in the <a href="/guides/make-money-fast/">Money Making Guide</a>; plant base stats live on the <a href="/plants/">Plant Database</a>.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'Rankings are computed by the build script from community-reported plant and mutation values. No in-game test has been recorded for base values, weights, seed costs, growth stages, or mutation multipliers yet.',
    evidence: `${data.verificationRecords.length} verification records exist, all pending; see /data/verification/.`,
    knownExceptions: 'Harvest Type is missing for all plants; seed cost is missing for pack, code, and event plants; mutation stacking is unverified and not used in rankings.'
  });

  const knownExceptions = section(
    'known-exceptions',
    'Known Exceptions &amp; Caveats',
    `<ul class="answer-list">
            <li>Profit per harvest and seed payback assume a single harvest at Ripened; repeat-harvest crops could earn more but cannot be identified yet.</li>
            <li>Corn has a negative profit at base conditions (seed 100 coins, Ripened sell value 30 coins) and is excluded from the beginner ranking.</li>
            <li>The mutation ranking uses only ${topMutation.name} (highest single weather mutation); combos and admin mutations are excluded.</li>
            <li>All values and rankings are Community Reported and may change after in-game verification.</li>
        </ul>`
  );

  const faqItems = [
    {
      q: 'What is the best crop in Garden Horizons?',
      a: '<p>It depends on the goal. Cabbage has the highest Ripened sell value in the documented dataset, while Beetroot and other high-value seeds lead on profit per harvest and seed payback. The tables above rank each objective separately using explicit conditions.</p>'
    },
    {
      q: 'How is the best crop by sell value calculated?',
      a: '<p>It uses the <a href="/calculator/#formula">crop value formula</a> at base weight, Ripened (×2.0), no color variant, and no mutations: <code>round(Base Value × 2.0)</code>. Weight and mutations are held constant so plants are compared fairly.</p>'
    },
    {
      q: 'Which crop pays back its seed cost fastest?',
      a: '<p>Seed payback is <code>Ripened sell value ÷ Seed Cost</code>. The highest ratios are shown in the <a href="#best-seed-payback">Best Crop by Seed Payback</a> table. This assumes a single harvest because Harvest Type is not documented yet.</p>'
    },
    {
      q: 'What is the best repeat-harvest crop in Garden Horizons?',
      a: '<p>No repeat-harvest ranking is published yet because harvest type has not been documented for any plant. The test is queued as <code>test-010</code> on the <a href="/data/verification/#records">Verification Status page</a>.</p>'
    },
    {
      q: 'What is the best crop for beginners?',
      a: '<p>The beginner ranking sorts seed-shop plants with positive profit per harvest by the lowest seed cost. Carrot (20 coins) and Onion (200 coins) have positive Ripened profit, while Corn loses coins at base conditions.</p>'
    },
    {
      q: 'What is the best crop with mutations?',
      a: `<p>Applying Lush (×3.0), Gold (×5.0), and ${topMutation.name} (×${topMutation.multiplier}) at base weight keeps the same order as base value, but multiplies the margin. Multi-mutation stacking is not used because the stacking rule is unverified. Use the <a href="/calculator/">Calculator</a> to test specific mutations on any plant.</p>`
    }
  ];

  const mainHtml = answerPage({
    h1: 'Best Crops in Garden Horizons',
    heroBadge: 'Best Crops Guide',
    heroIntro: 'Eight crop rankings, each with its own formula, fixed farming conditions, and verification status.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: sellValueSection + paybackSection + profitSection + repeatSection,
    methodology: beginnerSection + budgetSection + freePackSection + mutationSection + howItWorks + methodology,
    verification,
    knownExceptions,
    faq: faqSection(faqItems, 'Best Crops FAQ'),
    related: relatedPages(ctx, [
      { href: '/best-crops-for-profit/', title: 'Crop Profit Ranking', description: 'Full profit per harvest and seed payback tables for every seed.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Calculate any plant with custom weight, ripeness, variant, and mutations.' },
      { href: '/guides/make-money-fast/', title: 'Money Making Guide', description: 'Early, mid, and late game farming strategies by budget.' },
      { href: '/plants/', title: 'Plant Database', description: `Base value, base weight, seed cost, and details for all ${data.plants.length} plants.` },
      { href: '/seeds/', title: 'Seed Database', description: 'Every documented seed cost, source, and payback ratio.' },
      { href: '/mutations/', title: 'Mutation Database', description: 'All mutation multipliers and triggers.' }
    ]),
    changelog: dataChangelogSection(ctx)
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(ROUTE, TITLE, META_DESCRIPTION),
      faqSchema(faqItems)
    ]
  };

  return renderDocument(ctx, {
    route: ROUTE,
    title: TITLE,
    metaDescription: META_DESCRIPTION,
    jsonLd,
    mainHtml
  });
}

module.exports = {
  route: ROUTE,
  output: 'best-crops/index.html',
  group: 'pages',
  render
};
