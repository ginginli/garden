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
  rankingMeta,
  plantCell,
  fmtNumber,
  fmtMoney,
  fmtRatio
} = require('../lib/rankings');

const ROUTE = '/seeds/';
const TITLE = 'Garden Horizons Seeds List – Seed Costs, Sources & Payback';
const META_DESCRIPTION = 'All Garden Horizons seeds with documented seed cost, acquisition source, Ripened sell value, profit per harvest, and seed payback ratio. Pack, code, and event plants are listed separately.';

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const metrics = cropMetrics(data);
  const buyable = metrics.filter((m) => m.isSeedShop).sort((a, b) => a.seedCost - b.seedCost);
  const nonBuyable = metrics.filter((m) => !m.isSeedShop).sort((a, b) => b.plant.base_value - a.plant.base_value);
  const cheapest = buyable[0];
  const priciest = buyable[buyable.length - 1];
  const bestPayback = [...buyable].sort((a, b) => b.paybackRatio - a.paybackRatio)[0];

  const directAnswer = directAnswerHtml([
    `Garden Horizons has ${buyable.length} seeds with a documented Seed Cost in the GardenHorizons.org Seed Database, ranging from ${fmtNumber(cheapest.seedCost)} coins (${cheapest.plant.name}) to ${fmtNumber(priciest.seedCost)} coins (${priciest.plant.name}).`,
    `Another ${nonBuyable.length} plants are obtained from Gardener Pack, Dawn Pack, codes, or events and have no documented seed price. All costs are Community Reported and have not been verified in-game yet.`
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Seeds with documented cost', String(buyable.length)],
      ['Plants without documented seed cost', String(nonBuyable.length)],
      ['Cheapest documented seed', `${escapeHtml(cheapest.plant.name)} — ${escapeHtml(fmtMoney(cheapest.seedCost))}`],
      ['Most expensive documented seed', `${escapeHtml(priciest.plant.name)} — ${escapeHtml(fmtMoney(priciest.seedCost))}`],
      ['Highest seed payback ratio', `${escapeHtml(bestPayback.plant.name)} — ${escapeHtml(fmtRatio(bestPayback.paybackRatio))} (Ripened value ÷ seed cost)`],
      ['Seed payback conditions', 'Ripened (×2.0), base weight, no color variant, no mutations, single harvest'],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')]
    ])
  );

  const buyableTable = section(
    'seed-costs',
    'Seed Costs & Payback',
    rankingMeta(ctx, {
      formula: 'Payback Ratio = Ripened sell value ÷ Seed Cost; Profit per Harvest = Ripened sell value − Seed Cost; sorted by Seed Cost from lowest to highest. Ripened sell value = round(Base Value × 2.0) at base weight, no variant, no mutation.'
    }) + dataTable({
      caption: `All ${buyable.length} seed-shop seeds with a documented Seed Cost`,
      columns: ['Seed / Plant', 'Seed Cost', 'Rarity', 'Base Value', 'Ripened Sell Value', 'Profit per Harvest', 'Payback Ratio', 'Acquisition', 'Verified'],
      rows: buyable.map((m) => [
        plantCell(m.plant),
        fmtNumber(m.seedCost),
        escapeHtml(m.plant.rarity || 'Not documented'),
        fmtNumber(m.plant.base_value),
        fmtNumber(m.ripenedValue),
        fmtMoney(m.profitPerHarvest),
        fmtRatio(m.paybackRatio),
        escapeHtml(m.plant.acquisition || 'Not documented'),
        { html: statusBadge(m.plant.verification_status) }
      ])
    }) + `<p class="coverage-note">Payback assumes one harvest at Ripened because Harvest Type is not documented for any plant. Seeds with negative profit at base conditions only pay off with higher weight, ripeness, color variants, or mutations; see <a href="/best-crops-for-profit/">Crop Profit Ranking</a>.</p>`
  );

  const nonBuyableTable = section(
    'pack-and-free-plants',
    'Pack, Code &amp; Event Plants (No Documented Seed Cost)',
    dataTable({
      caption: `All ${nonBuyable.length} plants without a documented Seed Cost`,
      columns: ['Plant', 'Acquisition', 'Rarity', 'Base Value', 'Ripened Sell Value', 'Seed Cost', 'Verified'],
      rows: nonBuyable.map((m) => [
        plantCell(m.plant),
        escapeHtml(m.plant.acquisition || 'Not documented'),
        escapeHtml(m.plant.rarity || 'Not documented'),
        fmtNumber(m.plant.base_value),
        fmtNumber(m.ripenedValue),
        'Not documented',
        { html: statusBadge(m.plant.verification_status) }
      ])
    }) + `<p class="coverage-note">Pack prices, pack contents, code redemption limits, and event durations are not documented in the dataset and are not estimated. See the <a href="/codes/">Codes page</a> for active code information.</p>`
  );

  const howItWorks = section(
    'how-seed-cost-works',
    'How Seed Cost Affects Farming Decisions',
    `<ol class="answer-steps">
            <li>Seed Cost is subtracted once from the crop's sell value to get <strong>profit per harvest</strong>: <code>round(Base Value × Ripeness × Variant × Mutation × (Weight ÷ Base Weight)²) − Seed Cost</code>.</li>
            <li><strong>Payback ratio</strong> is <code>Ripened sell value ÷ Seed Cost</code>. A ratio above 1.00× means the first Ripened harvest returns more than the seed cost.</li>
            <li>Harvests to recover a seed cost = <code>ceiling(Seed Cost ÷ Ripened sell value)</code>. This is only meaningful for multi-harvest crops, and Harvest Type is not documented yet.</li>
            <li>Budget planning uses seed-price thresholds: see <a href="/best-crops/#best-by-budget">Best Crop by Budget</a> and the <a href="/guides/make-money-fast/">Money Making Guide</a>.</li>
            <li>Open any seed in the <a href="/calculator/?plant=carrot">Calculator</a> to model weight, ripeness, variants, and mutations.</li>
        </ol>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>Generated from <code>data/plants.json</code> by <code>node scripts/build.js</code>; seed costs come from the legacy calculator data whose source is the Fandom Wiki.</li>
            <li>${coverage.plants.verified} of ${coverage.plants.total} plant entries are Verified; all seed costs are Community Reported.</li>
            <li>No seed cost is invented for pack, code, or event plants; they are listed separately with "Not documented".</li>
            <li>Grow times, harvest types, pack contents, and restock timers are not documented.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'No in-game seed shop price test has been recorded yet. Seed costs were migrated from legacy calculator data sourced from the Fandom Wiki.',
    evidence: 'Pending test test-009 covers plant seed cost; see /data/verification/.',
    knownExceptions: 'Pack, code, and event plants have no documented seed price; harvest type is undocumented so payback assumes one harvest.'
  });

  const faqItems = [
    {
      q: 'How much do seeds cost in Garden Horizons?',
      a: `<p>Documented Seed Shop prices range from ${fmtNumber(cheapest.seedCost)} coins (${cheapest.plant.name}) to ${fmtNumber(priciest.seedCost)} coins (${priciest.plant.name}). See the full table above for all ${buyable.length} documented seed costs. These prices are Community Reported and not yet verified in-game.</p>`
    },
    {
      q: 'Which seed is the cheapest in Garden Horizons?',
      a: `<p>${cheapest.plant.name} is the cheapest documented seed at ${fmtNumber(cheapest.seedCost)} coins. It sells for ${fmtNumber(cheapest.ripenedValue)} coins at Ripened, a ${fmtNumber(cheapest.profitPerHarvest)}-coin profit and ${fmtRatio(cheapest.paybackRatio)} payback ratio.</p>`
    },
    {
      q: 'Which seed pays back fastest?',
      a: `<p>${bestPayback.plant.name} has the highest documented payback ratio at ${fmtRatio(bestPayback.paybackRatio)}: ${fmtNumber(bestPayback.ripenedValue)} coins at Ripened from a ${fmtNumber(bestPayback.seedCost)}-coin seed. Payback assumes a single Ripened harvest.</p>`
    },
    {
      q: 'Why do some plants have no seed cost?',
      a: `<p>${nonBuyable.length} plants come from Gardener Pack, Dawn Pack, codes, or events rather than a Seed Shop. Their price is not documented in the dataset, so the column shows "Not documented" instead of a guess.</p>`
    },
    {
      q: 'Is the seed price from the Fandom Wiki verified?',
      a: '<p>No. Every seed cost is Community Reported. A value copied from a wiki is not marked Verified until an in-game screenshot or recording is recorded with game version and tester details via the verification CLI.</p>'
    },
    {
      q: 'How do I calculate profit for a specific seed?',
      a: '<p>Use the <a href="/calculator/">Crop Value Calculator</a> for the sell value, then subtract the seed cost from this table. The <a href="/best-crops-for-profit/">Crop Profit Ranking</a> shows profit per harvest and payback for every seed.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Seed Database',
    heroBadge: 'Seed Database',
    heroIntro: 'Seed costs, acquisition sources, Ripened sell value, profit per harvest, and payback ratio for every documented Garden Horizons seed.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: buyableTable + nonBuyableTable,
    methodology: howItWorks + methodology,
    verification,
    faq: faqSection(faqItems, 'Seed Database FAQ'),
    related: relatedPages(ctx, [
      { href: '/best-crops-for-profit/', title: 'Crop Profit Ranking', description: 'Profit per harvest and seed payback for every seed.' },
      { href: '/best-crops/', title: 'Best Crops', description: 'Best crops by sell value, beginner budget, packs, and mutations.' },
      { href: '/guides/make-money-fast/', title: 'Money Making Guide', description: 'Budget tiers and farming strategies.' },
      { href: '/plants/', title: 'Plant Database', description: `All ${data.plants.length} plants with base value and base weight.` },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Calculate crop value with weight, ripeness, variant, and mutations.' },
      { href: '/codes/', title: 'Garden Horizons Codes', description: 'Active codes and rewards.' }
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
  output: 'seeds/index.html',
  group: 'pages',
  render
};
