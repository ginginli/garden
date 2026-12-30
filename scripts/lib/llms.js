'use strict';

const { BASE_URL } = require('./html');
const { statusLabel, sourceTypeLabel, sourceMap } = require('./data');
const { DATASETS, apiPaths } = require('./api');

const PAGES = [
  { route: '/', title: 'Home', description: 'Independent fan resource overview, data status, and links to tools and datasets.' },
  { route: '/calculator/', title: 'Crop Value Calculator', description: 'Estimated crop value using base value, weight, growth stage, color variant, and mutation multipliers.' },
  { route: '/plants/', title: 'Plant Database', description: 'Searchable plant table with base value, base weight, seed cost, rarity, growth stages, and verification fields.' },
  { route: '/seeds/', title: 'Seed Database', description: 'Seed costs and acquisition sources from the unified dataset.' },
  { route: '/best-crops/', title: 'Best Crops', description: 'Rankings for beginners, budget, profit, sell value, and mutation conditions.' },
  { route: '/best-crops-for-profit/', title: 'Profit Ranking', description: 'Seed payback and profit-per-harvest calculations from the unified dataset.' },
  { route: '/mutations/', title: 'Mutation Database', description: 'All documented mutations with multipliers, triggers, combinations, incompatibilities, and verification status.' },
  { route: '/weather/', title: 'Weather Database', description: 'Weather types and their community-reported mutation mappings.' },
  { route: '/guides/mutation-stacking/', title: 'Mutation Stacking Guide', description: 'Stacking assumptions, conflicting community reports, combination rules, and test status.' },
  { route: '/guides/make-money-fast/', title: 'Money Making Guide', description: 'Farming strategies calculated from the unified dataset and labeled with verification status.' },
  { route: '/codes/', title: 'Codes Archive', description: 'Active and expired code records with verification labels and source notes.' },
  { route: '/updates/', title: 'Updates & Roadmap', description: 'Reported update timeline, unconfirmed roadmap items, and recorded data changes.' },
  { route: '/stock/', title: 'Shop Stock', description: 'Reported 5-minute restock cycle, embedded third-party YouTube stream, and weather planning data.' },
  { route: '/secrets/', title: 'Secrets & Easter Eggs', description: 'Community-reported hidden locations, devices, and messages with explicit unverified labels.' },
  { route: '/adminabuse/', title: 'Admin Abuse Status', description: 'Event date status, unconfirmed schedule, and TBA timezone table.' },
  { route: '/data/', title: 'Game Data Dataset', description: 'Dataset overview, downloads, data cards, API rules, and license/usage policy.' },
  { route: '/data/changelog/', title: 'Data Changelog', description: 'Recorded changes to the unified dataset.' },
  { route: '/data/testing/', title: 'Testing Evidence', description: 'Pending in-game verification tests and required evidence standards.' },
  { route: '/data/verification/', title: 'Verification Status', description: 'Status definitions, test queue, and source policy.' },
  { route: '/data/citation-policy/', title: 'Citation Policy', description: 'How to cite datasets, pages, and game versions; how to report errors.' },
  { route: '/about/', title: 'About & Policies', description: 'Editorial, correction, source, and game-version policies.' },
  { route: '/feedback/', title: 'Feedback', description: 'Report bugs, corrections, or feature requests; data corrections require evidence.' }
];

const LOCALIZED_ROUTES = ['/', '/calculator/', '/codes/', '/feedback/', '/mutations/', '/secrets/', '/stock/', '/updates/', '/adminabuse/'];
const LOCALIZED_LABELS = {
  ph: 'Filipino (/ph/)',
  vn: 'Vietnamese (/vn/)'
};
const LOCALIZED_PREFIX = { ph: '/ph', vn: '/vn' };

function fmt(value, fallback = 'Not recorded') {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
}

