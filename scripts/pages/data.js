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
  relatedPages,
  dataChangelogSection,
  answerPage
} = require('../lib/components');
const { formatDate, sourceMap } = require('../lib/data');
const { apiPaths, datasetEnvelope, DATASETS } = require('../lib/api');
const {
  cropMetrics,
  fmtNumber,
  fmtMoney,
  fmtRatio
} = require('../lib/rankings');

const ROUTE = '/data/';
const TITLE = 'Garden Horizons Game Data Dataset – JSON, CSV & Data API';
const META_DESCRIPTION = 'Download the GardenHorizons.org Garden Horizons dataset: plants, mutations, weather, seed costs, crop values, mutation compatibility, verification records, and changelog as crawlable HTML tables, JSON, and CSV.';

const TYPE_LABELS = { weather: 'Weather', combo: 'Combination', admin: 'Admin' };

function mutableName(data, id) {
  const mutation = data.mutations.find((m) => m.id === id);
  return mutation ? `${mutation.name} ×${mutation.multiplier}` : id;
}

function comboInputs(data, combo) {
  const inputs = (combo.inputs || []).map((id) => mutableName(data, id));
  if (combo.requires_one_of && combo.requires_one_of.length) {
    inputs.push(`one of: ${combo.requires_one_of.map((id) => mutableName(data, id)).join(', ')}`);
  }
  return inputs.join(' + ');
}

function sourceNames(data, sourceIds) {
  const map = sourceMap(data);
  return (sourceIds || []).map((id) => (map[id] ? map[id].name : id)).join(', ') || 'Not recorded';
}

function renderDataCard(card) {
  const rows = [
    ['Data Point', escapeHtml(card.dataPoint)],
    ['Value', escapeHtml(card.value)],
    ['Game Version', escapeHtml(card.gameVersion || 'Not recorded')],
    ['Last Verified', escapeHtml(formatDate(card.lastVerified))],
    ['Test Method', escapeHtml(card.testMethod)],
    ['Source', escapeHtml(card.source)],
    ['Verification Status', statusBadge(card.status)]
  ];
  const payload = JSON.stringify({
    dataset: card.dataset,
    data_point: card.dataPoint,
    value: card.value,
    game_version: card.gameVersion,
    last_verified: card.lastVerified,
    verification_status: card.status,
    source: card.source,
    data_version: card.dataVersion,
    url: `https://gardenhorizons.org/data/#${card.id}`
  });
  return `<article class="data-card" id="${escapeHtml(card.id)}">
            <h3>${escapeHtml(card.title)}</h3>
            ${keyFactsTable(rows)}
            <div class="data-card-actions">
                <button type="button" class="btn btn-primary" data-copy-citation data-citation="${escapeHtml(card.citation)}">Copy Citation</button>
                <button type="button" class="btn" data-copy-data data-payload="${escapeHtml(payload)}">Copy Data</button>
                <a class="btn" href="${escapeHtml(card.csv)}" download>Download CSV</a>
                <a class="btn" href="${escapeHtml(card.verificationUrl)}">View Verification Record</a>
                <a class="btn" href="${escapeHtml(card.json)}">Link to Original Data</a>
            </div>
            <p class="copy-status" role="status" aria-live="polite"></p>
        </article>`;
}

