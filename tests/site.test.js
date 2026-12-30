'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { loadData } = require('../scripts/lib/data');
const { DATASETS, buildApiFiles, apiPaths } = require('../scripts/lib/api');
const { renderLlmsTxt, renderLlmsFullTxt } = require('../scripts/lib/llms');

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

test('legacy English and localized pages are generated with canonical, Direct Answer, and hreflang', () => {
  const baseRoutes = ['/', '/codes/', '/updates/', '/stock/', '/secrets/', '/adminabuse/', '/feedback/'];
  const localizedTypes = ['', 'calculator/', 'codes/', 'feedback/', 'mutations/', 'secrets/', 'stock/', 'updates/', 'adminabuse/'];
  const routes = [
    ...baseRoutes.map((route) => ({ route, locale: 'en', htmlLang: 'en', file: route === '/' ? 'index.html' : `${route.slice(1)}index.html` })),
    ...['ph', 'vn'].map((locale) => {
      const prefix = locale === 'ph' ? 'tl' : 'vi';
      return localizedTypes.map((type) => ({
        route: `/${locale}/${type}`,
        locale,
        htmlLang: prefix,
        file: `${locale}/${type}${type ? 'index.html' : 'index.html'}`
      }));
    }).flat()
  ];
  for (const { route, htmlLang, file } of routes) {
    const html = read(file);
    assert.match(html, new RegExp(`<html lang="${htmlLang}">`), file);
    assert.ok(html.includes(`<link rel="canonical" href="https://gardenhorizons.org${route}">`), file);
    assert.match(html, /id="direct-answer"/, file);
    assert.match(html, /<h1\b[^>]*>[\s\S]*?\S[\s\S]*?<\/h1>/, file);
    assert.match(html, /<main\b[^>]*>[\s\S]*?<\/main>/, file);
  }
  for (const [file, enRoute] of [
    ['codes/index.html', '/codes/'],
    ['ph/codes/index.html', '/codes/'],
    ['vn/codes/index.html', '/codes/']
  ]) {
    const html = read(file);
    const base = enRoute;
    const phRoute = `/ph${base}`;
    const vnRoute = `/vn${base}`;
    for (const [lang, href] of [['en', base], ['tl', phRoute], ['vi', vnRoute], ['x-default', base]]) {
      assert.ok(html.includes(`hreflang="${lang}" href="https://gardenhorizons.org${href}"`), `${file} ${lang}`);
    }
  }
});

test('codes pages are generated from data/codes.json with verification labels', () => {
  for (const file of ['codes/index.html', 'ph/codes/index.html', 'vn/codes/index.html']) {
    const html = read(file);
    for (const entry of data.codes) {
      assert.ok(html.includes(`id="code-${entry.id}"`), `${file} ${entry.id}`);
      if (entry.status === 'active') {
        assert.ok(html.includes(`data-copy-code="${entry.code}"`), `${file} ${entry.code}`);
      }
    }
    assert.ok(html.includes('src="/assets/copy-code.js"'), file);
    assert.equal((html.match(/class="active-code-card"/g) || []).length, data.codes.filter((entry) => entry.status === 'active').length, file);
    assert.equal((html.match(/class="expired-code-card"/g) || []).length, data.codes.filter((entry) => entry.status === 'expired').length, file);
    assert.ok(html.includes('status-conflicting'), file);
  }
  const active = data.codes.filter((entry) => entry.status === 'active').map((entry) => entry.code);
  assert.deepEqual(active, ['MONSTER']);
});

test('migrated legacy and localized pages do not repeat stale or fabricated claims', () => {
  const files = [
    'index.html', 'codes/index.html', 'updates/index.html', 'stock/index.html',
    'secrets/index.html', 'adminabuse/index.html', 'feedback/index.html',
    ...['ph', 'vn'].flatMap((locale) => ['index.html', 'calculator/index.html', 'codes/index.html', 'feedback/index.html', 'mutations/index.html', 'secrets/index.html', 'stock/index.html', 'updates/index.html', 'adminabuse/index.html'].map((page) => `${locale}/${page}`))
  ];
  const stale = [
    'Official Roblox Experience',
    '3 Active',
    'Tested Daily',
    'tested daily',
    'updated daily',
    'pulled directly from Discord',
    'Dawnbot posts live updates',
    'Live Update',
    'seed-stock',
    'gear-stock'
  ];
  for (const file of files) {
    const html = read(file);
    for (const phrase of stale) {
      assert.ok(!html.includes(phrase), `${file} still mentions ${phrase}`);
    }
  }
});

