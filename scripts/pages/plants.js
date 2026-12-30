'use strict';

const { renderDocument, webPageJsonLd, escapeHtml } = require('../lib/html');
const {
  statusBadge,
  section,
  directAnswerHtml,
  keyFactsTable,
  faqSection,
  faqSchema,
  sourcesVerification,
  dataCoveragePanel,
  relatedPages,
  dataChangelogSection,
  answerPage
} = require('../lib/components');
const { formatDate, dataCoverage } = require('../lib/data');

const ROUTE = '/plants/';
const TITLE = 'Garden Horizons Plants List – Base Value, Weight, Seed Cost & Rarity';

const VALUE_RANGES = [
  { id: 'all', label: 'Any base value' },
  { id: 'under100', label: 'Under 100' },
  { id: '100to999', label: '100 – 999' },
  { id: '1000to9999', label: '1,000 – 9,999' },
  { id: '10000plus', label: '10,000 and above' }
];

function valueRangeId(value) {
  if (value < 100) return 'under100';
  if (value < 1000) return '100to999';
  if (value < 10000) return '1000to9999';
  return '10000plus';
}

function renderPlantCard(ctx, plant) {
  const sourceNames = (plant.source_ids || [])
    .map((id) => {
      const source = ctx.data.sources.find((s) => s.id === id);
      return source ? source.name : id;
    })
    .join(', ') || 'Not recorded';
  const rows = [
    ['Rarity', escapeHtml(plant.rarity || 'Not documented')],
    ['Base Value', `${escapeHtml(plant.base_value)} coins`],
    ['Base Weight', `${escapeHtml(plant.base_weight)} kg`],
    ['Seed Cost', plant.seed_cost == null ? 'Not documented (pack, code, or event plant)' : `${escapeHtml(plant.seed_cost)} coins`],
    ['Harvest Type', escapeHtml(plant.harvest_type || 'Not documented')],
    ['Growth Stages', escapeHtml((plant.growth_stages || []).join(', ') || 'Not documented')],
    ['Supported Variants', escapeHtml((plant.supported_variants || []).join(', ') || 'Not documented')],
    ['Acquisition', escapeHtml(plant.acquisition || 'Not documented')],
    ['Game Version', escapeHtml(plant.game_version || 'Not recorded')],
    ['Last Verified', escapeHtml(formatDate(plant.last_verified))],
    ['Source', escapeHtml(sourceNames)],
    ['Verification Status', statusBadge(plant.verification_status)]
  ];
  const notes = (plant.notes || []).map((note) => `<li>${escapeHtml(note)}</li>`).join('');
  return `<article class="plant-card" id="plant-${escapeHtml(plant.id)}" data-plant="${escapeHtml(plant.id)}">
            <h3>${plant.emoji ? escapeHtml(plant.emoji) + ' ' : ''}${escapeHtml(plant.name)}</h3>
            ${keyFactsTable(rows)}
            ${notes ? `<ul class="answer-list plant-notes">${notes}</ul>` : ''}
            <p class="plant-actions">
                <a class="btn btn-primary" href="/calculator/?plant=${escapeHtml(plant.id)}">Open in Calculator</a>
                <a href="/guides/mutation-stacking/">Mutation stacking rules</a>
                <a href="/data/verification/#records">Verification records</a>
            </p>
        </article>`;
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const plants = data.plants;
  const META_DESCRIPTION = `Browse all ${plants.length} documented Garden Horizons plants with base value, base weight, seed cost, rarity, growth stages, color variants, and verification status. Filter the plant database and load any plant into the crop value calculator.`;
  const rarityCounts = [...new Set(plants.map((p) => p.rarity || 'Not documented'))]
    .map((rarity) => `${rarity}: ${plants.filter((p) => (p.rarity || 'Not documented') === rarity).length}`);
  const seedShopCount = plants.filter((p) => typeof p.seed_cost === 'number').length;

  const directAnswer = directAnswerHtml([
    `Garden Horizons has ${plants.length} plants documented in the GardenHorizons.org Plant Database, listed below with base value, base weight, seed cost, rarity, growth stages, supported color variants, and verification status.`,
    `All ${coverage.plants.total} plant entries are currently Community Reported from the Fandom Wiki (${coverage.plants.verified} Verified). Harvest type is not yet documented for any plant, so the Harvest Type column shows "Not documented" instead of guessing.`
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Total plants documented', String(coverage.plants.total)],
      ['Verified plant entries', `${coverage.plants.verified} of ${coverage.plants.total}`],
      ['Community Reported plant entries', String(coverage.plants.communityReported)],
      ['Plants with a documented seed cost', String(seedShopCount)],
      ['Plant rarities', escapeHtml(rarityCounts.join(' · '))],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data source', 'Unified game data in /data/plants.json (see /data/)']
    ])
  );

  const filterBar = `<div class="filter-bar" id="plantFilters" role="search" aria-label="Filter plants">
            <label class="filter-field">
                <span>Search plant</span>
                <input type="search" id="plantSearch" placeholder="Search by name..." autocomplete="off">
            </label>
            <label class="filter-field">
                <span>Rarity</span>
                <select id="plantRarity">
                    <option value="all">All rarities</option>
                    ${[...new Set(plants.map((p) => p.rarity || 'Not documented'))].sort().map((rarity) => `<option value="${escapeHtml(rarity)}">${escapeHtml(rarity)}</option>`).join('\n                    ')}
                </select>
            </label>
            <label class="filter-field">
                <span>Base value</span>
                <select id="plantValue">
                    ${VALUE_RANGES.map((range) => `<option value="${range.id}">${escapeHtml(range.label)}</option>`).join('\n                    ')}
                </select>
            </label>
            <label class="filter-field">
                <span>Harvest type</span>
                <select id="plantHarvest">
                    <option value="all">All harvest types</option>
                    <option value="Not documented">Not documented</option>
                </select>
            </label>
            <p class="filter-status" id="plantFilterStatus" aria-live="polite">Showing ${plants.length} of ${plants.length} plants</p>
        </div>`;

  const plantRowsHtml = plants.map((plant) => `<tr data-plant-row="true" data-name="${escapeHtml(plant.name.toLowerCase())}" data-rarity="${escapeHtml(plant.rarity || 'Not documented')}" data-value="${escapeHtml(plant.base_value)}" data-value-range="${valueRangeId(plant.base_value)}" data-harvest="${escapeHtml(plant.harvest_type || 'Not documented')}">
                    <td><a href="#plant-${escapeHtml(plant.id)}">${plant.emoji ? escapeHtml(plant.emoji) + ' ' : ''}${escapeHtml(plant.name)}</a></td>
                    <td>${escapeHtml(plant.rarity || 'Not documented')}</td>
                    <td>${escapeHtml(plant.base_value)}</td>
                    <td>${escapeHtml(plant.base_weight)}</td>
                    <td>${plant.seed_cost == null ? 'Not documented' : escapeHtml(plant.seed_cost)}</td>
                    <td>Not documented</td>
                    <td>${statusBadge(plant.verification_status)}</td>
                    <td><a href="/calculator/?plant=${escapeHtml(plant.id)}">Use in Calculator</a></td>
                </tr>`).join('\n                ');

  const databaseSection = section(
    'plant-database',
    'Plant Database Table',
    `${filterBar}
        <div class="table-scroll">
            <table class="data-table" id="plantTable">
                <caption>All ${plants.length} documented Garden Horizons plants. Click a plant name to open its details below, or use the calculator link to load it with its base value and base weight.</caption>
                <thead>
                    <tr><th scope="col">Plant</th><th scope="col">Rarity</th><th scope="col">Base Value</th><th scope="col">Base Weight</th><th scope="col">Seed Cost</th><th scope="col">Harvest Type</th><th scope="col">Verified</th><th scope="col">Actions</th></tr>
                </thead>
                <tbody id="plantTableBody">
                ${plantRowsHtml}
                </tbody>
            </table>
        </div>
        <p class="coverage-note">The filter controls only hide rows in your browser. Every row above is present in the page HTML for search engines and AI crawlers. Base Value and Base Weight are Community Reported and have not been verified in-game yet.</p>`
  );

  const detailsSection = section(
    'plant-details',
    'Plant Details',
    `<p>Each card lists every documented field for that plant from the unified data source, its verification status, and a direct link to load it in the <a href="/calculator/">Crop Value Calculator</a>. Fields that have not been documented are shown as "Not documented" or "Not recorded".</p>
        <div class="plant-grid">
        ${plants.map((plant) => renderPlantCard(ctx, plant)).join('\n        ')}
        </div>`
  );

  const howItWorks = section(
    'how-it-works',
    'How This Plant Database Works',
    `<ol class="answer-steps">
            <li>Every row is generated by <code>node scripts/build.js</code> from <code>data/plants.json</code>, the same file that feeds the calculator, the mutation database, and the crop rankings.</li>
            <li>Base Value is the planted crop value before ripeness, color variant, weight, and mutation factors are applied. The calculator uses <code>round(Base Value × Ripeness × Variant × Mutation × (Weight ÷ Base Weight)²)</code>.</li>
            <li>Seed Cost is shown only where a seed shop price is documented; plants obtained from Gardener Pack, Dawn Pack, or codes are marked "Not documented" instead of assuming a price.</li>
            <li>Harvest Type stays "Not documented" until a real in-game test records whether the plant is single-harvest or multi-harvest.</li>
            <li>Use the calculator link on any row to open <code>/calculator/?plant=&lt;id&gt;</code> with that plant pre-selected.</li>
        </ol>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Data Limits',
    `<ul class="answer-list">
            <li><strong>What is covered:</strong> all ${plants.length} plants currently in the unified dataset, with base value, base weight, rarity, seed cost (where documented), growth stages, variants, acquisition, and source notes.</li>
            <li><strong>What is not covered:</strong> harvest type, grow time, exact drop rates, and in-game verified values. None of these are guessed or copied from unverified sources.</li>
            <li><strong>Why some fields are "Not documented":</strong> the legacy calculator data did not contain them and no in-game test has been recorded yet. Pending tests are listed on the <a href="/data/verification/">Verification Status page</a>.</li>
            <li><strong>Rankings:</strong> see <a href="/best-crops/">Best Crops</a> and <a href="/best-crops-for-profit/">Crop Profit Ranking</a>, both computed from this same dataset.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'No in-game test has been completed for plant base values, base weights, seed costs, or harvest types yet. Pending tests test-001 and test-007 to test-010 are listed in the verification records.',
    evidence: `0 of ${plants.length} plant entries Verified; see the verification records for the planned in-game tests.`,
    knownExceptions: 'Harvest type is not documented for any plant. Seed cost is not documented for plants obtained from packs, codes, or events.'
  });

  const knownExceptions = section(
    'known-exceptions',
    'Known Exceptions &amp; Missing Data',
    `<ul class="answer-list">
            <li>Harvest Type is <code>null</code> for all ${plants.length} plants, so no repeat-harvest ranking is published.</li>
            <li>Seed Cost is <code>null</code> for pack, code, and event plants (${plants.length - seedShopCount} plants).</li>
            <li>Game Version and Last Verified are "Not recorded" because no versioned in-game test has been logged yet.</li>
            <li>Rarity labels come from the Fandom Wiki and have not been verified in-game.</li>
        </ul>`
  );

  const faqItems = [
    {
      q: 'How many plants are in Garden Horizons?',
      a: `<p>This database documents ${plants.length} Garden Horizons plants, from Carrot to Dawn Blossom. Other sites may list more plants; GardenHorizons.org only lists plants with a recorded base value and base weight in its unified data source.</p>`
    },
    {
      q: 'What do Base Value and Base Weight mean in the plant table?',
      a: '<p>Base Value is the crop\'s starting value before ripeness, color variant, mutation, and weight multipliers. Base Weight is the reference weight used by the weight factor (weight ÷ base weight)² in the <a href="/calculator/">Crop Value Calculator</a>.</p>'
    },
    {
      q: 'Why is Harvest Type "Not documented" for every plant?',
      a: '<p>The legacy data source did not include harvest types and no in-game test has been recorded yet. Rather than guess which plants regrow after harvest, the site leaves the field undocumented until test-010 is completed.</p>'
    },
    {
      q: 'Which plants have a documented Seed Cost?',
      a: `<p>${seedShopCount} of ${plants.length} plants have a Seed Shop price recorded. Plants obtained from Gardener Pack, Dawn Pack, or codes have no Seed Cost in the dataset and are marked "Not documented".</p>`
    },
    {
      q: 'Can I filter the plant database by rarity, value, or harvest type?',
      a: '<p>Yes. Use the search box and the Rarity, Base Value, and Harvest Type filters above the table. The filters run in your browser and update the visible row count. All rows are also in the page HTML, so the full table can be read without JavaScript.</p>'
    },
    {
      q: 'How do I load a plant into the calculator?',
      a: '<p>Click "Use in Calculator" on any table row or "Open in Calculator" on any plant card. The calculator opens at <code>/calculator/?plant=&lt;plant-id&gt;</code> with that plant, its base value, and its base weight already selected.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Plant Database',
    heroBadge: 'Plant Database',
    heroIntro: 'All documented Garden Horizons plants with base value, base weight, seed cost, rarity, and verification status, generated from the unified data source.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: databaseSection + detailsSection,
    methodology: howItWorks + methodology,
    verification,
    knownExceptions,
    faq: faqSection(faqItems, 'Plant Database FAQ'),
    related: relatedPages(ctx, [
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Calculate a plant\'s value with weight, ripeness, variant, and mutations.' },
      { href: '/best-crops/', title: 'Best Crops', description: 'Top crops by sell value, seed payback, profit, budget, and mutations.' },
      { href: '/best-crops-for-profit/', title: 'Crop Profit Ranking', description: 'Profit per harvest and seed payback for every documented seed.' },
      { href: '/seeds/', title: 'Seed Database', description: 'Seed costs, acquisition sources, and payback for buyable seeds.' },
      { href: '/mutations/', title: 'Mutation Database', description: 'All mutation multipliers, triggers, and incompatible pairs.' },
      { href: '/data/', title: 'Game Data Dataset', description: 'Download the plant dataset as JSON or CSV.' }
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
    mainHtml,
    scripts: ['/assets/plants.js']
  });
}

module.exports = {
  route: ROUTE,
  output: 'plants/index.html',
  group: 'pages',
  render
};
