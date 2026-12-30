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
  bySeedPayback,
  byProfitPerHarvest,
  rankingMeta,
  plantCell,
  fmtNumber,
  fmtMoney,
  fmtRatio
} = require('../lib/rankings');

const ROUTE = '/best-crops-for-profit/';
const TITLE = 'Garden Horizons Crop Profit Ranking – Profit per Harvest & Seed Payback';
const META_DESCRIPTION = 'Which Garden Horizons crops make the most profit? Full profit-per-harvest and seed payback ranking for every seed with a documented cost, using fixed conditions and the shared crop value formula.';

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const metrics = cropMetrics(data);
  const seedShop = metrics.filter((m) => m.isSeedShop);
  const profitRanking = byProfitPerHarvest(metrics);
  const paybackRanking = bySeedPayback(metrics);
  const topProfit = profitRanking[0];
  const topPayback = paybackRanking[0];
  const tiedPayback = paybackRanking.filter((m) => Math.abs(m.paybackRatio - topPayback.paybackRatio) < 1e-9);
  const paybackLeaderNames = tiedPayback.map((m) => m.plant.name).join(' and ');
  const losers = profitRanking.filter((m) => m.profitPerHarvest < 0);

  const directAnswer = directAnswerHtml([
    `${topProfit.plant.name} has the highest documented profit per harvest in Garden Horizons: ${fmtNumber(topProfit.profitPerHarvest)} coins from a ${fmtNumber(topProfit.seedCost)}-coin seed, assuming one harvest at Ripened, base weight, no color variant, and no mutations.`,
    `${paybackLeaderNames} lead seed payback at ${fmtRatio(topPayback.paybackRatio)} (Ripened sell value ÷ seed cost). All values are Community Reported and have not been verified in-game; multi-harvest income and profit per hour cannot be ranked because harvest type and grow time are not documented.`
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Plants with a documented seed cost', String(seedShop.length)],
      ['Highest profit per harvest', `${escapeHtml(topProfit.plant.name)} — ${escapeHtml(fmtMoney(topProfit.profitPerHarvest))} (seed ${escapeHtml(fmtMoney(topProfit.seedCost))})`],
      ['Highest seed payback ratio', `${escapeHtml(paybackLeaderNames)} — ${escapeHtml(fmtRatio(topPayback.paybackRatio))} (${escapeHtml(fmtNumber(topPayback.ripenedValue))} ÷ ${escapeHtml(fmtNumber(topPayback.seedCost))})`],
      ['Plants with negative base profit', `${losers.length} (${escapeHtml(losers.map((m) => m.plant.name).join(', '))})`],
      ['Profit conditions', 'Ripened (×2.0), base weight, no color variant, no mutations, single harvest'],
      ['Harvest Type', 'Not documented for any plant'],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))]
    ])
  );

  const formulaSection = section(
    'profit-formula',
    'Profit Formula',
    `<div class="formula-box">
            <p class="formula-box-label">Profit per Harvest (fixed conditions)</p>
            <p class="formula-box-code">Sell Value = round(Base Value × 2.0 × (Weight ÷ Base Weight)²)<br>Profit per Harvest = Sell Value − Seed Cost<br>Seed Payback Ratio = Sell Value ÷ Seed Cost</p>
        </div>
        <ul class="answer-list">
            <li>Ripeness is fixed at Ripened (×2.0); color variant is None (×1.0); no mutation is applied; weight equals the plant's base weight so the weight factor is ×1.</li>
            <li>Seed Cost is subtracted once per harvest. Because Harvest Type is not documented, the model assumes the plant is harvested and sold once.</li>
            <li>Pack, code, and event plants have no documented Seed Cost, so they are excluded from this ranking and listed on <a href="/best-crops/#best-free-pack-crop">Best Crops</a> instead.</li>
            <li>The full formula with weight, variant, and mutation factors is explained in <a href="/calculator/#formula">Calculation Methodology</a>.</li>
        </ul>`
  );

  const profitSection = section(
    'profit-per-harvest',
    'Full Profit per Harvest Ranking',
    rankingMeta(ctx, {
      formula: 'Profit per Harvest = Ripened sell value − Seed Cost; sorted highest first, including plants with negative profit.'
    }) + dataTable({
      columns: ['Rank', 'Plant', 'Seed Cost', 'Ripened Sell Value', 'Profit per Harvest', 'Payback Ratio', 'Harvests to Recover Seed', 'Verified'],
      rows: profitRanking.map((m, index) => [
        String(index + 1),
        plantCell(m.plant),
        fmtNumber(m.seedCost),
        fmtNumber(m.ripenedValue),
        fmtMoney(m.profitPerHarvest),
        fmtRatio(m.paybackRatio),
        `${m.seedPaybackHarvests} harvest${m.seedPaybackHarvests === 1 ? '' : 's'} (if single-harvest)`,
        { html: statusBadge(m.plant.verification_status) }
      ]),
      className: 'rank-table'
    }) + `<p class="coverage-note">All ${seedShop.length} seed-shop plants are listed. Negative profit means the Ripened crop value is below the seed cost at base conditions; those plants only pay off with higher weight, higher ripeness, color variants, or mutations. Use the <a href="/calculator/">Calculator</a> to test those factors.</p>`
  );

  const paybackSection = section(
    'seed-payback-ranking',
    'Seed Payback Ranking',
    rankingMeta(ctx, {
      formula: 'Seed Payback Ratio = Ripened sell value ÷ Seed Cost (higher is faster); sorted highest first.'
    }) + dataTable({
      columns: ['Rank', 'Plant', 'Seed Cost', 'Ripened Sell Value', 'Payback Ratio', 'Harvests to Recover Seed', 'Verified'],
      rows: paybackRanking.map((m, index) => [
        String(index + 1),
        plantCell(m.plant),
        fmtNumber(m.seedCost),
        fmtNumber(m.ripenedValue),
        fmtRatio(m.paybackRatio),
        `${m.seedPaybackHarvests} harvest${m.seedPaybackHarvests === 1 ? '' : 's'} (if single-harvest)`,
        { html: statusBadge(m.plant.verification_status) }
      ]),
      className: 'rank-table'
    })
  );

  const missingSection = section(
    'not-ranked',
    'Profit Metrics That Are Not Ranked Yet',
    `<ul class="answer-list">
            <li><strong>Profit per hour:</strong> grow time is not recorded in the dataset for any plant, so time-based profit cannot be calculated without guessing.</li>
            <li><strong>Multi-harvest profit:</strong> Harvest Type is <code>null</code> for all plants. A repeat-harvest crop could recover its seed cost from the first harvest and earn pure profit afterwards, but which crops regrow is unverified.</li>
            <li><strong>Mutation-adjusted profit:</strong> single-mutation values can be calculated in the <a href="/calculator/">Calculator</a>, but stacking two mutations is unverified and flagged as Conflicting, so it is not used in profit rankings.</li>
        </ul>
        <p>These gaps are tracked as pending verification records on the <a href="/data/verification/#records">Verification Status page</a>.</p>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Data Status',
    `<ul class="answer-list">
            <li>Every value is generated from <code>data/plants.json</code> by <code>node scripts/build.js</code> using the shared calculation core (<code>calculator/calculator-core.js</code>).</li>
            <li>${coverage.plants.verified} of ${coverage.plants.total} plant entries are Verified; all values are currently Community Reported from the Fandom Wiki.</li>
            <li>Ties are broken alphabetically by plant name.</li>
            <li>Rankings are a like-for-like base comparison, not a guarantee of in-game earnings. Update history is on the <a href="/data/changelog/">Data Changelog</a>.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'Profit and payback are computed from community-reported base values, base weights, and seed costs. No in-game sale has been recorded yet.',
    evidence: 'No in-game test evidence recorded; see /data/verification/.',
    knownExceptions: 'Harvest type and grow time are undocumented; negative-profit plants only become profitable with weight, ripeness, variants, or mutations.'
  });

  const faqItems = [
    {
      q: 'Which crop makes the most profit in Garden Horizons?',
      a: `<p>At base conditions (Ripened, base weight, no variant, no mutation, single harvest), ${escapeHtml(topProfit.plant.name)} has the highest documented profit per harvest: ${escapeHtml(fmtMoney(topProfit.profitPerHarvest))} after a ${escapeHtml(fmtMoney(topProfit.seedCost))} seed cost.</p>`
    },
    {
      q: 'Which Garden Horizons seed pays back fastest?',
      a: `<p>${escapeHtml(paybackLeaderNames)} have the highest documented payback ratio at ${escapeHtml(fmtRatio(topPayback.paybackRatio))}: the Ripened sell value (${escapeHtml(fmtMoney(topPayback.ripenedValue))}) is ${escapeHtml(fmtRatio(topPayback.paybackRatio))} the seed cost (${escapeHtml(fmtMoney(topPayback.seedCost))}).</p>`
    },
    {
      q: 'Why do some crops show negative profit?',
      a: `<p>Some seeds cost more than the crop sells for at Ripened and base weight. Corn, for example, costs 100 coins and sells for 30 coins at Ripened. Those crops only become profitable with higher weight, Lush ripeness, Gold variants, or mutations.</p>`
    },
    {
      q: 'Does this ranking include multi-harvest profit?',
      a: '<p>No. Harvest Type is not documented for any plant yet, so every profit figure assumes a single harvest at Ripened. The test is queued as <code>test-010</code> on the <a href="/data/verification/#records">Verification Status page</a>.</p>'
    },
    {
      q: 'How is seed payback calculated?',
      a: '<p>Seed payback ratio is <code>Ripened sell value ÷ Seed Cost</code>. Higher is faster. "Harvests to Recover Seed" is <code>ceiling(Seed Cost ÷ Ripened sell value)</code> and assumes each harvest is sold at Ripened.</p>'
    },
    {
      q: 'Where can I see profit with mutations or custom weight?',
      a: '<p>Use the <a href="/calculator/">Crop Value Calculator</a>: select a plant, adjust weight, ripeness, and color variant, and add one mutation. Two or more mutations are calculated with an unverified additive assumption and clearly labelled.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Crop Profit Ranking',
    heroBadge: 'Profit Ranking',
    heroIntro: 'Profit per harvest and seed payback for every documented seed, with fixed conditions and the formula shown.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: formulaSection + profitSection + paybackSection + missingSection,
    methodology,
    verification,
    faq: faqSection(faqItems, 'Crop Profit FAQ'),
    related: relatedPages(ctx, [
      { href: '/best-crops/', title: 'Best Crops', description: 'Rankings by sell value, payback, profit, budget, packs, and mutations.' },
      { href: '/guides/make-money-fast/', title: 'Money Making Guide', description: 'Turn the profit rankings into early, mid, and late game strategies.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Model custom weight, ripeness, variants, and mutations.' },
      { href: '/seeds/', title: 'Seed Database', description: 'Every documented seed cost and acquisition source.' },
      { href: '/plants/', title: 'Plant Database', description: `All ${data.plants.length} plants with base value and base weight.` },
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Track changes to the underlying profit data.' }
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
  output: 'best-crops-for-profit/index.html',
  group: 'pages',
  render
};