test('stock, admin abuse, and feedback pages preserve working functionality without fake live data', () => {
  const stock = read('stock/index.html');
  assert.ok(stock.includes('https://www.youtube.com/embed/vx6sRp7sr2g?autoplay=1&mute=1'));
  assert.ok(stock.includes('id="weather-mutations"'));
  assert.ok(stock.includes('Community Reported'));

  const adminabuse = read('adminabuse/index.html');
  assert.equal((adminabuse.match(/<td>TBA<\/td>/g) || []).length, 8);
  assert.ok(!adminabuse.includes('id="countdown"'));
  assert.ok(adminabuse.includes('Community Reported'));

  const feedback = read('feedback/index.html');
  assert.ok(feedback.includes('action="https://formspree.io/f/mojnzlwq"'));
  assert.ok(feedback.includes('method="POST"'));
  assert.ok(feedback.includes('id="feedbackForm"'));
  assert.ok(feedback.includes('name="message" required'));
  assert.ok(feedback.includes('_next'));
});

test('localized mutations and calculator pages use unified data and localized labels', () => {
  for (const locale of ['ph', 'vn']) {
    const mutations = read(`${locale}/mutations/index.html`);
    for (const mutation of data.mutations) {
      assert.ok(mutations.includes(`${mutation.name}`), `${locale} ${mutation.name}`);
      assert.ok(mutations.includes(`${mutation.multiplier}×`), `${locale} ${mutation.id}`);
    }
    for (const combo of data.mutationCombinations) {
      assert.ok(mutations.includes(`status-${combo.verification_status}`), `${locale} ${combo.id}`);
    }
    assert.ok(mutations.includes('Conflicting'), locale);
    assert.ok(mutations.includes(locale === 'ph' ? 'Direktang Sagot' : 'Câu Trả Lời Trực Tiếp'), locale);

    const calculator = read(`${locale}/calculator/index.html`);
    assert.ok(calculator.includes('href="/calculator/"'), locale);
    assert.ok(calculator.includes('Community Reported'), locale);
  }
});

test('sitemaps include migrated legacy and localized pages', () => {
  const pagesSitemap = read('sitemap-pages.xml');
  for (const route of ['/', '/codes/', '/updates/', '/stock/', '/secrets/', '/adminabuse/', '/feedback/', '/ph/', '/vn/', '/ph/codes/', '/vn/mutations/']) {
    assert.ok(pagesSitemap.includes(`https://gardenhorizons.org${route}`), route);
  }
});

test('llms.txt and llms-full.txt are generated from the unified data source', () => {
  const llms = read('llms.txt');
  const full = read('llms-full.txt');
  assert.equal(llms, renderLlmsTxt(data));
  assert.equal(full, renderLlmsFullTxt(data));

  for (const plant of data.plants) {
    assert.ok(full.includes(`| ${plant.id} | ${plant.name} |`), plant.id);
  }
  for (const mutation of data.mutations) {
    assert.ok(full.includes(`| ${mutation.id} | ${mutation.name} | ${mutation.multiplier}× |`), mutation.id);
  }
  for (const source of data.sources) {
    assert.ok(llms.includes(source.name), source.id);
  }

  const activeStart = llms.indexOf('### Active');
  const expiredStart = llms.indexOf('### Expired archive');
  assert.ok(activeStart > 0 && expiredStart > activeStart);
  const activeSection = llms.slice(activeStart, expiredStart);
  const expiredSection = llms.slice(expiredStart);
  assert.ok(activeSection.includes('- MONSTER: '));
  assert.equal((activeSection.match(/^- [A-Z0-9]+: /gm) || []).length, 1);
  for (const entry of data.codes.filter((code) => code.status === 'expired')) {
    assert.ok(expiredSection.includes(`- ${entry.code}: `), entry.code);
  }

  const stale = ['200,000', 'updated daily', 'tested daily', 'Official Roblox Experience', 'official formula', 'Dawnbot', 'pulled directly from Discord'];
  for (const phrase of stale) {
    assert.ok(!llms.includes(phrase), `llms.txt still mentions ${phrase}`);
    assert.ok(!full.includes(phrase), `llms-full.txt still mentions ${phrase}`);
  }
});
