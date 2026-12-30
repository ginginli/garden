'use strict';

const fs = require('fs');
const path = require('path');

const { loadData } = require('./lib/data');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const REPORTS_DIR = path.join(ROOT, 'reports');

const DEFAULT_API = 'https://garden-horizons.fandom.com/api.php';
const USER_AGENT = 'GardenHorizonsDataSync/1.0 (https://gardenhorizons.org; automated community data sync)';
const PLANT_FIELDS = ['rarity', 'base_value', 'base_weight', 'seed_cost'];
const PLANT_IMAGES_DIR = path.join(ROOT, 'calculator', 'images', 'plants');
const FALLBACK_PLANT_IMAGE = '/icon.png';
const IMPORT_NOTE = 'Imported automatically from the Fandom Wiki; not independently verified in-game.';

function parseArgs(argv) {
  const options = { apply: false, includeNew: false, api: DEFAULT_API, today: new Date().toISOString().slice(0, 10), reportsDir: REPORTS_DIR };
  for (const arg of argv) {
    if (arg === '--apply') options.apply = true;
    else if (arg === '--include-new') options.includeNew = true;
    else if (arg.startsWith('--api=')) options.api = arg.slice(6);
    else if (arg.startsWith('--today=')) options.today = arg.slice(8);
    else if (arg.startsWith('--reports-dir=')) options.reportsDir = arg.slice(14);
    else if (arg === '--help') {
      console.log('Usage: node scripts/sync-fandom.js [--apply] [--include-new] [--api=<url>] [--today=YYYY-MM-DD]');
      console.log('  Default mode is a dry run that only writes a report under reports/.');
      console.log('  --apply writes changed values to data/, updates the changelog and sources.json.');
      console.log('  --include-new with --apply also appends new wiki plants with complete fields');
      console.log('  (rarity, base value, base weight) and all new non-variant mutations.');
      process.exit(0);
    }
  }
  return options;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiGet(api, params) {
  const url = new URL(api);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('format', 'json');
  url.searchParams.set('formatversion', '2');

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url.pathname}?${params.action || ''}`);
      const json = await response.json();
      if (json.error) throw new Error(`MediaWiki API error: ${json.error.code} ${json.error.info || ''}`);
      return json;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await sleep(1000 * attempt);
    }
  }
  throw lastError;
}

async function listCategoryMembers(api, category) {
  const titles = [];
  let cont = null;
  do {
    const params = {
      action: 'query',
      list: 'categorymembers',
      cmtitle: category,
      cmnamespace: '0',
      cmlimit: '500'
    };
    if (cont) params.cmcontinue = cont;
    const json = await apiGet(api, params);
    for (const member of (json.query && json.query.categorymembers) || []) titles.push(member.title);
    cont = json.continue ? json.continue.cmcontinue : null;
    if (cont) await sleep(300);
  } while (cont);
  return titles;
}

async function fetchWikitext(api, titles) {
  const pages = [];
  const chunks = [];
  for (let i = 0; i < titles.length; i += 50) chunks.push(titles.slice(i, i + 50));
  for (const chunk of chunks) {
    const json = await apiGet(api, {
      action: 'query',
      prop: 'revisions',
      rvprop: 'content|timestamp|ids',
      rvslots: 'main',
      titles: chunk.join('|')
    });
    for (const page of (json.query && json.query.pages) || []) {
      const revision = !page.missing && page.revisions && page.revisions[0];
      pages.push({
        title: page.title,
        missing: Boolean(page.missing),
        revid: revision ? revision.revid : null,
        timestamp: revision ? revision.timestamp : null,
        content: revision ? revision.slots.main.content : null
      });
    }
    await sleep(400);
  }
  return pages;
}

async function fetchPageImages(api, titles) {
  const images = new Map();
  const chunks = [];
  for (let i = 0; i < titles.length; i += 50) chunks.push(titles.slice(i, i + 50));
  for (const chunk of chunks) {
    const json = await apiGet(api, {
      action: 'query',
      prop: 'pageimages',
      piprop: 'thumbnail',
      pithumbsize: '512',
      titles: chunk.join('|')
    });
    for (const page of (json.query && json.query.pages) || []) {
      if (page.thumbnail && page.thumbnail.source) images.set(normalizeKey(page.title), page.thumbnail.source);
    }
  }
  return images;
}

async function downloadPlantImage({ url, id }) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('image URL is not HTTPS');
  if (!/(^|\.)(wikia\.nocookie\.net|fandom\.com)$/i.test(parsed.hostname)) throw new Error('image host not allowed: ' + parsed.hostname);
  const extMatch = parsed.pathname.match(/\.(png|jpe?g|webp|gif)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase().replace('jpeg', 'jpg') : 'png';
  const filename = `${id}.${ext}`;
  const filePath = path.join(PLANT_IMAGES_DIR, filename);
  const webPath = `/calculator/images/plants/${filename}`;
  if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) return { image: webPath, downloaded: false };
  const response = await fetch(parsed, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`image download failed: HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!/^image\//i.test(contentType)) throw new Error('image download returned non-image content');
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0) throw new Error('image download returned empty body');
  if (buffer.length > 5 * 1024 * 1024) throw new Error('image download exceeds 5 MB');
  fs.mkdirSync(PLANT_IMAGES_DIR, { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return { image: webPath, downloaded: true };
}

function normalizeKey(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function slugifyId(name) {
  const slug = String(name || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'entry';
}

function uniqueId(baseId, existingIds) {
  if (!existingIds.has(baseId)) return baseId;
  let suffix = 2;
  while (existingIds.has(`${baseId}-${suffix}`)) suffix += 1;
  return `${baseId}-${suffix}`;
}

function isCompletePlant(fields) {
  return Boolean(fields && fields.rarity && fields.base_value != null && fields.base_weight != null);
}

function buildPlantEntry({ id, title, fields, image }) {
  return {
    id,
    name: title,
    emoji: '',
    image: image || FALLBACK_PLANT_IMAGE,
    rarity: fields.rarity,
    base_value: fields.base_value,
    base_weight: fields.base_weight,
    seed_cost: fields.seed_cost == null ? null : fields.seed_cost,
    harvest_type: null,
    growth_stages: ['unripe', 'ripened', 'lush'],
    supported_variants: ['none', 'silver', 'gold'],
    grow_time_seconds: null,
    acquisition: 'Not documented',
    game_version: null,
    verification_status: 'community_reported',
    last_verified: null,
    source_ids: ['fandom-wiki'],
    notes: [IMPORT_NOTE]
  };
}

function buildMutationEntry({ id, name, multiplier, type, obtainment }) {
  const mutationType = ['weather', 'combo', 'admin'].includes(type) ? type : 'admin';
  return {
    id,
    name,
    emoji: '',
    multiplier,
    source_weather: null,
    mutation_type: mutationType,
    trigger: obtainment || 'Not documented',
    stacking_rule: 'unknown',
    compatible_mutations: [],
    incompatible_mutations: [],
    game_version: null,
    verification_status: 'community_reported',
    last_verified: null,
    source_ids: ['fandom-wiki'],
    notes: [IMPORT_NOTE]
  };
}

function extractTemplate(text, name) {
  const start = text.indexOf('{{' + name);
  if (start === -1) return null;
  const next = text[start + 2 + name.length];
  if (!/[\s|}\]]/.test(next)) return null;
  let depth = 0;
  let i = start;
  while (i < text.length - 1) {
    const pair = text.slice(i, i + 2);
    if (pair === '{{') {
      depth += 1;
      i += 2;
      continue;
    }
    if (pair === '}}') {
      depth -= 1;
      i += 2;
      if (depth === 0) return text.slice(start + 2, i - 2);
      continue;
    }
    i += 1;
  }
  return null;
}

function splitTemplateParams(body) {
  const parts = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < body.length; i += 1) {
    const pair = body.slice(i, i + 2);
    if (pair === '{{' || pair === '[[') {
      depth += 1;
      current += pair;
      i += 1;
      continue;
    }
    if (pair === '}}' || pair === ']]') {
      depth -= 1;
      current += pair;
      i += 1;
      continue;
    }
    if (body[i] === '|' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += body[i];
  }
  parts.push(current);
  const params = {};
  for (const part of parts.slice(1)) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) params[key] = value;
  }
  return params;
}

