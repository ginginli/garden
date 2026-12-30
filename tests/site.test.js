'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { loadData } = require('../scripts/lib/data');
const { DATASETS, buildApiFiles, apiPaths } = require('../scripts/lib/api');

const data = loadData();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('generated HTML pages exist with canonical URL and Direct Answer', () => {
  const routes = [
    ['plants/index.html', '/plants/'],
    ['best-crops/index.html', '/best-crops/'],
    ['best-crops-for-profit/index.html', '/best-crops-for-profit/'],
    ['guides/make-money-fast/index.html', '/guides/make-money-fast/'],
    ['mutations/index.html', '/mutations/'],
    ['guides/mutation-stacking/index.html', '/guides/mutation-stacking/'],
    ['weather/index.html', '/weather/'],
    ['seeds/index.html', '/seeds/'],
    ['data/index.html', '/data/'],
    ['data/testing/index.html', '/data/testing/'],
    ['data/citation-policy/index.html', '/data/citation-policy/'],
    ['about/index.html', '/about/']
  ];
  for (const [file, route] of routes) {
    const html = read(file);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://gardenhorizons\\.org${route.replace(/\/$/, '\\/')}">`), file);
    assert.match(html, /<section class="direct-answer" id="direct-answer"/, file);
    assert.match(html, /<h1>[^<]+<\/h1>/, file);
    assert.match(html, /<main>[\s\S]*<\/main>/, file);
  }
});

