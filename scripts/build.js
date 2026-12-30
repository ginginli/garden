'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { ROOT, loadData, STATUS_LABELS, SOURCE_TYPE_LABELS } = require('./lib/data');
const { API_ROUTE_PREFIX, API_OUTPUT_DIR, writeApiFiles } = require('./lib/api');
const { buildLlmsFiles } = require('./lib/llms');
const { BASE_URL, escapeHtml } = require('./lib/html');
const {
  SITEMAP_GROUPS,
  discoverStaticRoutes,
  gitLastmod,
  classifyStaticRoute,
  renderUrlSet,
  renderSitemapIndex
} = require('./lib/site');

const PAGES_DIR = path.join(__dirname, 'pages');
const LAST_MOD_FILE = path.join(__dirname, 'page-lastmod.json');
const SEARCH_INDEX_FILE = path.join(ROOT, 'search-index.json');
const TODAY = new Date().toISOString().slice(0, 10);

function fail(message, details) {
  console.error('BUILD FAILED: ' + message);
  if (details) {
    for (const line of details) console.error('  - ' + line);
  }
  process.exit(1);
}

function validateData(data) {
  const errors = [];
  const validStatuses = Object.keys(STATUS_LABELS);
  const validSourceTypes = Object.keys(SOURCE_TYPE_LABELS);
  const sourceIds = new Set(data.sources.map((s) => s.id));

  const unique = (items, label, key = 'id') => {
    const seen = new Set();
    for (const item of items) {
      const id = item[key];
      if (!id) errors.push(`${label} entry without ${key}`);
      else if (seen.has(id)) errors.push(`duplicate ${label} id: ${id}`);
      else seen.add(id);
    }
  };

  unique(data.plants, 'plant');
  unique(data.mutations, 'mutation');
  unique(data.growthStages, 'growth stage');
  unique(data.colorVariants, 'color variant');
  unique(data.weather, 'weather');
  unique(data.mutationCombinations, 'mutation combination');
  unique(data.verificationRecords, 'verification record', 'record_id');

  for (const source of data.sources) {
    if (!validSourceTypes.includes(source.type)) errors.push(`source ${source.id} has unknown type ${source.type}`);
  }

  const checkEntry = (entry, label) => {
    if (!validStatuses.includes(entry.verification_status)) {
      errors.push(`${label} ${entry.id} has invalid verification_status: ${entry.verification_status}`);
    }
    for (const id of entry.source_ids || []) {
      if (!sourceIds.has(id)) errors.push(`${label} ${entry.id} references unknown source ${id}`);
    }
  };

  const plantIds = new Set(data.plants.map((p) => p.id));
  const mutationIds = new Set(data.mutations.map((m) => m.id));
  const weatherIds = new Set(data.weather.map((w) => w.id));
  const stageIds = new Set(data.growthStages.map((s) => s.id));
  const variantIds = new Set(data.colorVariants.map((v) => v.id));

  for (const plant of data.plants) {
    checkEntry(plant, 'plant');
    for (const id of plant.growth_stages || []) {
      if (!stageIds.has(id)) errors.push(`plant ${plant.id} references unknown growth stage ${id}`);
    }
    for (const id of plant.supported_variants || []) {
      if (!variantIds.has(id)) errors.push(`plant ${plant.id} references unknown variant ${id}`);
    }
  }
  for (const mutation of data.mutations) {
    checkEntry(mutation, 'mutation');
    if (mutation.source_weather && !weatherIds.has(mutation.source_weather)) {
      errors.push(`mutation ${mutation.id} references unknown weather ${mutation.source_weather}`);
    }
    for (const id of mutation.incompatible_mutations || []) {
      if (!mutationIds.has(id)) errors.push(`mutation ${mutation.id} references unknown incompatible mutation ${id}`);
    }
    for (const id of mutation.requires || []) {
      if (!mutationIds.has(id)) errors.push(`mutation ${mutation.id} references unknown required mutation ${id}`);
    }
  }
  for (const combo of data.mutationCombinations) {
    checkEntry(combo, 'combination');
    for (const id of combo.inputs || []) {
      if (!mutationIds.has(id)) errors.push(`combination ${combo.id} references unknown mutation ${id}`);
    }
    for (const id of combo.requires_one_of || []) {
      if (!mutationIds.has(id)) errors.push(`combination ${combo.id} references unknown mutation ${id}`);
    }
  }
  for (const item of data.growthStages) checkEntry(item, 'growth stage');
  for (const item of data.colorVariants) checkEntry(item, 'color variant');
  for (const item of data.weather) checkEntry(item, 'weather');
  for (const weather of data.weather) {
    for (const id of weather.mutations || []) {
      if (!mutationIds.has(id)) errors.push(`weather ${weather.id} references unknown mutation ${id}`);
    }
  }
  for (const record of data.verificationRecords) {
    if (record.plant_id && !plantIds.has(record.plant_id)) {
      errors.push(`verification record ${record.record_id} references unknown plant ${record.plant_id}`);
    }
  }
  unique(data.codes, 'code', 'id');
  const codeStatuses = new Set(['active', 'expired']);
  for (const entry of data.codes) {
    checkEntry(entry, 'code');
    if (!codeStatuses.has(entry.status)) errors.push(`code ${entry.id} has invalid status: ${entry.status}`);
    if (!entry.code) errors.push(`code ${entry.id} has no code value`);
  }

  if (errors.length > 0) fail('data validation errors', errors);
}