function parseNumberToken(raw, { allowSuffix = true } = {}) {
  const cleaned = String(raw || '').replace(/,/g, '').trim();
  const match = cleaned.match(/^(-?[0-9]+(?:\.[0-9]+)?)\s*([kKmM])?/);
  if (!match) return null;
  let value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  if (allowSuffix && match[2]) value *= match[2].toLowerCase() === 'k' ? 1000 : 1000000;
  return Number(value.toFixed(6));
}

function parseCurrency(value) {
  if (value == null) return null;
  const text = String(value).trim();
  if (!text || /^none\b/i.test(text) || /^n\/a\b/i.test(text)) return null;
  const template = text.match(/\{\{\s*shillings\s*\|([^}]+)\}\}/i);
  if (template) return parseNumberToken(template[1]);
  return null;
}

function parseWeight(value) {
  if (value == null) return null;
  const text = String(value).trim();
  if (!text || /^none\b/i.test(text) || /^n\/a\b/i.test(text)) return null;
  const template = text.match(/\{\{\s*kg\s*\|([^}]+)\}\}/i);
  const raw = template ? template[1] : text;
  const cleaned = raw.replace(/,/g, '').replace(/\s*kg\s*$/i, '').trim();
  const match = cleaned.match(/^([0-9]+(?:\.[0-9]+)?)/);
  if (!match) return null;
  const value2 = Number(match[1]);
  return Number.isFinite(value2) ? Number(value2.toFixed(6)) : null;
}