test('plants page exposes search, filters, detail anchors, and calculator links', () => {
  const html = read('plants/index.html');
  for (const id of ['plantSearch', 'plantRarity', 'plantValue', 'plantHarvest', 'plantTable']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.ok(html.includes('id="plant-carrot"'));
  assert.ok(html.includes('href="/calculator/?plant=carrot"'));
  assert.ok(html.includes('src="/assets/plants.js"'));
  assert.equal((html.match(/<article class="plant-card" id="plant-/g) || []).length, data.plants.length);
});

test('mutation database covers all mutations with stable anchors', () => {
  const html = read('mutations/index.html');
  for (const mutation of data.mutations) {
    assert.ok(html.includes(`id="mutation-${mutation.id}"`), mutation.id);
    assert.ok(html.includes(`×${mutation.multiplier}`), mutation.id);
  }
  assert.ok(html.includes('id="combinations"'));
  assert.ok(html.includes('id="incompatible"'));
});

test('data API files match the unified data source and envelope contract', () => {
  const files = buildApiFiles(data);
  const byPath = new Map(files.map((file) => [file.relPath, file.content]));
  assert.equal(DATASETS.length, 8);
  for (const dataset of DATASETS) {
    const jsonPath = `data/api/${dataset.name}.json`;
    const csvPath = `data/api/${dataset.name}.csv`;
    assert.ok(byPath.has(jsonPath), jsonPath);
    assert.ok(byPath.has(csvPath), csvPath);
    assert.equal(read(jsonPath), byPath.get(jsonPath));
    assert.equal(read(csvPath), byPath.get(csvPath));
    const envelope = JSON.parse(byPath.get(jsonPath));
    for (const field of ['dataset', 'data_version', 'schema_version', 'game_version', 'last_verified', 'updated_at', 'verification_status', 'source_ids', 'sources', 'citation_url', 'license_url', 'record_count', 'records']) {
      assert.ok(Object.prototype.hasOwnProperty.call(envelope, field), `${dataset.name} missing ${field}`);
    }
    assert.equal(envelope.dataset, dataset.name);
    assert.equal(envelope.record_count, envelope.records.length);
    assert.equal(envelope.data_version, data.meta.data_version);
    assert.equal(envelope.schema_version, data.meta.data_schema_version);
    const csvLines = byPath.get(csvPath).trim().split('\n');
    assert.equal(csvLines.length, envelope.records.length + 1, `${dataset.name} CSV row count`);
  }
  const plantsEnvelope = JSON.parse(byPath.get('data/api/plants.json'));
  assert.deepEqual(plantsEnvelope.records, data.plants);
  const cropEnvelope = JSON.parse(byPath.get('data/api/crop-values.json'));
  assert.equal(cropEnvelope.records.length, data.plants.length);
  const index = JSON.parse(byPath.get('data/api/index.json'));
  assert.equal(index.datasets.length, DATASETS.length);
  assert.ok(index.datasets.every((item) => item.json.startsWith('/api/data/') && item.csv.endsWith('.csv')));
});

test('vercel.json serves /api/data/* from static data/api files', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.ok(Array.isArray(config.rewrites));
  assert.ok(config.rewrites.some((rule) => rule.source === '/api/data/:path*' && rule.destination === '/data/api/:path*'));
});

test('data page exposes datasets, downloads, data cards, API rules, and policy', () => {
  const html = read('data/index.html');
  for (const sectionId of ['downloads', 'data-version', 'dataset-tables', 'data-cards', 'api-rules', 'license-usage']) {
    assert.ok(html.includes(`id="${sectionId}"`), sectionId);
  }
  for (const dataset of DATASETS) {
    assert.ok(html.includes(apiPaths(dataset.name).json), dataset.name);
    assert.ok(html.includes(apiPaths(dataset.name).csv), dataset.name);
  }
  for (const cardId of ['card-carrot-base-value', 'card-foggy-multiplier', 'card-starstruck-multiplier', 'card-stacking-rule']) {
    assert.ok(html.includes(`id="${cardId}"`), cardId);
  }
  assert.ok(html.includes('Copy Citation'));
  assert.ok(html.includes('Copy Data'));
  assert.ok(html.includes('Download CSV'));
  assert.ok(html.includes('View Verification Record'));
  assert.ok(html.includes('Link to Original Data'));
  assert.ok(html.includes('src="/assets/data-cards.js"'));
  assert.ok(html.includes('Not recorded'));
});

test('testing evidence page shows pending tests without fabricated results', () => {
  const html = read('data/testing/index.html');
  for (const record of data.verificationRecords) {
    assert.ok(html.includes(`id="${record.record_id}"`), record.record_id);
  }
  assert.ok(html.includes('No in-game Garden Horizons test has been completed yet'));
  assert.ok(html.includes('Required Evidence Standard'));
  assert.ok(html.includes('verify-data.js'));
  assert.ok(!/observed[^<]*<[^>]*>\s*\d+\s*coins/i.test(html));
});

test('consistent entity description appears on homepage, About, Calculator, and data pages', () => {
  const entity = data.meta.entity_description;
  for (const file of ['index.html', 'about/index.html', 'calculator/index.html', 'data/index.html']) {
    assert.ok(read(file).includes(entity), file);
  }
});

test('citation policy and about policies cover required sections', () => {
  const citation = read('data/citation-policy/index.html');
  for (const anchor of ['how-to-cite', 'link-specific-pages', 'cite-game-version', 'verified-vs-community', 'reporting-errors', 'dataset-use']) {
    assert.ok(citation.includes(`id="${anchor}"`), anchor);
  }
  const about = read('about/index.html');
  for (const anchor of ['about', 'data-verification-policy', 'editorial-policy', 'correction-policy', 'source-policy', 'game-version-policy']) {
    assert.ok(about.includes(`id="${anchor}"`), anchor);
  }
});

test('sitemaps include generated answer pages and data pages', () => {
  const index = read('sitemap.xml');
  assert.ok(index.includes('sitemap-data.xml'));
  assert.ok(index.includes('sitemap-pages.xml'));
  const dataSitemap = read('sitemap-data.xml');
  for (const route of ['/data/', '/data/testing/', '/data/verification/', '/data/citation-policy/']) {
    assert.ok(dataSitemap.includes(`https://gardenhorizons.org${route}`), route);
  }
  const pagesSitemap = read('sitemap-pages.xml');
  for (const route of ['/plants/', '/mutations/', '/best-crops/', '/best-crops-for-profit/', '/seeds/', '/weather/', '/about/']) {
    assert.ok(pagesSitemap.includes(`https://gardenhorizons.org${route}`), route);
  }
});