function cell(value, fallback = 'Not recorded') {
  return String(fmt(value, fallback)).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

function list(items, fallback = '—') {
  if (!Array.isArray(items) || items.length === 0) return fallback;
  return items.join(', ');
}

function sourceName(data, id) {
  const map = sourceMap(data);
  return map[id] ? map[id].name : id;
}

function sourceNames(data, ids) {
  if (!Array.isArray(ids) || ids.length === 0) return 'None recorded';
  return ids.map((id) => sourceName(data, id)).join('; ');
}

function mutationNames(data, ids) {
  const map = Object.fromEntries(data.mutations.map((mutation) => [mutation.id, mutation.name]));
  if (!Array.isArray(ids) || ids.length === 0) return '—';
  return ids.map((id) => map[id] || id).join(', ');
}

function plantName(data, id) {
  const plant = data.plants.find((item) => item.id === id);
  return plant ? plant.name : id;
}

function countsByStatus(records) {
  const counts = {};
  for (const record of records) {
    const key = record.verification_status || record.result || 'unknown';
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function statusSummary(records) {
  const counts = countsByStatus(records);
  return Object.entries(counts)
    .map(([status, count]) => `${status === 'pending' ? 'Pending' : statusLabel(status)}: ${count}`)
    .join('; ') || 'None';
}

function gameVersionLine(data) {
  return fmt(data.meta.game_version || data.gameVersions.current_version);
}

function lastVerifiedLine(data) {
  return fmt(data.meta.last_verification);
}

function websiteLinks() {
  return PAGES.map((page) => `- [${page.title}](${BASE_URL}${page.route}): ${page.description}`);
}

function localizedLinks() {
  const lines = [];
  for (const [locale, label] of Object.entries(LOCALIZED_LABELS)) {
    const prefix = LOCALIZED_PREFIX[locale];
    lines.push(`### ${label}`);
    for (const route of LOCALIZED_ROUTES) {
      const page = PAGES.find((item) => item.route === route);
      const title = route === '/' ? `Home (${label})` : page.title;
      lines.push(`- [${title}](${BASE_URL}${prefix}${route}): Localized variant of ${route}`);
    }
  }
  return lines;
}

function activeCodes(data) {
  return data.codes.filter((entry) => entry.status === 'active');
}

function expiredCodes(data) {
  return data.codes.filter((entry) => entry.status === 'expired');
}

function codeLine(entry) {
  const parts = [`${entry.code}: ${entry.reward}`];
  if (entry.description && entry.description !== entry.reward) parts.push(entry.description);
  if (entry.expired_date) parts.push(`expired ${entry.expired_date}`);
  else if (entry.expired_label) parts.push(`expired ${entry.expired_label}`);
  parts.push(statusLabel(entry.verification_status));
  return `- ${parts.join(' — ')}`;
}

function renderLlmsTxt(data) {
  const lines = [];
  lines.push('# Garden Horizons');
  lines.push('');
  lines.push(`> ${data.meta.entity_description}`);
  lines.push('');
  lines.push('Generated from the unified dataset in `/data/*.json`. This is an independent fan resource, not an official site, and is not affiliated with or endorsed by Roblox Corporation or the game developers.');
  lines.push('');
  lines.push('## Data Status');
  lines.push(`- Data version: ${fmt(data.meta.data_version)}`);
  lines.push(`- Data status: ${fmt(data.meta.data_status)}`);
  lines.push(`- Game version: ${gameVersionLine(data)}`);
  lines.push(`- Last verified: ${lastVerifiedLine(data)}`);
  lines.push(`- Plants: ${data.plants.length} documented (${statusSummary(data.plants)})`);
  lines.push(`- Mutations: ${data.mutations.length} documented (${statusSummary(data.mutations)})`);
  lines.push(`- Growth stages: ${statusSummary(data.growthStages)}`);
  lines.push(`- Color variants: ${statusSummary(data.colorVariants)}`);
  lines.push(`- Weather: ${statusSummary(data.weather)}`);
  lines.push(`- Codes: ${activeCodes(data).length} active, ${expiredCodes(data).length} expired`);
  lines.push(`- Verification records: ${data.verificationRecords.length} (${statusSummary(data.verificationRecords.map((record) => ({ verification_status: record.result })))})`);
  lines.push('');
  lines.push('No numeric value is marked Verified. Treat all numeric values as Community Reported estimates until an in-game test is recorded on `/data/testing/`.');
  lines.push('');
  lines.push('## Core Pages');
  lines.push(...websiteLinks());
  lines.push('');
  lines.push('## Localized Pages');
  for (const line of localizedLinks()) lines.push(line);
  lines.push('');
  lines.push('## Game Mechanics');
  lines.push(`- Growth stages: ${data.growthStages.map((stage) => `${stage.name} ${stage.value_multiplier}×`).join(', ')}.`);
  lines.push(`- Color variants: ${data.colorVariants.map((variant) => `${variant.name} ${variant.value_multiplier}×`).join(', ')}.`);
  lines.push(`- Weather mappings: ${data.weather.map((weather) => `${weather.name}${weather.mutations.length ? ` -> ${mutationNames(data, weather.mutations)}` : ' -> no mutations'}`).join('; ')}.`);
  lines.push(`- Mutation stacking: ${statusLabel(data.stackingRules.verification_status)}. ${data.stackingRules.rule}`);
  lines.push(`- Reported shop restock cycle: 5 minutes (Community Reported legacy report; not an official live feed).`);
  lines.push(`- Admin Abuse: next date not announced; reported Saturday schedule is Community Reported and unconfirmed.`);
  lines.push('');
  lines.push(`## Mutations (${data.mutations.length})`);
  for (const mutation of data.mutations) {
    const weather = mutation.source_weather ? `; weather: ${mutation.source_weather}` : '';
    lines.push(`- ${mutation.name}: ${mutation.multiplier}× (${mutation.trigger}${weather}; ${statusLabel(mutation.verification_status)})`);
  }
  lines.push('');
  lines.push('## Codes');
  lines.push('### Active (carried over from the legacy archive; not re-verified in-game)');
  if (activeCodes(data).length === 0) lines.push('- None recorded.');
  else for (const entry of activeCodes(data)) lines.push(codeLine(entry));
  lines.push('');
  lines.push('### Expired archive');
  if (expiredCodes(data).length === 0) lines.push('- None recorded.');
  else for (const entry of expiredCodes(data)) lines.push(codeLine(entry));
  lines.push('');
  lines.push('## Data API');
  lines.push(`- Index: ${BASE_URL}/api/data/index.json`);
  for (const dataset of DATASETS) {
    const paths = apiPaths(dataset.name);
    lines.push(`- ${dataset.title}: ${BASE_URL}${paths.json} (JSON), ${BASE_URL}${paths.csv} (CSV), ${BASE_URL}${dataset.htmlUrl} (HTML)`);
  }
  lines.push('');
  lines.push('## Sources');
  for (const source of data.sources) {
    lines.push(`- ${source.name} (${sourceTypeLabel(source.type)})${source.url ? `: ${source.url}` : ''}`);
  }
  lines.push('');
  return lines.join('\n') + '\n';
}

function renderLlmsFullTxt(data) {
  const lines = [];
  lines.push('# Garden Horizons — Complete Data Reference');
  lines.push('');
  lines.push(`> ${data.meta.entity_description}`);
  lines.push('');
  lines.push('This document is generated from the unified dataset in `/data/*.json`. It is an independent fan resource, not an official source, and is not affiliated with, endorsed by, or sponsored by Roblox Corporation or the game developers.');
  lines.push('');
  lines.push('## Site Status');
  lines.push(`- Data schema version: ${fmt(data.meta.data_schema_version)}`);
  lines.push(`- Data version: ${fmt(data.meta.data_version)}`);
  lines.push(`- Game version: ${gameVersionLine(data)}`);
  lines.push(`- Last verified: ${lastVerifiedLine(data)}`);
  lines.push(`- Data status: ${fmt(data.meta.data_status)}`);
  lines.push(`- Game version notes: ${fmt(data.gameVersions.notes)}`);
  for (const note of data.meta.notes || []) lines.push(`- Note: ${note}`);
  lines.push('');
  lines.push('## Core Pages');
  lines.push(...websiteLinks());
  lines.push('');
  lines.push('## Localized Pages');
  for (const line of localizedLinks()) lines.push(line);
  lines.push('');
  lines.push('## Calculator Notes');
  lines.push('- Inputs: base value, base weight, growth stage multiplier, color variant multiplier, and mutation multipliers.');
  lines.push(`- Mutation stacking calculation basis: ${data.stackingRules.calculation_basis}.`);
  lines.push(`- Mutation stacking rule (${statusLabel(data.stackingRules.verification_status)}): ${data.stackingRules.rule}`);
  for (const note of data.stackingRules.notes || []) lines.push(`- Stacking note: ${note}`);
  lines.push('- See `/calculator/` and `/guides/mutation-stacking/` for the full formula display, assumptions, and warnings.');
  lines.push('');
  lines.push('## Growth Stages');
  lines.push('| ID | Name | Value multiplier | Status |');
  lines.push('| --- | --- | --- | --- |');
  for (const stage of data.growthStages) {
    lines.push(`| ${cell(stage.id)} | ${cell(stage.name)} | ${stage.value_multiplier}× | ${statusLabel(stage.verification_status)} |`);
  }
  lines.push('');
  lines.push('## Color Variants');
  lines.push('| ID | Name | Value multiplier | Status |');
  lines.push('| --- | --- | --- | --- |');
  for (const variant of data.colorVariants) {
    lines.push(`| ${cell(variant.id)} | ${cell(variant.name)} | ${variant.value_multiplier}× | ${statusLabel(variant.verification_status)} |`);
  }
  lines.push('');
  lines.push('## Weather');
  lines.push('| Weather | Mutations | Growth effect | Status |');
  lines.push('| --- | --- | --- | --- |');
  for (const weather of data.weather) {
    lines.push(`| ${cell(weather.name)} | ${cell(mutationNames(data, weather.mutations), 'None recorded')} | ${cell(weather.growth_effect)} | ${statusLabel(weather.verification_status)} |`);
  }
  lines.push('');
  lines.push('## Plants');
  lines.push('| ID | Plant | Rarity | Base value | Base weight | Seed cost | Grow time (seconds) | Acquisition | Harvest type | Status |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const plant of data.plants) {
    lines.push(`| ${cell(plant.id)} | ${cell(plant.name)} | ${cell(plant.rarity)} | ${cell(plant.base_value)} | ${cell(plant.base_weight)} | ${cell(plant.seed_cost)} | ${cell(plant.grow_time_seconds)} | ${cell(plant.acquisition)} | ${cell(plant.harvest_type)} | ${statusLabel(plant.verification_status)} |`);
  }
  lines.push('');
  lines.push('## Mutations');
  lines.push('| ID | Mutation | Multiplier | Type | Trigger | Source weather | Stacking rule | Incompatible | Status |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const mutation of data.mutations) {
    lines.push(`| ${cell(mutation.id)} | ${cell(mutation.name)} | ${mutation.multiplier}× | ${cell(mutation.mutation_type)} | ${cell(mutation.trigger)} | ${cell(mutation.source_weather, 'None')} | ${cell(mutation.stacking_rule)} | ${cell(mutationNames(data, mutation.incompatible_mutations))} | ${statusLabel(mutation.verification_status)} |`);
  }
  lines.push('');
  lines.push('## Mutation Combinations');
  lines.push('| ID | Result | Type | Inputs | Requires one of | Tested | Status |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const combo of data.mutationCombinations) {
    const result = combo.result_mutation_id
      ? mutationNames(data, [combo.result_mutation_id])
      : '—';
    const inputs = mutationNames(data, combo.inputs);
    const oneOf = mutationNames(data, combo.requires_one_of);
    lines.push(`| ${cell(combo.id)} | ${cell(result)} | ${cell(combo.type)} | ${cell(inputs)} | ${cell(oneOf)} | ${combo.tested ? 'Yes' : 'No'} | ${statusLabel(combo.verification_status)} |`);
  }
  lines.push('');
  lines.push('## Codes');
  lines.push('');
  lines.push('### Active');
  lines.push('| Code | Status | Reward | Description | Added | Expired | Verification | Notes |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const entry of activeCodes(data)) {
    lines.push(`| ${cell(entry.code)} | ${cell(entry.status)} | ${cell(entry.reward)} | ${cell(entry.description)} | ${cell(entry.added_date)} | ${cell(entry.expired_date || entry.expired_label)} | ${statusLabel(entry.verification_status)} | ${cell((entry.notes || []).join(' '), 'None recorded')} |`);
  }
  lines.push('');
  lines.push('### Expired');
  lines.push('| Code | Status | Reward | Description | Added | Expired | Verification | Notes |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const entry of expiredCodes(data)) {
    lines.push(`| ${cell(entry.code)} | ${cell(entry.status)} | ${cell(entry.reward)} | ${cell(entry.description)} | ${cell(entry.added_date)} | ${cell(entry.expired_date || entry.expired_label)} | ${statusLabel(entry.verification_status)} | ${cell((entry.notes || []).join(' '), 'None recorded')} |`);
  }
  lines.push('');
  lines.push('## Verification Records');
  lines.push('| Record | Test type | Plant | Result | Game version | Tested at | Evidence | Notes |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const record of data.verificationRecords) {
    lines.push(`| ${cell(record.record_id)} | ${cell(record.test_type)} | ${cell(record.plant_id ? plantName(data, record.plant_id) : null)} | ${cell(record.result)} | ${cell(record.game_version)} | ${cell(record.tested_at)} | ${cell(record.evidence_url)} | ${cell(record.notes)} |`);
  }
  lines.push('');
  lines.push('## Game Versions');
  lines.push(`- Current recorded version: ${fmt(data.gameVersions.current_version)}`);
  lines.push(`- Notes: ${fmt(data.gameVersions.notes)}`);
  if (data.gameVersions.versions.length === 0) {
    lines.push('- No game versions are recorded.');
  } else {
    for (const version of data.gameVersions.versions) {
      lines.push(`- ${fmt(version.version)} (${fmt(version.date)}): ${fmt(version.notes)}`);
    }
  }
  lines.push('');
  lines.push('## Data Changelog');
  for (const entry of [...data.dataChangeLog].sort((a, b) => b.date.localeCompare(a.date))) {
    lines.push(`### ${entry.date} — ${entry.title}`);
    lines.push(`- Game version: ${fmt(entry.game_version)}`);
    lines.push(`- Verification date: ${fmt(entry.verification_date)}`);
    lines.push(`- Summary: ${entry.summary}`);
    lines.push(`- Sources: ${sourceNames(data, entry.source_ids)}`);
    for (const change of entry.changes || []) {
      lines.push(`- Change — ${change.item}: ${change.previous} -> ${change.current}. Verification: ${change.verification}`);
    }
    if (entry.added_plants && entry.added_plants.length) {
      lines.push(`- Added plants: ${entry.added_plants.map((id) => plantName(data, id)).join(', ')}`);
    }
    if (entry.removed_plants && entry.removed_plants.length) {
      lines.push(`- Removed plants: ${entry.removed_plants.join(', ')}`);
    }
  }
  lines.push('');
  lines.push('## Sources');
  lines.push('| ID | Name | Type | URL | Retrieved at | Notes |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const source of data.sources) {
    lines.push(`| ${cell(source.id)} | ${cell(source.name)} | ${sourceTypeLabel(source.type)} | ${cell(source.url, 'None')} | ${cell(source.retrieved_at)} | ${cell(source.notes)} |`);
  }
  lines.push('');
  lines.push('## Data API');
  lines.push(`- API index: ${BASE_URL}/api/data/index.json`);
  for (const dataset of DATASETS) {
    const paths = apiPaths(dataset.name);
    lines.push(`- ${dataset.title}: ${BASE_URL}${paths.json} (JSON), ${BASE_URL}${paths.csv} (CSV); HTML: ${BASE_URL}${dataset.htmlUrl}. ${dataset.description}`);
  }
  lines.push('');
  lines.push('## Usage Notes');
  lines.push('- Status labels: Verified, Community Reported, Unverified, Conflicting.');
  lines.push('- Do not present Community Reported, Unverified, or Conflicting values as verified facts.');
  lines.push('- No numeric value is currently Verified; see `/data/verification/` and `/data/testing/` for the pending test list.');
  lines.push('- See `/data/citation-policy/` for citation format, correction reporting, and dataset usage rules.');
  lines.push('');
  return lines.join('\n') + '\n';
}

function buildLlmsFiles(data) {
  return [
    { relPath: 'llms.txt', content: renderLlmsTxt(data) },
    { relPath: 'llms-full.txt', content: renderLlmsFullTxt(data) }
  ];
}

module.exports = {
  PAGES,
  renderLlmsTxt,
  renderLlmsFullTxt,
  buildLlmsFiles
};