function parseRarity(value) {
  if (value == null) return null;
  const text = String(value).split('\n')[0].split('|')[0].trim();
  if (!text || /^none\b/i.test(text) || /^n\/a\b/i.test(text)) return null;
  if (!/^[A-Za-z][A-Za-z -]{1,24}$/.test(text)) return null;
  return text;
}

function parsePlantPage(page) {
  if (!page.content) return { fields: {}, error: 'page content unavailable' };
  const body = extractTemplate(page.content, 'Seeds');
  if (!body) return { fields: {}, error: 'no {{Seeds}} infobox template found' };
  const params = splitTemplateParams(body);
  const fields = {};
  const rarity = parseRarity(params.rarity);
  if (rarity !== null) fields.rarity = rarity;
  const baseValue = parseCurrency(params.base_value);
  if (baseValue !== null) fields.base_value = baseValue;
  const baseWeight = parseWeight(params.base_kg);
  if (baseWeight !== null) fields.base_weight = baseWeight;
  const seedCost = parseCurrency(params.seed_cost);
  if (seedCost !== null) fields.seed_cost = seedCost;
  return { fields, error: null };
}

function stripWikiMarkup(text) {
  return String(text || '')
    .replace(/\{\{\s*MutationColor\s*\|([^}]+)\}\}/gi, '$1')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const MUTATION_CATEGORY_TYPES = {
  variant: 'variant',
  weather: 'weather',
  'fusion/combinations': 'combo',
  'admin-exclusive': 'admin',
  unreleased: 'unreleased'
};

function parseMutationsPage(page) {
  if (!page.content) return { mutations: [], error: 'page content unavailable' };
  const heading = page.content.match(/==\s*Mutations\s*==/);
  if (!heading) return { mutations: [], error: 'no == Mutations == section found' };
  const afterHeading = page.content.slice(heading.index + heading[0].length);
  const tabberEnd = afterHeading.indexOf('</tabber>');
  const nextHeading = afterHeading.search(/\n==\s*[^=]/);
  let block = afterHeading;
  if (tabberEnd !== -1) block = block.slice(0, tabberEnd);
  else if (nextHeading !== -1) block = block.slice(0, nextHeading);
  block = block.replace(/<tabber>/g, '').trim();

  const tabs = block.split(/\n\s*\|-\|\s*/);
  const mutations = [];
  for (const tab of tabs) {
    const lines = tab.split('\n');
    const labelMatch = lines[0].match(/^\s*([A-Za-z][A-Za-z/ -]*?)\s*=?\s*$/);
    if (!labelMatch) continue;
    const category = labelMatch[1].trim();
    const rows = tab.split(/\n\s*\|\-\s*\n/).slice(1);
    for (const row of rows) {
      const cells = row
        .split('\n')
        .filter((line) => line.trim().startsWith('|') && !line.trim().startsWith('|-'))
        .map((line) => line.trim().slice(1).trim());
      if (cells.length < 3) continue;
      const name = stripWikiMarkup(cells[0]);
      if (!name || /^n\/a$/i.test(name) || /^file:/i.test(name)) continue;
      const multiplierMatch = cells[2].match(/\(?\s*([0-9]+(?:\.[0-9]+)?)\s*[xX]\s*\)?/);
      if (!multiplierMatch) continue;
      mutations.push({
        name,
        multiplier: Number(multiplierMatch[1]),
        category,
        type: MUTATION_CATEGORY_TYPES[category.toLowerCase()] || category.toLowerCase(),
        obtainment: stripWikiMarkup(cells[3] || '')
      });
    }
  }
  return { mutations, error: mutations.length ? null : 'no mutation rows parsed' };
}

function valuesEqual(field, a, b) {
  if (field === 'rarity') return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9;
  return a === b;
}

