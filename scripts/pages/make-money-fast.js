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
  cropValue,
  bySeedPayback,
  byProfitPerHarvest,
  bestForBudget,
  highestWeatherMutation,
  plantCell,
  fmtNumber,
  fmtMoney,
  fmtRatio
} = require('../lib/rankings');

const ROUTE = '/guides/make-money-fast/';
const TITLE = 'How to Make Money Fast in Garden Horizons – Farming Strategies & Profit Math';
const META_DESCRIPTION = 'Fastest way to make money in Garden Horizons by budget and game stage: profit per harvest, seed payback, mutation profit, and the exact crop profit formula. All strategies use the unified data source with verification status shown.';

const BUDGETS = [100, 200, 1000, 5000, 50000, 200000, 1000000];

function budgetTable(metrics) {
  return dataTable({
    columns: ['Seed Budget', 'Best Crop at Base Conditions', 'Seed Cost', 'Profit per Harvest', 'Payback Ratio'],
    rows: BUDGETS.map((budget) => {
      const best = bestForBudget(metrics, budget);
      if (!best) return [fmtMoney(budget), 'No seed with positive base profit', '—', '—', '—'];
      return [fmtMoney(budget), plantCell(best.plant), fmtNumber(best.seedCost), fmtMoney(best.profitPerHarvest), fmtRatio(best.paybackRatio)];
    })
  });
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const metrics = cropMetrics(data);
  const seedShop = metrics.filter((m) => m.isSeedShop);
  const profitRanking = byProfitPerHarvest(metrics);
  const paybackRanking = bySeedPayback(metrics);
  const topPayback = paybackRanking[0];
  const paybackLeaderNames = paybackRanking.filter((m) => Math.abs(m.paybackRatio - topPayback.paybackRatio) < 1e-9).map((m) => m.plant.name).join(' and ');
  const earlySeeds = seedShop.filter((m) => m.seedCost <= 500);
  const midSeeds = seedShop.filter((m) => m.seedCost > 500 && m.seedCost <= 20000);
  const lateSeeds = seedShop.filter((m) => m.seedCost > 20000).sort((a, b) => a.seedCost - b.seedCost);
  const topEarly = earlySeeds.filter((m) => m.profitPerHarvest > 0).sort((a, b) => b.profitPerHarvest - a.profitPerHarvest)[0];
  const topMid = midSeeds.filter((m) => m.profitPerHarvest > 0).sort((a, b) => b.profitPerHarvest - a.profitPerHarvest)[0];
  const latePositive = lateSeeds.filter((m) => m.profitPerHarvest > 0);
  const onion = data.plants.find((p) => p.id === 'onion');
  const onionBase = cropValue(data, onion, { ripenessMultiplier: 2 });
  const onionFoggy = cropValue(data, onion, { ripenessMultiplier: 2, mutationIds: ['foggy'] });
  const onionLush = cropValue(data, onion, { ripenessMultiplier: 3 });
  const onionGold = cropValue(data, onion, { ripenessMultiplier: 2, variantId: 'gold' });
  const onionLushGold = cropValue(data, onion, { ripenessMultiplier: 3, variantId: 'gold' });
  const topMutation = highestWeatherMutation(data);
  const onionTopMutation = cropValue(data, onion, { ripenessMultiplier: 2, mutationIds: [topMutation.id] });
  const onionSeed = onion.seed_cost;

  const directAnswer = directAnswerHtml([
    'The fastest way to make money in Garden Horizons depends on your available seed budget, harvest cycle, crop selling value, and whether you can repeatedly harvest the same plant.',
    `At base conditions (Ripened, base weight, no variant, no mutation, single harvest), ${profitRanking[0].plant.name} has the highest documented profit per harvest (${fmtNumber(profitRanking[0].profitPerHarvest)} coins), and ${paybackLeaderNames} lead seed payback at ${fmtRatio(topPayback.paybackRatio)}. All values are Community Reported and not yet verified in-game.`
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Fastest early-game seed (≤500 coins)', topEarly ? `${escapeHtml(topEarly.plant.name)} — ${escapeHtml(fmtMoney(topEarly.profitPerHarvest))} profit per harvest` : 'None'],
      ['Best mid-game seed (501–20,000 coins)', topMid ? `${escapeHtml(topMid.plant.name)} — ${escapeHtml(fmtMoney(topMid.profitPerHarvest))} profit per harvest` : 'None'],
      ['Late-game seeds (>20,000 coins) with positive base profit', latePositive.length === 0 ? 'None at base conditions' : String(latePositive.length)],
      ['Highest single weather mutation', `${escapeHtml(topMutation.name)} ×${escapeHtml(topMutation.multiplier)}`],
      ['Harvest Type / Grow Time', 'Not documented'],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')]
    ])
  );

  const budgetSection = section(
    'best-farming-method-by-budget',
    'Best Farming Method by Budget',
    `<p>Each row picks the seed-shop plant within the budget that has the highest documented profit per harvest at Ripened, base weight, no variant, and no mutations. Negative-profit plants are excluded.</p>
        ${budgetTable(metrics)}
        <p class="coverage-note">A budget is a seed-price ceiling, not a full strategy: the table does not compound leftover coins or assume you can afford only one seed. Full tables are on <a href="/best-crops-for-profit/">Crop Profit Ranking</a>.</p>`
  );

  const earlySection = section(
    'best-early-game-farming-strategy',
    'Best Early Game Farming Strategy',
    `<p><strong>Strategy:</strong> buy the highest-profit seed you can afford within the early budget (seed cost ≤ 500 coins), sell at Ripened, then reinvest until you can afford a Beetroot seed.</p>
        <ul class="answer-list">
            <li><strong>${escapeHtml(topEarly.plant.name)}</strong> (seed ${fmtMoney(topEarly.seedCost)}): Ripened sell value ${fmtMoney(topEarly.ripenedValue)}, profit ${fmtMoney(topEarly.profitPerHarvest)} per harvest, payback ratio ${fmtRatio(topEarly.paybackRatio)}.</li>
            <li><strong>Carrot</strong> (seed 20 coins): Ripened sell value 60 coins, profit 40 coins, payback ratio 3.00× — the lowest entry cost.</li>
            <li><strong>Avoid Corn early:</strong> seed 100 coins but Ripened sell value is only 30 coins, a loss of 70 coins at base conditions.</li>
            <li>Waiting for Ripened doubles the Unripe sell value (×2.0 vs ×1.0) at no extra seed cost, so never sell immediately unless you need the coins for the next seed.</li>
        </ul>
        <p class="coverage-note">Early-game numbers assume single harvest and base weight because harvest type and grow time are not documented.</p>`
  );

  const midSection = section(
    'best-mid-game-farming-strategy',
    'Best Mid Game Farming Strategy',
    `<p><strong>Strategy:</strong> move to seeds between 501 and 20,000 coins. Only two documented seeds in this range have positive base profit, so check payback before spending.</p>
        <ul class="answer-list">
            <li><strong>${topMid ? escapeHtml(topMid.plant.name) : 'None'}</strong>${topMid ? ` (seed ${fmtMoney(topMid.seedCost)}): Ripened sell value ${fmtMoney(topMid.ripenedValue)}, profit ${fmtMoney(topMid.profitPerHarvest)}, payback ratio ${fmtRatio(topMid.paybackRatio)}.` : ''}</li>
            <li><strong>Wheat</strong> (seed 12,000 coins): Ripened sell value 14,400 coins, profit 2,400 coins, payback ratio 1.20×.</li>
            <li><strong>Check break-even first:</strong> Tomato (seed 4,000, Ripened 120), Strawberry (seed 800, Ripened 64), Mushroom (seed 1,500, Ripened 80), Apple (seed 7,000, Ripened 540), and Rose (seed 10,000, Ripened 640) all lose coins at base conditions. They need Gold variants, Lush ripeness, weight, or mutations to break even.</li>
            <li>See the full list on <a href="/best-crops-for-profit/#profit-per-harvest">Crop Profit Ranking</a> before buying a mid-game seed.</li>
        </ul>`
  );

  const lateSection = section(
    'best-late-game-farming-strategy',
    'Best Late Game Farming Strategy',
    `<p><strong>Strategy:</strong> late-game seeds cost more than their base Ripened value, so profit depends on multipliers rather than the seed alone. Compare the break-even multiplier (Seed Cost ÷ Ripened sell value) with the multipliers you can reliably apply.</p>
        ${lateSeeds.length === 0 ? '<p>No late-game seeds are documented yet.</p>' : dataTable({
          columns: ['Plant', 'Seed Cost', 'Ripened Sell Value', 'Base Profit', 'Break-even Multiplier Needed', 'Verified'],
          rows: lateSeeds.map((m) => [
            plantCell(m.plant),
            fmtNumber(m.seedCost),
            fmtNumber(m.ripenedValue),
            fmtMoney(m.profitPerHarvest),
            `${fmtRatio(m.seedCost / m.ripenedValue)} (seed cost ÷ Ripened value)`,
            { html: statusBadge(m.plant.verification_status) }
          ])
        })}
        <ul class="answer-list">
            <li><strong>Cabbage</strong> needs ×1.25 over its Ripened value: Lush ripeness alone (×3.0) turns 120,000 into 360,000 against a 150,000 seed cost, and Gold (×5.0) multiplies it further.</li>
            <li><strong>Cherry</strong> needs ×62.5: even Lush + Gold (×15.0) only reaches 240,000 against a 1,000,000 seed cost, so it needs verified high mutations or much larger weight. Do not assume it is profitable.</li>
            <li>Weight matters quadratically: doubling crop weight multiplies value by ×4 at any rarity.</li>
            <li>Multi-mutation stacking is unverified. The <a href="/calculator/">Calculator</a> labels two or more mutations as Unverified/Conflicting.</li>
        </ul>`
  );

  const harvestSection = section(
    'single-vs-multi-harvest',
    'Single Harvest vs Multi Harvest',
    `<p><strong>Cannot be determined yet.</strong> Harvest Type is <code>null</code> for all ${metrics.length} plants, so the dataset does not say which crops are single-harvest or multi-harvest.</p>
        <ul class="answer-list">
            <li>If a crop is multi-harvest, the first sale recovers the seed cost and later harvests add profit, which changes the best money strategy.</li>
            <li>Because that is unconfirmed, every calculation on this page assumes one harvest and labels it as such.</li>
            <li>Test <code>test-010</code> is queued on the <a href="/data/verification/#records">Verification Status page</a>; the ranking will be updated once harvest type is verified.</li>
        </ul>`
  );

  const paybackSection = section(
    'best-crops-for-seed-payback',
    'Best Crops for Seed Payback',
    `<p>Seed payback ratio = Ripened sell value ÷ Seed Cost. Top 8 seed-shop plants:</p>
        ${dataTable({
          columns: ['Rank', 'Plant', 'Seed Cost', 'Ripened Sell Value', 'Payback Ratio'],
          rows: paybackRanking.slice(0, 8).map((m, index) => [
            String(index + 1),
            plantCell(m.plant),
            fmtNumber(m.seedCost),
            fmtNumber(m.ripenedValue),
            fmtRatio(m.paybackRatio)
          ]),
          className: 'rank-table'
        })}
        <p class="coverage-note">Full table for all ${seedShop.length} seeds on <a href="/best-crops-for-profit/#seed-payback-ranking">Seed Payback Ranking</a>.</p>`
  );

  const perHourSection = section(
    'best-crops-for-profit-per-hour',
    'Best Crops for Profit per Hour',
    `<p><strong>Not ranked yet.</strong> Grow time is not recorded in the dataset for any plant, so profit per hour cannot be calculated.</p>
        <ul class="answer-list">
            <li>The intended formula is <code>Profit per Hour = Profit per Harvest × (3600 ÷ grow time in seconds)</code>.</li>
            <li>Without grow time, ranking crops by profit per hour would require guessing growth durations, which the site does not do.</li>
            <li>Until grow time is tested, use <a href="/best-crops-for-profit/#profit-per-harvest">Profit per Harvest</a> and <a href="/best-crops-for-profit/#seed-payback-ranking">Seed Payback</a> as the available measures.</li>
        </ul>`
  );

  const mutationSection = section(
    'how-mutations-affect-profit',
    'How Mutations Affect Profit',
    `<p>Mutations multiply the crop's sell value, so for a seed with positive profit they increase profit by the same multiplier. Using Onion (seed ${fmtMoney(onionSeed)}, base value ${fmtNumber(onion.base_value)}) as an example:</p>
        <div class="example-grid">
            <div class="example-card"><h4>Ripened, no mutation</h4><p>Sell value: ${fmtMoney(onionBase)}</p><p>Profit: ${fmtMoney(onionBase - onionSeed)}</p></div>
            <div class="example-card"><h4>Ripened + Foggy (×1.25)</h4><p>Sell value: ${fmtMoney(onionFoggy)}</p><p>Profit: ${fmtMoney(onionFoggy - onionSeed)}</p></div>
            <div class="example-card"><h4>Lush, no mutation</h4><p>Sell value: ${fmtMoney(onionLush)}</p><p>Profit: ${fmtMoney(onionLush - onionSeed)}</p></div>
            <div class="example-card"><h4>Ripened + Gold (×5.0)</h4><p>Sell value: ${fmtMoney(onionGold)}</p><p>Profit: ${fmtMoney(onionGold - onionSeed)}</p></div>
            <div class="example-card"><h4>Lush + Gold (×15.0)</h4><p>Sell value: ${fmtMoney(onionLushGold)}</p><p>Profit: ${fmtMoney(onionLushGold - onionSeed)}</p></div>
            <div class="example-card"><h4>Ripened + ${escapeHtml(topMutation.name)} (×${escapeHtml(topMutation.multiplier)})</h4><p>Sell value: ${fmtMoney(onionTopMutation)}</p><p>Profit: ${fmtMoney(onionTopMutation - onionSeed)}</p></div>
        </div>
        <ul class="answer-list">
            <li>Weather mutations are single multipliers: ${data.mutations.filter((m) => m.mutation_type === 'weather').map((m) => `${escapeHtml(m.name)} ×${escapeHtml(m.multiplier)}`).join(', ')} (all Community Reported).</li>
            <li>Admin mutations (Salad ×20, Banned ×20, Meteoric ×10, Nova ×6.5, Galactic ×5, Tidal ×2) are admin-applied and are not part of normal farming income.</li>
            <li>Combining two mutations is unverified: additive and multiplicative stacking produce different results. See the <a href="/guides/mutation-stacking/">Mutation Stacking Guide</a> and <a href="/mutations/">Mutation Database</a>.</li>
            <li>For a negative-profit seed, mutations can turn a loss into a profit: Cabbage at Lush (×3.0) sells for 360,000 against a 150,000 seed cost.</li>
        </ul>`
  );

  const calculateSection = section(
    'how-to-calculate-crop-profit',
    'How to Calculate Crop Profit',
    `<ol class="answer-steps">
            <li><strong>Sell value:</strong> <code>round(Base Value × Ripeness × Color Variant × Mutation × (Weight ÷ Base Weight)²)</code>.</li>
            <li><strong>Profit per harvest:</strong> <code>Sell value − Seed Cost</code>. Plants without a documented seed cost cannot be compared this way.</li>
            <li><strong>Seed payback:</strong> <code>Sell value ÷ Seed Cost</code>; higher is faster. Harvests to recover seed = <code>ceiling(Seed Cost ÷ Sell value)</code>.</li>
            <li>Enter your plant and conditions in the <a href="/calculator/">Crop Value Calculator</a>; the formula breakdown shows each factor and its source.</li>
        </ol>`
  );

  const mistakesSection = section(
    'common-farming-mistakes',
    'Common Farming Mistakes',
    `<ul class="answer-list">
            <li>Buying Corn early: seed 100 coins, Ripened sell value 30 coins — a 70-coin loss at base conditions.</li>
            <li>Ignoring seed cost when comparing crops: high sell value does not mean high profit (Cabbage sells for 120,000 at Ripened but costs 150,000).</li>
            <li>Assuming two mutations stack additively or multiplicatively: stacking is unverified and sources conflict.</li>
            <li>Selling at Unripe: Ripened doubles value (×2.0) and Lush triples it (×3.0) for free.</li>
            <li>Ignoring weight: the weight factor is squared, so doubling weight quadruples value.</li>
            <li>Expecting a profit-per-hour answer without grow times, or a repeat-harvest answer without documented harvest types — both are currently unknown.</li>
            <li>Treating Community Reported numbers as verified: 0 of ${coverage.plants.total} plant entries and 0 of ${coverage.mutations.total} mutation entries are Verified so far.</li>
        </ul>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>All strategies are computed from <code>data/plants.json</code> and <code>data/mutations.json</code> with the shared calculation core.</li>
            <li>Profit and payback assume one harvest at Ripened, base weight, no color variant, and no mutations unless a section says otherwise.</li>
            <li>Early, mid, and late game tiers are defined by seed price: ≤500 coins, 501–20,000 coins, and &gt;20,000 coins.</li>
            <li>Grow time, harvest type, pack contents, and drop rates are not documented and are not estimated.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'Strategies are derived mathematically from community-reported base values, weights, seed costs, ripeness, variants, and mutation multipliers. No in-game test has been recorded yet.',
    evidence: `${data.verificationRecords.length} verification records exist, all pending; see /data/verification/.`,
    knownExceptions: 'Harvest type and grow time are missing; seed costs are missing for pack, code, and event plants; mutation stacking is unverified.'
  });

  const faqItems = [
    {
      q: 'What is the fastest way to make money in Garden Horizons?',
      a: `<p>At base conditions, Onion (seed 200 coins, Ripened sell value 440 coins, profit 240 coins) is the best profitable seed in the ≤500-coin tier, and Beetroot (seed 2,500 coins, profit 5,000 coins) is the best in the mid-game tier. Late-game seeds cost more than their base Ripened value and need Lush, Gold, weight, or mutations to profit.</p>`
    },
    {
      q: 'Which crop should a beginner farm first?',
      a: '<p>Carrot needs only 20 coins and returns 60 coins at Ripened (40 coins profit, 3.00× payback). Onion is the next step at 200 coins (240 coins profit). Avoid Corn: it loses 70 coins at base conditions.</p>'
    },
    {
      q: 'Do mutations increase profit?',
      a: `<p>Yes, mutations multiply sell value. Onion jumps from ${fmtNumber(onionBase)} coins at Ripened to ${fmtNumber(onionGold)} coins with Gold (×5.0) and ${fmtNumber(onionTopMutation)} coins with ${topMutation.name} (×${topMutation.multiplier}). Combining mutations is unverified and is not recommended as a guaranteed strategy.</p>`
    },
    {
      q: 'Why is there no profit per hour ranking?',
      a: '<p>Profit per hour needs grow time, and grow time is not documented for any plant in the dataset. Ranking by profit per hour would require guessing growth durations, so only profit per harvest and seed payback are published.</p>'
    },
    {
      q: 'Is Cabbage profitable to farm?',
      a: '<p>Not at base conditions: seed 150,000 coins vs Ripened sell value 120,000 coins. It becomes profitable with a 1.25× multiplier over Ripened value — Lush (×3.0) already gives 360,000 coins — but those multipliers are Community Reported, not verified.</p>'
    },
    {
      q: 'How do I calculate profit for a specific crop and weight?',
      a: '<p>Use the <a href="/calculator/">Crop Value Calculator</a> to get the sell value for your plant, weight, ripeness, variant, and mutation, then subtract the seed cost. The <a href="/best-crops-for-profit/">Crop Profit Ranking</a> lists seed costs for every documented seed.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'How to Make Money Fast in Garden Horizons',
    heroBadge: 'Money Making Guide',
    heroIntro: 'Budget tiers, early-to-late game strategies, mutation math, and the profit formula — with explicit conditions and data caveats.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: budgetSection + earlySection + midSection + lateSection,
    methodology: harvestSection + paybackSection + perHourSection + mutationSection + calculateSection + mistakesSection + methodology,
    verification,
    faq: faqSection(faqItems, 'Money Making FAQ'),
    related: relatedPages(ctx, [
      { href: '/best-crops-for-profit/', title: 'Crop Profit Ranking', description: 'Full profit per harvest and seed payback tables.' },
      { href: '/best-crops/', title: 'Best Crops', description: 'Best crops by sell value, beginners, budget, packs, and mutations.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Calculate profit for custom weight, ripeness, variant, and mutation.' },
      { href: '/guides/mutation-stacking/', title: 'Mutation Stacking Guide', description: 'How multiple mutations combine and what is unverified.' },
      { href: '/seeds/', title: 'Seed Database', description: 'Seed costs, sources, and payback for every buyable seed.' },
      { href: '/plants/', title: 'Plant Database', description: `Base value, base weight, and details for all ${data.plants.length} plants.` }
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
  output: 'guides/make-money-fast/index.html',
  group: 'guides',
  render
};