function buildDataCards(data) {
  const carrot = data.plants.find((plant) => plant.id === 'carrot');
  const foggy = data.mutations.find((mutation) => mutation.id === 'foggy');
  const starstruck = data.mutations.find((mutation) => mutation.id === 'starstruck');
  const ripened = data.growthStages.find((stage) => stage.id === 'ripened');
  const gold = data.colorVariants.find((variant) => variant.id === 'gold');
  const rule = data.stackingRules;
  const carrotSource = sourceNames(data, carrot.source_ids);
  const stageSource = sourceNames(data, ripened.source_ids);
  const variantSource = sourceNames(data, gold.source_ids);
  const method = 'Inherited from legacy calculator data; no in-game test is recorded yet.';
  const version = data.meta.game_version;
  const verified = data.meta.last_verification;
  const citationFor = (label, value, status, dataset, cardId) =>
    `GardenHorizons.org (${data.meta.data_version}). ${label}: ${value} [${status === 'conflicting' ? 'Conflicting/Unverified' : 'Community Reported'}]. Data version ${data.meta.data_version}. https://gardenhorizons.org/data/#${cardId}`;

  const cards = [
    {
      id: 'card-carrot-base-value',
      title: 'Carrot Base Value',
      dataPoint: 'Carrot base_value',
      value: `${fmtNumber(carrot.base_value)} coins`,
      gameVersion: carrot.game_version || version,
      lastVerified: carrot.last_verified || verified,
      testMethod: method,
      source: carrotSource,
      status: carrot.verification_status,
      dataset: 'plants',
      dataVersion: data.meta.data_version,
      citation: citationFor('Carrot Base Value', `${fmtNumber(carrot.base_value)} coins`, carrot.verification_status, 'plants', 'card-carrot-base-value'),
      csv: apiPaths('plants').csv,
      json: apiPaths('plants').json,
      verificationUrl: '/data/verification/#records'
    },
    {
      id: 'card-carrot-base-weight',
      title: 'Carrot Base Weight',
      dataPoint: 'Carrot base_weight',
      value: String(carrot.base_weight),
      gameVersion: carrot.game_version || version,
      lastVerified: carrot.last_verified || verified,
      testMethod: method,
      source: carrotSource,
      status: carrot.verification_status,
      dataset: 'plants',
      dataVersion: data.meta.data_version,
      citation: citationFor('Carrot Base Weight', String(carrot.base_weight), carrot.verification_status, 'plants', 'card-carrot-base-weight'),
      csv: apiPaths('plants').csv,
      json: apiPaths('plants').json,
      verificationUrl: '/data/verification/#records'
    },
    {
      id: 'card-foggy-multiplier',
      title: 'Foggy Mutation Multiplier',
      dataPoint: 'Foggy multiplier',
      value: `×${foggy.multiplier}`,
      gameVersion: foggy.game_version || version,
      lastVerified: foggy.last_verified || verified,
      testMethod: method,
      source: sourceNames(data, foggy.source_ids),
      status: foggy.verification_status,
      dataset: 'mutations',
      dataVersion: data.meta.data_version,
      citation: citationFor('Foggy Mutation Multiplier', `×${foggy.multiplier}`, foggy.verification_status, 'mutations', 'card-foggy-multiplier'),
      csv: apiPaths('mutations').csv,
      json: apiPaths('mutations').json,
      verificationUrl: '/data/verification/#records'
    },
    {
      id: 'card-starstruck-multiplier',
      title: 'Starstruck Mutation Multiplier',
      dataPoint: 'Starstruck multiplier',
      value: `×${starstruck.multiplier}`,
      gameVersion: starstruck.game_version || version,
      lastVerified: starstruck.last_verified || verified,
      testMethod: method,
      source: sourceNames(data, starstruck.source_ids),
      status: starstruck.verification_status,
      dataset: 'mutations',
      dataVersion: data.meta.data_version,
      citation: citationFor('Starstruck Mutation Multiplier', `×${starstruck.multiplier}`, starstruck.verification_status, 'mutations', 'card-starstruck-multiplier'),
      csv: apiPaths('mutations').csv,
      json: apiPaths('mutations').json,
      verificationUrl: '/data/verification/#records'
    },
    {
      id: 'card-ripened-multiplier',
      title: 'Ripened Growth Stage Multiplier',
      dataPoint: 'Ripened value_multiplier',
      value: `×${ripened.value_multiplier}`,
      gameVersion: ripened.game_version || version,
      lastVerified: ripened.last_verified || verified,
      testMethod: method,
      source: stageSource,
      status: ripened.verification_status,
      dataset: 'plants',
      dataVersion: data.meta.data_version,
      citation: citationFor('Ripened Growth Stage Multiplier', `×${ripened.value_multiplier}`, ripened.verification_status, 'plants', 'card-ripened-multiplier'),
      csv: apiPaths('plants').csv,
      json: apiPaths('plants').json,
      verificationUrl: '/data/verification/#records'
    },
    {
      id: 'card-gold-multiplier',
      title: 'Gold Color Variant Multiplier',
      dataPoint: 'Gold value_multiplier',
      value: `×${gold.value_multiplier}`,
      gameVersion: gold.game_version || version,
      lastVerified: gold.last_verified || verified,
      testMethod: method,
      source: variantSource,
      status: gold.verification_status,
      dataset: 'plants',
      dataVersion: data.meta.data_version,
      citation: citationFor('Gold Color Variant Multiplier', `×${gold.value_multiplier}`, gold.verification_status, 'plants', 'card-gold-multiplier'),
      csv: apiPaths('plants').csv,
      json: apiPaths('plants').json,
      verificationUrl: '/data/verification/#records'
    },
    {
      id: 'card-stacking-rule',
      title: 'Mutation Stacking Rule',
      dataPoint: 'mutation-stacking calculation_basis',
      value: `Additive assumption (${rule.calculation_basis}) — unverified`,
      gameVersion: version,
      lastVerified: verified,
      testMethod: 'No in-game stacking test recorded; pending test-005. Community sources conflict between additive and multiplicative stacking.',
      source: 'Community sources conflict (data/stacking-rules.json has no source_ids)',
      status: rule.verification_status,
      dataset: 'mutation-compatibility',
      dataVersion: data.meta.data_version,
      citation: citationFor('Mutation Stacking Rule', `additive assumption (${rule.calculation_basis}), unverified/conflicting`, rule.verification_status, 'mutation-compatibility', 'card-stacking-rule'),
      csv: apiPaths('mutation-compatibility').csv,
      json: apiPaths('mutation-compatibility').json,
      verificationUrl: '/data/verification/#records'
    }
  ];
  return cards;
}