function comparePlants(localPlants, wikiPlantPages) {
  const wikiByKey = new Map();
  for (const page of wikiPlantPages) {
    if (page.missing || !page.content) continue;
    wikiByKey.set(normalizeKey(page.title), page);
  }
  const matchedKeys = new Set();
  const changes = [];
  const skipped = [];
  for (const plant of localPlants) {
    const page = wikiByKey.get(normalizeKey(plant.name)) || wikiByKey.get(normalizeKey(plant.id));
    if (!page) {
      skipped.push({ plant_id: plant.id, reason: 'no matching wiki page' });
      continue;
    }
    matchedKeys.add(normalizeKey(page.title));
    const parsed = parsePlantPage(page);
    if (parsed.error) {
      skipped.push({ plant_id: plant.id, wiki_title: page.title, reason: parsed.error });
      continue;
    }
    for (const field of PLANT_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(parsed.fields, field)) continue;
      const current = plant[field];
      const next = parsed.fields[field];
      if (valuesEqual(field, current, next)) continue;
      if (plant.verification_status === 'verified') {
        skipped.push({ plant_id: plant.id, field, reason: 'tracked entry is Verified in-game; automatic overwrite skipped', wiki_value: next });
        continue;
      }
      changes.push({
        plant_id: plant.id,
        plant_name: plant.name,
        wiki_title: page.title,
        field,
        previous: current,
        current: next
      });
    }
  }
  const newPlants = wikiPlantPages
    .filter((page) => !page.missing && page.content && !matchedKeys.has(normalizeKey(page.title)))
    .map((page) => {
      const parsed = parsePlantPage(page);
      return {
        wiki_title: page.title,
        parsed_fields: parsed.error ? null : parsed.fields,
        parse_error: parsed.error
      };
    });
  return { changes, skipped, newPlants };
}