function loadPageModules() {
  const files = fs.readdirSync(PAGES_DIR).filter((file) => file.endsWith('.js')).sort();
  return files.flatMap((file) => {
    const loaded = require(path.join(PAGES_DIR, file));
    const pages = Array.isArray(loaded) ? loaded : [loaded];
    return pages.map((page) => {
      if (!page.route || !page.output || !page.group || typeof page.render !== 'function') {
        fail(`page module ${file} must export route, output, group, render`);
      }
      if (!SITEMAP_GROUPS[page.group]) fail(`page module ${file} has unknown group ${page.group}`);
      return Object.assign({ sourceFile: file }, page);
    });
  });
}

function writeFile(relPath, content) {
  const fullPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function readJsonIfExists(file) {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function updateLastmod(tracking, renderedPages) {
  const next = {};
  for (const page of renderedPages) {
    const hash = crypto.createHash('sha256').update(page.html).digest('hex');
    const previous = tracking[page.route];
    next[page.route] = previous && previous.hash === hash
      ? previous
      : { hash, lastmod: TODAY };
  }
  return next;
}

function generateCalculatorData(data) {
  return `// AUTO-GENERATED FILE — do not edit by hand.
// Source: /data/*.json
// Regenerate with: npm run build
window.GH_DATA = ${JSON.stringify(data, null, 2)};
`;
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractSearchEntry(page) {
  const titleMatch = page.html.match(/<title>([^<]*)<\/title>/);
  const headings = [];
  const headingRegex = /<(h[123])[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = headingRegex.exec(page.html)) !== null) {
    const text = decodeEntities(match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (text) headings.push({ level: Number(match[1][1]), text });
  }
  return {
    url: page.route,
    title: titleMatch ? decodeEntities(titleMatch[1].trim()) : page.route,
    headings
  };
}

function updateSearchIndex(renderedPages) {
  const existing = readJsonIfExists(SEARCH_INDEX_FILE) || { pages: [] };
  const generated = new Map(renderedPages.map((page) => [page.route, extractSearchEntry(page)]));
  const pages = existing.pages
    .filter((page) => !generated.has(page.url))
    .concat([...generated.values()])
    .sort((a, b) => a.url.localeCompare(b.url));
  writeFile('search-index.json', JSON.stringify({ pages }, null, 2) + '\n');
}

function checkInternalLinks(pages) {
  const broken = [];
  for (const page of pages) {
    const hrefRegex = /href="([^"]+)"/g;
    let match;
    while ((match = hrefRegex.exec(page.html)) !== null) {
      const href = match[1];
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      const clean = href.split('#')[0].split('?')[0];
      if (!clean || clean === '/') continue;
      const mapped = clean.startsWith(API_ROUTE_PREFIX)
        ? '/' + API_OUTPUT_DIR + '/' + clean.slice(API_ROUTE_PREFIX.length)
        : clean;
      const full = path.join(ROOT, mapped.replace(/^\//, ''));
      if (clean.endsWith('/')) {
        if (!fs.existsSync(path.join(full, 'index.html'))) broken.push(`${page.route} -> ${href}`);
      } else if (!fs.existsSync(full)) {
        broken.push(`${page.route} -> ${href}`);
      }
    }
  }
  return [...new Set(broken)];
}

function buildSitemaps(ctx, generatedPages, lastmodMap) {
  const baseUrl = BASE_URL;
  const staticRoutes = discoverStaticRoutes(ROOT);
  const generatedByRoute = new Map(generatedPages.map((page) => [page.route, page]));
  const groups = { tools: [], data: [], guides: [], pages: [] };
  const allRoutes = new Set([...staticRoutes.keys(), ...generatedByRoute.keys()]);

  for (const route of allRoutes) {
    const generated = generatedByRoute.get(route);
    const group = generated ? generated.group : classifyStaticRoute(route);
    let lastmod = null;
    if (generated) {
      lastmod = lastmodMap[route] ? lastmodMap[route].lastmod : null;
    } else {
      lastmod = gitLastmod(ROOT, staticRoutes.get(route));
    }
    groups[group].push({ loc: route, lastmod });
  }

  const sitemapFiles = [];
  for (const [group, file] of Object.entries(SITEMAP_GROUPS)) {
    const entries = groups[group].sort((a, b) => a.loc.localeCompare(b.loc));
    const lastmods = entries.map((entry) => entry.lastmod).filter(Boolean).sort();
    writeFile(file, renderUrlSet(baseUrl, entries));
    sitemapFiles.push({ file, lastmod: lastmods.length ? lastmods[lastmods.length - 1] : null });
  }
  writeFile('sitemap.xml', renderSitemapIndex(baseUrl, sitemapFiles));
  return groups;
}

function assertAnswerPageStandards(page) {
  const html = page.html;
  const missing = [];
  if (!/<title>[^<]+<\/title>/i.test(html)) missing.push('title');
  if (!/<h1\b[^>]*>[\s\S]*?\S[\s\S]*?<\/h1>/i.test(html)) missing.push('H1');
  if (!/<link\s+[^>]*rel="canonical"[^>]*href="https:\/\/gardenhorizons\.org[^"]*"/i.test(html)) missing.push('canonical');
  if (!/id="direct-answer"/i.test(html)) missing.push('Direct Answer');
  if (!/<main\b[^>]*>[\s\S]*?<\/main>/i.test(html)) missing.push('main content');
  if (missing.length > 0) {
    fail(`page ${page.route} breaks the AI-crawlable page standard (missing: ${missing.join(', ')})`);
  }
}

function main() {
  const data = loadData();
  validateData(data);

  const pages = loadPageModules();
  const staticRoutes = discoverStaticRoutes(ROOT);
  const generatedRoutes = pages.map((page) => page.route);
  const routes = new Set([...staticRoutes.keys(), ...generatedRoutes]);
  const ctx = { data, routes, today: TODAY };

  const renderedPages = pages.map((page) => {
    const html = page.render(ctx);
    return Object.assign({}, page, { html });
  });
  for (const page of renderedPages) assertAnswerPageStandards(page);

  const previousTracking = readJsonIfExists(LAST_MOD_FILE) || {};
  const lastmodMap = updateLastmod(previousTracking, renderedPages);
  writeFile('scripts/page-lastmod.json', JSON.stringify(lastmodMap, null, 2) + '\n');

  for (const page of renderedPages) {
    writeFile(page.output, page.html);
  }
  writeFile('calculator/calculator-data.js', generateCalculatorData(data));
  const apiFileCount = writeApiFiles(data);
  const llmsFiles = buildLlmsFiles(data);
  for (const file of llmsFiles) writeFile(file.relPath, file.content);
  updateSearchIndex(renderedPages);

  const groups = buildSitemaps(ctx, renderedPages, lastmodMap);

  const brokenLinks = checkInternalLinks(renderedPages);
  if (brokenLinks.length > 0) {
    console.warn(`WARNING: ${brokenLinks.length} internal link(s) point to pages not yet generated:`);
    for (const link of brokenLinks) console.warn('  - ' + link);
  }

  for (const page of renderedPages) {
    console.log(`generated ${page.output}  (${page.html.length} bytes)`);
  }
  console.log(`sitemaps: tools=${groups.tools.length} data=${groups.data.length} guides=${groups.guides.length} pages=${groups.pages.length}`);
  console.log(`api: ${apiFileCount} static files under /${API_OUTPUT_DIR}/ (served at ${API_ROUTE_PREFIX}*)`);
  console.log(`llms: ${llmsFiles.map((file) => file.relPath).join(', ')} generated from /data/*.json`);
  console.log('build complete');
}

main();