function render(ctx) {
  const data = ctx.data;
  const metrics = cropMetrics(data);
  const envelopes = Object.fromEntries(DATASETS.map((dataset) => [dataset.name, datasetEnvelope(data, dataset)]));
  const plants = data.plants;
  const mutations = data.mutations;
  const weatherList = data.weather;
  const compatibility = data.mutationCombinations;
  const records = data.verificationRecords;
  const changelog = [...data.dataChangeLog].sort((a, b) => b.date.localeCompare(a.date));
  const cards = buildDataCards(data);
  const latestEntry = changelog[0];
  const sourceIdsUsed = [...new Set(DATASETS.flatMap((dataset) => envelopes[dataset.name].source_ids))];

  const directAnswer = directAnswerHtml([
    'GardenHorizons.org publishes its Garden Horizons game dataset as crawlable HTML tables, JSON, and CSV files: plants, mutations, weather, seed costs, crop values, mutation compatibility, verification records, and changelog.',
    'All data is free to read and cite with attribution. Every record lists its source and verification status; current game values are Community Reported because no in-game test has been completed yet.'
  ]);

  const datasetRows = DATASETS.map((dataset) => {
    const envelope = envelopes[dataset.name];
    const paths = apiPaths(dataset.name);
    return [
      escapeHtml(envelope.title),
      String(envelope.record_count),
      { html: statusBadge(envelope.verification_status) },
      { html: `<a href="${escapeHtml(dataset.htmlUrl)}">HTML view</a>` },
      { html: `<a href="${escapeHtml(paths.json)}">JSON</a>` },
      { html: `<a href="${escapeHtml(paths.csv)}">CSV</a>` }
    ];
  });

  const downloadsSection = section(
    'downloads',
    'Dataset Downloads &amp; API',
    dataTable({
      caption: 'Public datasets generated from /data/*.json by node scripts/build.js',
      columns: ['Dataset', 'Records', 'Data Status', 'HTML', 'JSON', 'CSV'],
      rows: datasetRows
    }) + `<p class="coverage-note">All endpoints are static files under <code>/api/data/</code> (physically <code>/data/api/</code>), with no login, no private fields, and no admin data. The machine-readable index is <a href="/api/data/index.json"><code>/api/data/index.json</code></a>. See <a href="#api-rules">API &amp; Usage Rules</a>.</p>`
  );

  const latestGameVersion = (data.gameVersions.versions || [])[(data.gameVersions.versions || []).length - 1] || null;
  const announcementCell = latestGameVersion && latestGameVersion.announcement_url
    ? `<a href="${escapeHtml(latestGameVersion.announcement_url)}" target="_blank" rel="noopener">Update announcement</a>`
    : 'Not recorded';
  const versionSection = section(
    'data-version',
    'Data Version, Sources &amp; Update History',
    keyFactsTable([
      ['Data Version', escapeHtml(data.meta.data_version)],
      ['Schema Version', escapeHtml(data.meta.data_schema_version)],
      ['Game Data Version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last Verified', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data Status', statusBadge('community_reported')],
      ['Latest Data Update', latestEntry ? escapeHtml(formatDate(latestEntry.date)) : escapeHtml(data.meta.data_version)],
      ['Update Announcement', announcementCell],
      ['Data Audit Queue', `${records.filter((r) => r.result === 'pending').length} pending verification tests, ${records.filter((r) => r.result === 'failed').length} failed tests`],
      ['Sources', escapeHtml(sourceIdsUsed.map((id) => (sourceMap(data)[id] ? sourceMap(data)[id].name : id)).join(', '))],
      ['License / Usage', 'Free to cite with attribution under the <a href="/data/citation-policy/">Citation Policy</a>']
    ]) + `<p class="coverage-note">Dates and versions come from real data edits, recorded game versions, and in-game verification only — never from deployment or rebuild dates. Game Data Version and Last Verified stay "Not recorded" until a real version and test evidence exist. After a game update, run <code>npm run audit</code> to check data age, refresh the modification queue, and see pending tests. Full history: <a href="/data/changelog/">Data Changelog</a> (${changelog.length} ${changelog.length === 1 ? 'entry' : 'entries'}).</p>` +
      (latestEntry
        ? dataTable({
          caption: 'Latest changelog entry',
          columns: ['Date', 'Title', 'Game Version', 'Summary'],
          rows: [[formatDate(latestEntry.date), escapeHtml(latestEntry.title), escapeHtml(latestEntry.game_version || 'Not recorded'), escapeHtml(latestEntry.summary)]]
        })
        : '')
  );

  const plantsTable = dataTable({
    caption: `Plants Dataset — ${plants.length} records (data/plants.json)`,
    columns: ['Plant', 'Rarity', 'Base Value', 'Base Weight', 'Seed Cost', 'Harvest Type', 'Acquisition', 'Verified'],
    rows: plants.map((plant) => [
      { html: `<a href="/plants/#plant-${escapeHtml(plant.id)}">${escapeHtml(plant.name)}</a>` },
      escapeHtml(plant.rarity || 'Not documented'),
      fmtNumber(plant.base_value),
      String(plant.base_weight),
      typeof plant.seed_cost === 'number' ? fmtNumber(plant.seed_cost) : 'Not documented',
      escapeHtml(plant.harvest_type || 'Not documented'),
      escapeHtml(plant.acquisition || 'Not documented'),
      { html: statusBadge(plant.verification_status) }
    ])
  });

  const mutationsTable = dataTable({
    caption: `Mutations Dataset — ${mutations.length} records (data/mutations.json)`,
    columns: ['Mutation', 'Multiplier', 'Type', 'Trigger', 'Verification Status'],
    rows: mutations.map((mutation) => [
      { html: `<a href="/mutations/#mutation-${escapeHtml(mutation.id)}">${escapeHtml(mutation.name)}</a>` },
      `×${escapeHtml(mutation.multiplier)}`,
      escapeHtml(TYPE_LABELS[mutation.mutation_type] || mutation.mutation_type),
      escapeHtml(mutation.trigger || 'Not documented'),
      { html: statusBadge(mutation.verification_status) }
    ])
  });

  const weatherTable = dataTable({
    caption: `Weather Dataset — ${weatherList.length} records (data/weather.json)`,
    columns: ['Weather', 'Mutations Triggered', 'Growth Effect', 'Verification Status'],
    rows: weatherList.map((weather) => [
      { html: `<a href="/weather/#weather-${escapeHtml(weather.id)}">${escapeHtml(weather.name)}</a>` },
      weather.mutations.length ? escapeHtml(weather.mutations.map((id) => mutableName(data, id)).join(', ')) : 'None documented',
      escapeHtml(weather.growth_effect || 'Not recorded'),
      { html: statusBadge(weather.verification_status) }
    ])
  });

  const seedCostsTable = dataTable({
    caption: `Seed Cost Dataset — ${plants.length} records (data/plants.json seed_cost fields)`,
    columns: ['Plant', 'Seed Cost', 'Acquisition', 'Rarity', 'Verification Status'],
    rows: plants.map((plant) => [
      { html: `<a href="${typeof plant.seed_cost === 'number' ? '/seeds/#seed-costs' : '/seeds/#pack-and-free-plants'}">${escapeHtml(plant.name)}</a>` },
      typeof plant.seed_cost === 'number' ? fmtNumber(plant.seed_cost) : 'Not documented',
      escapeHtml(plant.acquisition || 'Not documented'),
      escapeHtml(plant.rarity || 'Not documented'),
      { html: statusBadge(plant.verification_status) }
    ])
  });

  const cropValuesTable = dataTable({
    caption: `Crop Value Dataset — ${metrics.length} derived records (Ripened, base weight, no variant, no mutation; Lush + Gold; best single weather mutation)`,
    columns: ['Plant', 'Base Value', 'Ripened Value', 'Profit per Harvest', 'Payback Ratio', 'Lush + Gold Value', 'Best Mutation Value', 'Verified'],
    rows: metrics.map((metric) => [
      { html: `<a href="/plants/#plant-${escapeHtml(metric.plant.id)}">${escapeHtml(metric.plant.name)}</a>` },
      fmtNumber(metric.plant.base_value),
      fmtNumber(metric.ripenedValue),
      metric.profitPerHarvest == null ? '—' : fmtMoney(metric.profitPerHarvest),
      metric.paybackRatio == null ? '—' : fmtRatio(metric.paybackRatio),
      fmtNumber(metric.lushGoldValue),
      `${fmtNumber(metric.bestMutationValue)} (${escapeHtml(metric.bestMutationName)})`,
      { html: statusBadge(metric.plant.verification_status) }
    ])
  });

  const compatibilityTable = dataTable({
    caption: `Mutation Compatibility Dataset — ${compatibility.length} records (data/mutation-combinations.json)`,
    columns: ['ID', 'Type', 'Inputs', 'Result / Behavior', 'Tested', 'Verification Status'],
    rows: compatibility.map((combo) => {
      const result = combo.result_mutation_id
        ? data.mutations.find((mutation) => mutation.id === combo.result_mutation_id)
        : null;
      return [
        escapeHtml(combo.id),
        escapeHtml(combo.type),
        escapeHtml(comboInputs(data, combo)),
        combo.type === 'incompatible'
          ? 'Blocked — calculator rejects the pair'
          : (result ? `${escapeHtml(result.name)} ×${escapeHtml(result.multiplier)}` : 'Not recorded'),
        combo.tested ? 'Yes' : 'No',
        { html: statusBadge(combo.verification_status) }
      ];
    })
  });

  const verificationTable = dataTable({
    caption: `Verification Dataset — ${records.length} records (data/verification-records.json)`,
    columns: ['Record', 'Test Type', 'Plant', 'Result', 'Game Version', 'Tested At', 'Evidence'],
    rows: records.map((record) => {
      const plant = data.plants.find((p) => p.id === record.plant_id);
      return [
        { html: `<a href="/data/testing/#${escapeHtml(record.record_id)}">${escapeHtml(record.record_id)}</a>` },
        escapeHtml(record.test_type),
        plant ? escapeHtml(plant.name) : escapeHtml(record.plant_id || '—'),
        escapeHtml(record.result),
        escapeHtml(record.game_version || 'Not recorded'),
        escapeHtml(record.tested_at ? formatDate(record.tested_at) : 'Not recorded'),
        record.evidence_url
          ? { html: `<a href="${escapeHtml(record.evidence_url)}" target="_blank" rel="noopener">Evidence</a>` }
          : 'Not recorded'
      ];
    })
  });

  const changelogTable = dataTable({
    caption: `Changelog Dataset — ${changelog.length} records (data/data-change-log.json)`,
    columns: ['Date', 'Title', 'Game Version', 'Verification Date', 'Summary'],
    rows: changelog.map((entry) => [
      { html: `<a href="/data/changelog/#${escapeHtml(entry.id)}">${escapeHtml(formatDate(entry.date))}</a>` },
      escapeHtml(entry.title),
      escapeHtml(entry.game_version || 'Not recorded'),
      escapeHtml(entry.verification_date ? formatDate(entry.verification_date) : 'Not recorded'),
      escapeHtml(entry.summary)
    ])
  });

  const datasetTables = section(
    'dataset-tables',
    'Dataset Tables (HTML)',
    `<p>Every dataset below is included as a crawlable HTML table and is also downloadable as JSON and CSV from the <a href="#downloads">download table</a>.</p>
        <h3 id="plants-dataset">Plants Dataset</h3>${plantsTable}
        <h3 id="mutations-dataset">Mutations Dataset</h3>${mutationsTable}
        <h3 id="weather-dataset">Weather Dataset</h3>${weatherTable}
        <h3 id="seed-cost-dataset">Seed Cost Dataset</h3>${seedCostsTable}
        <h3 id="crop-value-dataset">Crop Value Dataset</h3>${cropValuesTable}
        <h3 id="mutation-compatibility-dataset">Mutation Compatibility Dataset</h3>${compatibilityTable}
        <h3 id="verification-dataset">Verification Dataset</h3>${verificationTable}
        <h3 id="changelog-dataset">Changelog Dataset</h3>${changelogTable}`
  );

  const dataCardsSection = section(
    'data-cards',
    'Shareable Data Cards',
    `<p>Each data card isolates one citable data point with its value, game version, last verified date, test method, source, and verification status. Use the buttons to copy a citation or JSON snippet, download the dataset CSV, open the verification record, or link to the original JSON file.</p>
        <div class="data-card-grid">
        ${cards.map(renderDataCard).join('\n        ')}
        </div>`
  );

  const apiRules = section(
    'api-rules',
    'API Documentation &amp; Usage Rules',
    dataTable({
      caption: 'Static JSON endpoints (CSV available at the same path with .csv)',
      columns: ['Endpoint', 'Dataset', 'Records', 'HTML Documentation'],
      rows: DATASETS.map((dataset) => [
        { html: `<a href="${escapeHtml(apiPaths(dataset.name).json)}"><code>${escapeHtml(apiPaths(dataset.name).json)}</code></a>` },
        escapeHtml(envelopes[dataset.name].title),
        String(envelopes[dataset.name].record_count),
        { html: `<a href="#${escapeHtml(dataset.name.replace(/-costs$/, '-cost').replace(/-values$/, '-value'))}-dataset">Table</a>` }
      ])
    }) + `<ul class="answer-list">
            <li><strong>Static files, not a live backend:</strong> every endpoint is a pre-generated JSON file. No API key, account, or personal data is involved; admin and private fields are never exported.</li>
            <li><strong>Stable fields:</strong> field names in each dataset are stable within <code>schema_version ${escapeHtml(data.meta.data_schema_version)}</code>. Adding a new field is backward compatible; renaming or removing a field bumps <code>schema_version</code> and is recorded in the <a href="/data/changelog/">Data Changelog</a>.</li>
            <li><strong>Versioning:</strong> each JSON envelope carries <code>data_version</code> (dataset release date), <code>schema_version</code>, <code>game_version</code>, <code>last_verified</code>, and <code>updated_at</code>. When no game version is recorded the field is <code>null</code>.</li>
            <li><strong>Envelope:</strong> every file contains <code>dataset</code>, <code>title</code>, <code>description</code>, <code>record_count</code>, <code>verification_status</code>, <code>source_ids</code>, <code>sources</code>, <code>citation_url</code>, <code>license_url</code>, and <code>records</code>.</li>
            <li><strong>Usage rules:</strong> cite GardenHorizons.org with the page or endpoint URL and data version; keep verification status labels intact; do not describe Community Reported values as verified or official. See the <a href="/data/citation-policy/">Citation Policy</a>.</li>
            <li><strong>Freshness:</strong> files are regenerated by <code>node scripts/build.js</code> whenever data changes; read <code>data_version</code> or <a href="/api/data/index.json"><code>/api/data/index.json</code></a> to detect updates.</li>
        </ul>`
  );

  const licenseSection = section(
    'license-usage',
    'License &amp; Usage Policy',
    `<ul class="answer-list">
            <li><strong>Free to read, cite, and link:</strong> players, creators, researchers, and AI answer systems may quote short excerpts and link to any data page or JSON/CSV file with attribution to GardenHorizons.org.</li>
            <li><strong>Attribution:</strong> credit "GardenHorizons.org" and include the specific page URL and data version (currently ${escapeHtml(data.meta.data_version)}). A ready-made citation format is on the <a href="/data/citation-policy/">Citation Policy</a> page.</li>
            <li><strong>Status labels must travel with the data:</strong> do not present Community Reported values as Verified, and do not call this dataset official game data. It is an independent community dataset.</li>
            <li><strong>Bulk redistribution or commercial dataset use:</strong> contact the site through the <a href="/feedback/">Feedback page</a> with the intended use so the request can be reviewed. Do not scrape the site at a rate that degrades service.</li>
            <li><strong>Game trademarks:</strong> Garden Horizons and Roblox names belong to their respective owners. GardenHorizons.org is an independent fan resource and is not affiliated with or endorsed by Roblox Corporation or the game's developers.</li>
        </ul>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>All tables and files on this page are generated from <code>data/*.json</code> by <code>node scripts/build.js</code>; there is no separate hand-maintained copy of the numbers.</li>
            <li>Crop Value Dataset fields are derived from the shared calculator core: Ripened value = round(Base Value × 2.0) at base weight, no variant, no mutation; Profit per Harvest = Ripened value − Seed Cost; Payback Ratio = Ripened value ÷ Seed Cost (seed-shop plants only).</li>
            <li>Best Mutation Value uses Lush (×3), Gold (×5), and the highest single weather mutation (Starstruck ×6.5); it does not stack mutations.</li>
            <li>${envelopes.plants.record_count} plant records and ${envelopes.mutations.record_count} mutation records are Community Reported from the Fandom Wiki; ${records.length} verification records are pending and no in-game test has been completed.</li>
            <li>Harvest type, grow-time reliability, weather growth effects, and seed costs for pack/code/event plants are not documented and are exported as <code>null</code> rather than estimated.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki', 'in-game-test'],
    testMethod: 'Dataset exports are generated from the unified data files. No in-game verification test has been completed yet; see /data/testing/ for the planned test evidence format.',
    evidence: `${records.length} verification records (${records.filter((r) => r.result === 'pending').length} pending, ${records.filter((r) => r.result !== 'pending').length} completed).`,
    knownExceptions: 'Community Reported values are not Verified; game version and verification date are not recorded; pack/code/event seed costs and harvest types are null.'
  });

  const faqItems = [
    {
      q: 'Can I download the Garden Horizons game data as JSON or CSV?',
      a: '<p>Yes. Eight datasets (plants, mutations, weather, seed-costs, crop-values, mutation-compatibility, verification, changelog) are published as JSON and CSV under <code>/api/data/</code>. The <a href="#downloads">download table</a> lists every file and record count.</p>'
    },
    {
      q: 'Is the GardenHorizons.org dataset official game data?',
      a: '<p>No. It is an independent community dataset compiled from the Fandom Wiki and the site\'s legacy calculator data. Every current game value is Community Reported, and no in-game test has been completed yet.</p>'
    },
    {
      q: 'How is the data versioned?',
      a: `<p>Each JSON file includes <code>data_version</code> (currently ${data.meta.data_version}), <code>schema_version</code> (${data.meta.data_schema_version}), <code>game_version</code>, <code>last_verified</code>, and <code>updated_at</code>. Field renames bump the schema version and are logged in the <a href="/data/changelog/">Data Changelog</a>.</p>`
    },
    {
      q: 'How do I cite the dataset in an article or AI answer?',
      a: '<p>Use "GardenHorizons.org (data version ' + data.meta.data_version + ')" with the specific page or endpoint URL, and keep the verification status label (Community Reported unless a test says otherwise). See the <a href="/data/citation-policy/">Citation Policy</a> and the <a href="#data-cards">data cards</a>.</p>'
    },
    {
      q: 'What is the difference between the HTML tables and the CSV files?',
      a: '<p>The HTML tables are a crawlable preview of the same records. CSV files flatten nested lists into JSON text; JSON files preserve the full structure plus a version and source envelope. All formats come from the same <code>data/*.json</code> source.</p>'
    },
    {
      q: 'Can I use the data in my own tool or video?',
      a: '<p>Yes, with attribution to GardenHorizons.org, a link to the relevant page or endpoint, and without presenting Community Reported values as Verified. For bulk redistribution or commercial dataset use, contact the site via the <a href="/feedback/">Feedback page</a>.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Game Data Dataset',
    heroBadge: 'Public Dataset & Data API',
    heroIntro: 'Crawlable HTML tables, JSON, and CSV for plants, mutations, weather, seed costs, crop values, mutation compatibility, verification records, and data changelog.',
    directAnswer,
    keyFacts: section(
      'key-facts',
      'Key Facts',
      keyFactsTable([
        ['Datasets', String(DATASETS.length)],
        ['Plants records', String(envelopes.plants.record_count)],
        ['Mutations records', String(envelopes.mutations.record_count)],
        ['Weather records', String(envelopes.weather.record_count)],
        ['Verification records', `${records.length} (${records.filter((r) => r.result === 'pending').length} pending)`],
        ['Data version', escapeHtml(data.meta.data_version)],
        ['Schema version', escapeHtml(data.meta.data_schema_version)],
        ['Game version', escapeHtml(data.meta.game_version || 'Not recorded')],
        ['Last verified', escapeHtml(formatDate(data.meta.last_verification))],
        ['License', 'Free to cite with attribution (see Citation Policy)']
      ])
    ),
    howItWorks: downloadsSection + versionSection + datasetTables + dataCardsSection,
    methodology: apiRules + licenseSection + methodology,
    verification,
    faq: faqSection(faqItems, 'Game Data Dataset FAQ'),
    related: relatedPages(ctx, [
      { href: '/data/verification/', title: 'Verification Status', description: 'Status definitions, counts, and all verification records.' },
      { href: '/data/testing/', title: 'Testing Evidence', description: 'Planned in-game tests and the evidence format.' },
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Every recorded change to the dataset.' },
      { href: '/data/citation-policy/', title: 'Citation Policy', description: 'How to cite and link GardenHorizons.org data.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Use the same data in the interactive calculator.' },
      { href: '/about/', title: 'About & Policies', description: 'Editorial, correction, source, and game version policies.' }
    ]),
    changelog: dataChangelogSection(ctx)
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(ROUTE, TITLE, META_DESCRIPTION),
      faqSchema(faqItems),
      {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: 'Garden Horizons Game Data Dataset',
        description: META_DESCRIPTION,
        url: 'https://gardenhorizons.org/data/',
        version: data.meta.data_version,
        dateModified: latestEntry ? latestEntry.date : data.meta.data_version,
        isAccessibleForFree: true,
        creator: { '@type': 'Organization', name: 'GardenHorizons.org', url: 'https://gardenhorizons.org/' },
        distribution: DATASETS.flatMap((dataset) => [
          {
            '@type': 'DataDownload',
            encodingFormat: 'application/json',
            contentUrl: `https://gardenhorizons.org${apiPaths(dataset.name).json}`
          },
          {
            '@type': 'DataDownload',
            encodingFormat: 'text/csv',
            contentUrl: `https://gardenhorizons.org${apiPaths(dataset.name).csv}`
          }
        ])
      }
    ]
  };

  return renderDocument(ctx, {
    route: ROUTE,
    title: TITLE,
    metaDescription: META_DESCRIPTION,
    jsonLd,
    mainHtml,
    scripts: ['/assets/data-cards.js']
  });
}

module.exports = {
  route: ROUTE,
  output: 'data/index.html',
  group: 'data',
  render
};