function compareMutations(localMutations, wikiMutations) {
  const wikiByKey = new Map();
  for (const mutation of wikiMutations) wikiByKey.set(normalizeKey(mutation.name), mutation);
  const matchedKeys = new Set();
  const changes = [];
  const skipped = [];
  for (const mutation of localMutations) {
    const wiki = wikiByKey.get(normalizeKey(mutation.name)) || wikiByKey.get(normalizeKey(mutation.id));
    if (!wiki) {
      skipped.push({ mutation_id: mutation.id, reason: 'no matching wiki mutation row' });
      continue;
    }
    matchedKeys.add(normalizeKey(wiki.name));
    if (valuesEqual('multiplier', mutation.multiplier, wiki.multiplier)) continue;
    if (mutation.verification_status === 'verified') {
      skipped.push({ mutation_id: mutation.id, field: 'multiplier', reason: 'tracked entry is Verified in-game; automatic overwrite skipped', wiki_value: wiki.multiplier });
      continue;
    }
    changes.push({
      mutation_id: mutation.id,
      mutation_name: mutation.name,
      field: 'multiplier',
      previous: mutation.multiplier,
      current: wiki.multiplier,
      wiki_category: wiki.category
    });
  }
  const newMutations = wikiMutations
    .filter((mutation) => mutation.type !== 'variant' && !matchedKeys.has(normalizeKey(mutation.name)))
    .map((mutation) => ({
      name: mutation.name,
      multiplier: mutation.multiplier,
      category: mutation.category,
      type: mutation.type,
      obtainment: mutation.obtainment
    }));
  return { changes, skipped, newMutations };
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function applyChanges({ data, plantChanges, mutationChanges, newPlants, newMutations, addedPlants = [], addedMutations = [], today }) {
  const plants = data.plants;
  const mutations = data.mutations;
  const appliedPlants = [];
  const appliedMutations = [];
  const addedPlantRecords = [];
  const addedMutationRecords = [];

  for (const change of plantChanges) {
    const plant = plants.find((entry) => entry.id === change.plant_id);
    if (!plant || plant[change.field] === change.current) continue;
    plant[change.field] = change.current;
    if (!Array.isArray(plant.source_ids) || !plant.source_ids.includes('fandom-wiki')) {
      plant.source_ids = [...(plant.source_ids || []), 'fandom-wiki'];
    }
    appliedPlants.push(change);
  }
  for (const change of mutationChanges) {
    const mutation = mutations.find((entry) => entry.id === change.mutation_id);
    if (!mutation || mutation.multiplier === change.current) continue;
    mutation.multiplier = change.current;
    if (!Array.isArray(mutation.source_ids) || !mutation.source_ids.includes('fandom-wiki')) {
      mutation.source_ids = [...(mutation.source_ids || []), 'fandom-wiki'];
    }
    appliedMutations.push(change);
  }
  for (const entry of addedPlants) {
    if (plants.some((plant) => plant.id === entry.id)) continue;
    plants.push(entry);
    addedPlantRecords.push(entry);
  }
  for (const entry of addedMutations) {
    if (mutations.some((mutation) => mutation.id === entry.id)) continue;
    mutations.push(entry);
    addedMutationRecords.push(entry);
  }

  const changedCount = appliedPlants.length + appliedMutations.length;
  const addedCount = addedPlantRecords.length + addedMutationRecords.length;
  if (changedCount === 0 && addedCount === 0) {
    return { appliedPlants, appliedMutations, addedPlants: [], addedMutations: [], changelogEntry: null };
  }

  writeJson(path.join(DATA_DIR, 'plants.json'), plants);
  writeJson(path.join(DATA_DIR, 'mutations.json'), mutations);

  const meta = data.meta;
  meta.data_version = today;
  writeJson(path.join(DATA_DIR, 'meta.json'), meta);

  const sources = data.sources;
  const fandom = sources.find((source) => source.id === 'fandom-wiki');
  if (fandom) {
    fandom.retrieved_at = today;
    writeJson(path.join(DATA_DIR, 'sources.json'), sources);
  }

  const updatesBase = appliedPlants.filter((change) => change.field === 'base_value').map((change) => ({
    plant_id: change.plant_id,
    previous: change.previous,
    current: change.current,
    source_ids: ['fandom-wiki'],
    verification: 'Community Reported from the Fandom Wiki; not verified in-game.'
  }));
  const updatesSeed = appliedPlants.filter((change) => change.field === 'seed_cost').map((change) => ({
    plant_id: change.plant_id,
    previous: change.previous,
    current: change.current,
    source_ids: ['fandom-wiki'],
    verification: 'Community Reported from the Fandom Wiki; not verified in-game.'
  }));
  const updatesMutation = appliedMutations.map((change) => ({
    mutation_id: change.mutation_id,
    previous: change.previous,
    current: change.current,
    source_ids: ['fandom-wiki'],
    verification: 'Community Reported from the Fandom Wiki; not verified in-game.'
  }));
  const changes = [
    ...appliedPlants.map((change) => ({
      item: `plant ${change.plant_id} ${change.field}`,
      previous: change.previous === null ? 'Not documented' : String(change.previous),
      current: change.current === null ? 'Not documented' : String(change.current),
      source_ids: ['fandom-wiki'],
      verification: 'Automated crawl of the Fandom Wiki page; Community Reported, not verified in-game.'
    })),
    ...appliedMutations.map((change) => ({
      item: `mutation ${change.mutation_id} multiplier`,
      previous: String(change.previous),
      current: String(change.current),
      source_ids: ['fandom-wiki'],
      verification: 'Automated crawl of the Fandom Wiki Mutations page; Community Reported, not verified in-game.'
    })),
    ...addedPlantRecords.map((plant) => ({
      item: `plant ${plant.id} added`,
      previous: 'Not tracked',
      current: `${plant.name} added from the Fandom Wiki (rarity ${plant.rarity}, base value ${plant.base_value}, base weight ${plant.base_weight}${plant.seed_cost == null ? '' : `, seed cost ${plant.seed_cost}`})`,
      source_ids: ['fandom-wiki'],
      verification: 'Automated crawl of the Fandom Wiki plant page; Community Reported, not verified in-game.'
    })),
    ...addedMutationRecords.map((mutation) => ({
      item: `mutation ${mutation.id} added`,
      previous: 'Not tracked',
      current: `${mutation.name} ×${mutation.multiplier} added from the Fandom Wiki Mutations page (${mutation.mutation_type})`,
      source_ids: ['fandom-wiki'],
      verification: 'Automated crawl of the Fandom Wiki Mutations page; Community Reported, not verified in-game.'
    }))
  ];

  const changelog = data.dataChangeLog;
  const entryId = `${today}-fandom-wiki-sync`;
  const untrackedNote = newPlants.length || newMutations.length
    ? ` Untracked wiki entries found (not included automatically): ${newPlants.length} plant page(s), ${newMutations.length} mutation row(s).`
    : '';
  let entry = changelog.find((item) => item.id === entryId);
  if (!entry) {
    entry = {
      id: entryId,
      date: today,
      game_version: null,
      verification_date: null,
      title: '',
      summary: '',
      added_plants: [],
      removed_plants: [],
      updated_base_values: [],
      updated_mutation_multipliers: [],
      updated_weather_rules: [],
      updated_stacking_rules: [],
      updated_seed_costs: [],
      changes: [],
      source_ids: ['fandom-wiki'],
      links: ['/plants/', '/mutations/', '/data/', '/data/changelog/']
    };
    changelog.push(entry);
  }
  if (!Array.isArray(entry.added_plants)) entry.added_plants = [];
  for (const plant of addedPlantRecords) {
    if (!entry.added_plants.includes(plant.id)) entry.added_plants.push(plant.id);
  }
  const mergeList = (existing, incoming, keyFields) => {
    for (const item of incoming) {
      const key = keyFields.map((field) => item[field]).join('|');
      const index = existing.findIndex((old) => keyFields.map((field) => old[field]).join('|') === key && old.previous === item.previous);
      if (index >= 0) existing[index] = item;
      else existing.push(item);
    }
  };
  mergeList(entry.changes, changes, ['item']);
  mergeList(entry.updated_base_values, updatesBase, ['plant_id']);
  mergeList(entry.updated_seed_costs, updatesSeed, ['plant_id']);
  mergeList(entry.updated_mutation_multipliers, updatesMutation, ['mutation_id']);
  const addedPlantChangeCount = entry.changes.filter((change) => /^plant .+ added$/.test(change.item)).length;
  const addedMutationChangeCount = entry.changes.filter((change) => /^mutation .+ added$/.test(change.item)).length;
  const totalAddedCount = addedPlantChangeCount + addedMutationChangeCount;
  const updatedChangeCount = entry.changes.length - totalAddedCount;
  const inclusionNote = totalAddedCount
    ? ` and included ${addedPlantChangeCount} new plant(s) and ${addedMutationChangeCount} new mutation(s)`
    : '';
  entry.title = totalAddedCount
    ? (updatedChangeCount ? 'Fandom Wiki sync: new plants and mutations included; values refreshed' : 'Fandom Wiki sync: new plants and mutations included')
    : 'Fandom Wiki sync: plant values and mutation multipliers refreshed';
  entry.summary = `Automated crawl of the Garden Horizons Fandom Wiki (MediaWiki API) found ${updatedChangeCount} changed field(s)${inclusionNote}. Values remain Community Reported and are not verified in-game.${untrackedNote}`;
  writeJson(path.join(DATA_DIR, 'data-change-log.json'), changelog);

  return { appliedPlants, appliedMutations, addedPlants: addedPlantRecords, addedMutations: addedMutationRecords, changelogEntry: entry };
}

function renderMarkdownReport(report) {
  const included = report.included || { plants: [], mutations: [] };
  const lines = [];
  lines.push(`# Fandom Wiki Sync Report — ${report.date}`);
  lines.push('');
  lines.push(`- Generated at: ${report.generated_at}`);
  lines.push(`- Mode: ${report.applied ? 'apply' : 'dry-run'}`);
  lines.push(`- Source: ${report.api}`);
  lines.push(`- Wiki plant pages scanned: ${report.wiki.plant_pages}`);
  lines.push(`- Wiki mutation rows scanned: ${report.wiki.mutation_rows}`);
  lines.push(`- Tracked plant field changes: ${report.changes.plants.length}`);
  lines.push(`- Tracked mutation multiplier changes: ${report.changes.mutations.length}`);
  lines.push(`- New plants included: ${included.plants.length}`);
  lines.push(`- New mutations included: ${included.mutations.length}`);
  lines.push(`- New wiki plant pages not tracked: ${report.untracked.plants.length}`);
  lines.push(`- New wiki mutation rows not tracked: ${report.untracked.mutations.length}`);
  lines.push('');
  if (report.changes.plants.length) {
    lines.push('## Plant changes');
    lines.push('');
    lines.push('| Plant | Field | Previous | Wiki |');
    lines.push('| --- | --- | --- | --- |');
    for (const change of report.changes.plants) lines.push(`| ${change.plant_id} | ${change.field} | ${change.previous} | ${change.current} |`);
    lines.push('');
  }
  if (report.changes.mutations.length) {
    lines.push('## Mutation changes');
    lines.push('');
    lines.push('| Mutation | Previous | Wiki |');
    lines.push('| --- | --- | --- |');
    for (const change of report.changes.mutations) lines.push(`| ${change.mutation_id} | ${change.previous} | ${change.current} |`);
    lines.push('');
  }
  if (included.plants.length) {
    lines.push('## Included new plants');
    lines.push('');
    lines.push('| Plant ID | Wiki page | Rarity | Base value | Base weight | Seed cost | Image |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const plant of included.plants) lines.push(`| ${plant.plant_id} | ${plant.wiki_title} | ${plant.rarity} | ${plant.base_value} | ${plant.base_weight} | ${plant.seed_cost == null ? 'Not documented' : plant.seed_cost} | ${plant.image} |`);
    lines.push('');
  }
  if (included.mutations.length) {
    lines.push('## Included new mutations');
    lines.push('');
    lines.push('| Mutation ID | Name | Multiplier | Type | Wiki category |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const mutation of included.mutations) lines.push(`| ${mutation.mutation_id} | ${mutation.name} | ×${mutation.multiplier} | ${mutation.mutation_type} | ${mutation.wiki_category} |`);
    lines.push('');
  }
  if (report.skipped.length) {
    lines.push('## Skipped / unparseable');
    lines.push('');
    for (const item of report.skipped) lines.push(`- ${JSON.stringify(item)}`);
    lines.push('');
  }
  if (report.untracked.plants.length) {
    lines.push('## Untracked wiki plant pages');
    lines.push('');
    for (const item of report.untracked.plants) lines.push(`- ${item.wiki_title}${item.parse_error ? ` (${item.parse_error})` : ''}`);
    lines.push('');
  }
  if (report.untracked.mutations.length) {
    lines.push('## Untracked wiki mutation rows');
    lines.push('');
    for (const item of report.untracked.mutations) lines.push(`- ${item.name} ×${item.multiplier} (${item.category})`);
    lines.push('');
  }
  return lines.join('\n') + '\n';
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const data = loadData();

  const plantTitles = await listCategoryMembers(options.api, 'Category:Plants');
  const plantPages = await fetchWikitext(options.api, plantTitles);
  const mutationsPage = (await fetchWikitext(options.api, ['Mutations']))[0];
  const parsedMutations = parseMutationsPage(mutationsPage);

  const plantDiff = comparePlants(data.plants, plantPages);
  const mutationDiff = compareMutations(data.mutations, parsedMutations.mutations);

  const includedPlants = [];
  const includedMutations = [];
  let remainingPlants = plantDiff.newPlants;
  let remainingMutations = mutationDiff.newMutations;

  if (options.apply && options.includeNew) {
    const completeCandidates = plantDiff.newPlants.filter((candidate) => !candidate.parse_error && isCompletePlant(candidate.parsed_fields));
    const includedTitles = new Set(completeCandidates.map((candidate) => candidate.wiki_title));
    remainingPlants = plantDiff.newPlants.filter((candidate) => !includedTitles.has(candidate.wiki_title));

    let imageMap = new Map();
    if (completeCandidates.length) {
      try {
        imageMap = await fetchPageImages(options.api, completeCandidates.map((candidate) => candidate.wiki_title));
      } catch (error) {
        console.error('Warning: page image lookup failed: ' + error.message);
      }
    }
    const existingPlantIds = new Set(data.plants.map((plant) => plant.id));
    for (const candidate of completeCandidates) {
      const id = uniqueId(slugifyId(candidate.wiki_title), existingPlantIds);
      existingPlantIds.add(id);
      let image = FALLBACK_PLANT_IMAGE;
      const imageUrl = imageMap.get(normalizeKey(candidate.wiki_title)) || null;
      if (imageUrl) {
        try {
          const result = await downloadPlantImage({ url: imageUrl, id });
          image = result.image;
        } catch (error) {
          console.error(`Warning: could not download image for ${candidate.wiki_title}: ${error.message}`);
        }
        await sleep(200);
      }
      const entry = buildPlantEntry({ id, title: candidate.wiki_title, fields: candidate.parsed_fields, image });
      includedPlants.push({ entry, wiki_title: candidate.wiki_title, image_url: imageUrl });
    }

    const existingMutationIds = new Set(data.mutations.map((mutation) => mutation.id));
    for (const candidate of mutationDiff.newMutations) {
      const id = uniqueId(slugifyId(candidate.name), existingMutationIds);
      existingMutationIds.add(id);
      const entry = buildMutationEntry({ id, name: candidate.name, multiplier: candidate.multiplier, type: candidate.type, obtainment: candidate.obtainment });
      includedMutations.push({ entry, wiki_category: candidate.category });
    }
    remainingMutations = [];
  }

  let applied = null;
  if (options.apply) {
    applied = applyChanges({
      data,
      plantChanges: plantDiff.changes,
      mutationChanges: mutationDiff.changes,
      newPlants: remainingPlants,
      newMutations: remainingMutations,
      addedPlants: includedPlants.map((record) => record.entry),
      addedMutations: includedMutations.map((record) => record.entry),
      today: options.today
    });
  }

  const report = {
    date: options.today,
    generated_at: new Date().toISOString(),
    applied: Boolean(options.apply),
    include_new: Boolean(options.includeNew),
    api: options.api,
    wiki: {
      plant_pages: plantPages.filter((page) => !page.missing && page.content).length,
      category_plant_titles: plantTitles.length,
      mutation_rows: parsedMutations.mutations.length,
      mutations_page_revid: mutationsPage ? mutationsPage.revid : null,
      mutations_page_timestamp: mutationsPage ? mutationsPage.timestamp : null,
      mutations_page_error: parsedMutations.error
    },
    changes: {
      plants: plantDiff.changes,
      mutations: mutationDiff.changes
    },
    included: {
      plants: includedPlants.map((record) => ({
        plant_id: record.entry.id,
        name: record.entry.name,
        wiki_title: record.wiki_title,
        image: record.entry.image,
        image_url: record.image_url,
        rarity: record.entry.rarity,
        base_value: record.entry.base_value,
        base_weight: record.entry.base_weight,
        seed_cost: record.entry.seed_cost
      })),
      mutations: includedMutations.map((record) => ({
        mutation_id: record.entry.id,
        name: record.entry.name,
        multiplier: record.entry.multiplier,
        mutation_type: record.entry.mutation_type,
        wiki_category: record.wiki_category
      }))
    },
    applied_changes: applied
      ? {
          plants: applied.appliedPlants.length,
          mutations: applied.appliedMutations.length,
          added_plants: applied.addedPlants.length,
          added_mutations: applied.addedMutations.length,
          changelog_entry_id: applied.changelogEntry ? applied.changelogEntry.id : null
        }
      : null,
    skipped: [...plantDiff.skipped, ...mutationDiff.skipped],
    untracked: {
      plants: remainingPlants,
      mutations: remainingMutations
    }
  };

  fs.mkdirSync(options.reportsDir, { recursive: true });
  const base = path.join(options.reportsDir, `fandom-sync-${options.today}`);
  writeJson(`${base}.json`, report);
  fs.writeFileSync(`${base}.md`, renderMarkdownReport(report));

  console.log(`Fandom Wiki sync (${options.apply ? 'apply' : 'dry-run'})`);
  console.log(`  Plant pages scanned: ${report.wiki.plant_pages}`);
  console.log(`  Mutation rows scanned: ${report.wiki.mutation_rows}`);
  console.log(`  Plant field changes: ${report.changes.plants.length}`);
  console.log(`  Mutation changes: ${report.changes.mutations.length}`);
  console.log(`  Skipped: ${report.skipped.length}`);
  console.log(`  Included new entries: ${includedPlants.length} plant(s), ${includedMutations.length} mutation(s)`);
  console.log(`  Untracked wiki plants: ${report.untracked.plants.length}, mutations: ${report.untracked.mutations.length}`);
  for (const change of report.changes.plants) {
    console.log(`  ~ plant ${change.plant_id}.${change.field}: ${change.previous} -> ${change.current}`);
  }
  for (const change of report.changes.mutations) {
    console.log(`  ~ mutation ${change.mutation_id}.multiplier: ${change.previous} -> ${change.current}`);
  }
  for (const record of includedPlants) {
    console.log(`  + plant ${record.entry.id} (${record.entry.name}): ${record.entry.rarity}, value ${record.entry.base_value}, weight ${record.entry.base_weight}, image ${record.entry.image}`);
  }
  for (const record of includedMutations) {
    console.log(`  + mutation ${record.entry.id} (${record.entry.name}): x${record.entry.multiplier} (${record.entry.mutation_type})`);
  }
  if (applied && (applied.appliedPlants.length || applied.appliedMutations.length || applied.addedPlants.length || applied.addedMutations.length)) {
    console.log(`  Applied: ${applied.appliedPlants.length} plant field(s), ${applied.appliedMutations.length} mutation multiplier(s), ${applied.addedPlants.length} new plant(s), ${applied.addedMutations.length} new mutation(s).`);
  }
  console.log(`  Report: ${base}.md`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Fandom Wiki sync failed: ' + (error && error.message ? error.message : error));
    process.exit(1);
  });
}

module.exports = {
  extractTemplate,
  splitTemplateParams,
  parsePlantPage,
  parseMutationsPage,
  comparePlants,
  compareMutations,
  normalizeKey,
  slugifyId,
  uniqueId,
  isCompletePlant,
  buildPlantEntry,
  buildMutationEntry
};
