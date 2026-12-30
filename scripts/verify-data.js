'use strict';

const fs = require('fs');
const path = require('path');

const { DATA_DIR, DATA_FILES, STATUS_LABELS, loadData, statusLabel } = require('./lib/data');

const DATASETS = {
  plants: { file: DATA_FILES.plants, key: 'id', label: 'plant' },
  mutations: { file: DATA_FILES.mutations, key: 'id', label: 'mutation' },
  growth_stages: { file: DATA_FILES.growthStages, key: 'id', label: 'growth stage' },
  color_variants: { file: DATA_FILES.colorVariants, key: 'id', label: 'color variant' },
  stacking_rules: { file: DATA_FILES.stackingRules, key: 'id', label: 'stacking rule' }
};

const RESULTS = ['pending', 'passed', 'failed'];
const VALID_STATUSES = Object.keys(STATUS_LABELS);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
}

function writeJson(file, value) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(value, null, 2) + '\n');
}

function die(message) {
  console.error('ERROR: ' + message);
  process.exit(1);
}

function parseArgs(argv) {
  const positional = [];
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        options[key] = true;
      } else {
        options[key] = next;
        i += 1;
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, options };
}

function requireOption(options, name) {
  const value = options[name];
  if (value === undefined || value === true || String(value).trim() === '') {
    die(`missing required option --${name}`);
  }
  return String(value).trim();
}

function parseNumberOption(options, name) {
  const raw = requireOption(options, name);
  const value = Number(raw);
  if (!Number.isFinite(value)) die(`--${name} must be a finite number, got: ${raw}`);
  return value;
}

function parseDateOption(options) {
  const raw = options.date ? String(options.date).trim() : today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) die(`--date must be YYYY-MM-DD, got: ${raw}`);
  return raw;
}

function loadRecords() {
  return readJson(DATA_FILES.verificationRecords);
}

function saveRecords(records) {
  writeJson(DATA_FILES.verificationRecords, records);
}

function findRecord(records, id) {
  const record = records.find((r) => r.record_id === id);
  if (!record) die(`verification record not found: ${id}`);
  return record;
}

function formatValue(value) {
  return value == null ? '—' : String(value);
}

function cmdList(options) {
  const records = loadRecords();
  const filter = options.status ? String(options.status) : null;
  if (filter && !RESULTS.includes(filter)) die(`--status must be one of: ${RESULTS.join(', ')}`);
  const rows = records.filter((record) => !filter || record.result === filter);
  if (rows.length === 0) {
    console.log('No verification records match.');
    return;
  }
  for (const record of rows) {
    console.log([
      record.record_id.padEnd(9),
      record.result.padEnd(8),
      record.test_type.padEnd(26),
      `plant=${record.plant_id || '—'}`,
      `tested=${record.tested_at || '—'}`,
      record.observed_value == null ? '' : `observed=${record.observed_value}`,
      record.game_version ? `version=${record.game_version}` : ''
    ].join('  ').trimEnd());
  }
  console.log(`\n${rows.length} record(s).`);
}

function cmdShow(positional) {
  const id = positional[0] || die('usage: node scripts/verify-data.js show <record-id>');
  console.log(JSON.stringify(findRecord(loadRecords(), id), null, 2));
}

function cmdCheck() {
  const records = loadRecords();
  const errors = [];
  const ids = new Set();
  for (const record of records) {
    const where = record.record_id || '(missing record_id)';
    if (!record.record_id) errors.push('record without record_id');
    else if (ids.has(record.record_id)) errors.push(`duplicate record_id: ${record.record_id}`);
    ids.add(record.record_id);
    if (!RESULTS.includes(record.result)) {
      errors.push(`${where}: invalid result ${record.result}`);
      continue;
    }
    if (record.result === 'pending') {
      if (record.observed_value != null) errors.push(`${where}: pending record must not have observed_value`);
      if (record.evidence_url) errors.push(`${where}: pending record must not have evidence_url`);
      if (record.tested_at) errors.push(`${where}: pending record must not have tested_at`);
      if (record.tester) errors.push(`${where}: pending record must not have tester`);
    } else {
      if (record.observed_value == null) errors.push(`${where}: ${record.result} record needs observed_value`);
      if (record.expected_value == null) errors.push(`${where}: ${record.result} record needs expected_value`);
      if (!record.game_version) errors.push(`${where}: ${record.result} record needs game_version`);
      if (!record.tested_at) errors.push(`${where}: ${record.result} record needs tested_at`);
      if (!record.evidence_url) errors.push(`${where}: ${record.result} record needs evidence_url`);
      if (!record.tester) errors.push(`${where}: ${record.result} record needs tester`);
    }
  }
  const pending = records.filter((r) => r.result === 'pending').length;
  if (errors.length > 0) {
    console.error('Verification record check failed:');
    for (const error of errors) console.error('  - ' + error);
    process.exit(1);
  }
  console.log(`Verification records OK: ${records.length} total, ${pending} pending, ${records.length - pending} completed.`);
}

function cmdAdd(options) {
  const records = loadRecords();
  const testType = requireOption(options, 'test-type');
  const plantId = options.plant ? String(options.plant).trim() : null;
  const data = loadData();
  if (plantId && !data.plants.some((p) => p.id === plantId)) die(`unknown plant: ${plantId}`);
  const maxId = records.reduce((max, r) => {
    const match = /^test-(\d+)$/.exec(r.record_id || '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const record = {
    record_id: `test-${String(maxId + 1).padStart(3, '0')}`,
    game_version: null,
    tested_at: null,
    plant_id: plantId,
    test_type: testType,
    input: {},
    expected_value: null,
    observed_value: null,
    result: 'pending',
    evidence_url: null,
    tester: null,
    notes: options.notes ? String(options.notes) : null
  };
  records.push(record);
  saveRecords(records);
  console.log(`Added ${record.record_id} (${testType}).`);
}

function parseTargets(raw) {
  return String(raw)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const [dataset, ...rest] = item.split(':');
      const id = rest.join(':');
      if (!DATASETS[dataset]) die(`unknown dataset in --verify-target: ${dataset}`);
      if (!id) die(`missing id in --verify-target item: ${item}`);
      return { dataset, id };
    });
}

function promoteTargets(targets, { version, date, record, crossCheckSourceId }) {
  const changes = [];
  for (const target of targets) {
    const definition = DATASETS[target.dataset];
    const items = readJson(definition.file);
    const item = items.find((entry) => entry[definition.key] === target.id);
    if (!item) die(`unknown ${definition.label}: ${target.id}`);
    const previousStatus = item.verification_status;
    const sourceIds = new Set(item.source_ids || []);
    sourceIds.add('in-game-test');
    if (crossCheckSourceId) sourceIds.add(crossCheckSourceId);
    item.source_ids = [...sourceIds];
    item.verification_status = 'verified';
    item.game_version = version;
    item.last_verified = date;
    writeJson(definition.file, items);
    changes.push({
      item: `${definition.label} ${target.id} verification status`,
      previous: previousStatus,
      current: 'verified',
      source_ids: [record.record_id, ...(crossCheckSourceId ? [crossCheckSourceId] : [])],
      verification: `In-game test ${record.record_id} passed on ${date} (game ${version}); observed ${record.observed_value}, expected ${record.expected_value}.`
    });
  }
  return changes;
}

function appendChangelog({ record, version, date, changes, sourceIds, title, summary }) {
  const entries = readJson(DATA_FILES.dataChangeLog);
  const entry = {
    id: `${date}-${record.record_id}-${record.test_type}`,
    date,
    game_version: version,
    verification_date: date,
    title: title || `Verification ${record.record_id}: ${record.test_type} passed`,
    summary: summary || `In-game test ${record.record_id} passed on game version ${version}. Observed ${record.observed_value}, expected ${record.expected_value}. Evidence: ${record.evidence_url}`,
    added_plants: [],
    removed_plants: [],
    updated_base_values: [],
    updated_mutation_multipliers: [],
    updated_weather_rules: [],
    updated_stacking_rules: [],
    updated_seed_costs: [],
    changes,
    source_ids: [...new Set(['in-game-test', ...sourceIds])],
    links: ['/data/verification/', '/data/changelog/']
  };
  const existingIndex = entries.findIndex((e) => e.id === entry.id);
  if (existingIndex >= 0) entries[existingIndex] = entry;
  else entries.push(entry);
  writeJson(DATA_FILES.dataChangeLog, entries);
}

function cmdComplete(positional, options) {
  const id = positional[0] || die('usage: node scripts/verify-data.js complete <record-id> --result passed|failed --game-version <v> --expected <n> --observed <n> --evidence <url> --tester <name>');
  const records = loadRecords();
  const record = findRecord(records, id);
  const result = requireOption(options, 'result');
  if (!['passed', 'failed'].includes(result)) die('--result must be passed or failed');
  const version = requireOption(options, 'game-version');
  const expected = parseNumberOption(options, 'expected');
  const observed = parseNumberOption(options, 'observed');
  const evidence = requireOption(options, 'evidence');
  if (!/^https?:\/\//i.test(evidence)) die('--evidence must be an http(s) URL');
  const tester = requireOption(options, 'tester');
  const date = parseDateOption(options);
  const crossCheckSourceId = options['cross-check-source'] ? String(options['cross-check-source']).trim() : null;
  const data = loadData();
  if (crossCheckSourceId && !data.sources.some((s) => s.id === crossCheckSourceId)) {
    die(`unknown cross-check source: ${crossCheckSourceId}`);
  }
  const targets = options['verify-target'] ? parseTargets(options['verify-target']) : [];

  record.result = result;
  record.game_version = version;
  record.tested_at = date;
  record.expected_value = expected;
  record.observed_value = observed;
  record.evidence_url = evidence;
  record.tester = tester;
  if (options.notes !== undefined) record.notes = String(options.notes);
  if (record.input !== undefined && typeof record.input !== 'object') record.input = {};
  saveRecords(records);

  let changes = [];
  if (result === 'passed' && targets.length > 0) {
    changes = promoteTargets(targets, { version, date, record, crossCheckSourceId });
    if (options['no-changelog'] !== true) {
      appendChangelog({
        record,
        version,
        date,
        changes,
        sourceIds: crossCheckSourceId ? [crossCheckSourceId] : []
      });
    }
  }
  console.log(`Completed ${record.record_id} as ${result}.`);
  if (result === 'passed' && targets.length > 0) {
    console.log(`Promoted ${targets.map((t) => `${t.dataset}:${t.id}`).join(', ')} to Verified` + (options['no-changelog'] === true ? '.' : ' and appended a data changelog entry.'));
  } else if (result === 'passed') {
    console.log('No --verify-target supplied, so no data entry was promoted to Verified. Run node scripts/build.js to publish.');
  } else {
    console.log('Failed test recorded; no data entry was promoted. Run node scripts/build.js to publish.');
  }
  console.log('Run: node scripts/build.js && npm test');
}

function cmdSetStatus(positional, options) {
  const target = positional[0] || die('usage: node scripts/verify-data.js set-status <dataset>:<id> --status verified|community_reported|unverified|conflicting --source <source-id> [--game-version <v>] [--date YYYY-MM-DD] [--reason <text>]');
  const targets = parseTargets(target);
  const status = requireOption(options, 'status');
  if (!VALID_STATUSES.includes(status)) die(`--status must be one of: ${VALID_STATUSES.join(', ')}`);
  const sourceIds = options.source ? String(options.source).split(',').map((s) => s.trim()).filter(Boolean) : [];
  const data = loadData();
  for (const sourceId of sourceIds) {
    if (!data.sources.some((s) => s.id === sourceId)) die(`unknown source: ${sourceId}`);
  }
  if (status === 'verified') {
    if (sourceIds.length === 0) die('verified requires at least one --source');
    if (!options.date) die('verified requires --date (real verification date)');
  }
  const version = options['game-version'] ? String(options['game-version']).trim() : null;
  const date = parseDateOption(options);
  const changes = [];
  for (const t of targets) {
    const definition = DATASETS[t.dataset];
    const items = readJson(definition.file);
    const item = items.find((entry) => entry[definition.key] === t.id);
    if (!item) die(`unknown ${definition.label}: ${t.id}`);
    const previous = item.verification_status;
    item.verification_status = status;
    if (sourceIds.length > 0) item.source_ids = sourceIds;
    if (version) item.game_version = version;
    item.last_verified = status === 'verified' ? date : null;
    writeJson(definition.file, items);
    changes.push({
      item: `${definition.label} ${t.id} verification status`,
      previous,
      current: status,
      source_ids: sourceIds,
      verification: options.reason ? String(options.reason) : `Status set manually via scripts/verify-data.js (${statusLabel(status)}).`
    });
  }
  if (options['no-changelog'] !== true) {
    const reason = options.reason ? String(options.reason) : `Status set via scripts/verify-data.js (${statusLabel(status)}).`;
    appendChangelog({
      record: { record_id: 'manual', test_type: 'status-change' },
      version: version || 'not recorded',
      date,
      changes,
      sourceIds,
      title: `Manual data status change to ${statusLabel(status)}`,
      summary: `Verification status changed to ${statusLabel(status)} for ${targets.map((t) => `${t.dataset}:${t.id}`).join(', ')}. ${reason}`
    });
  }
  console.log(`Updated ${targets.map((t) => `${t.dataset}:${t.id}`).join(', ')} to ${statusLabel(status)}. Run: node scripts/build.js`);
}


function cmdRecordVersion(options) {
  const version = requireOption(options, 'version');
  const date = parseDateOption(options);
  const announcementUrl = options['announcement-url'] ? String(options['announcement-url']).trim() : null;
  if (announcementUrl && !/^https?:\/\//i.test(announcementUrl)) die('--announcement-url must be an http(s) URL');
  const notes = options.notes ? String(options.notes) : '';
  const meta = readJson(DATA_FILES.meta);
  const previousVersion = meta.game_version;
  meta.game_version = version;
  writeJson(DATA_FILES.meta, meta);

  const versionsFile = readJson(DATA_FILES.gameVersions);
  const versions = Array.isArray(versionsFile.versions) ? versionsFile.versions : [];
  const entry = {
    version,
    recorded_at: date,
    announcement_url: announcementUrl,
    notes
  };
  const existingIndex = versions.findIndex((item) => item.version === version);
  if (existingIndex >= 0) versions[existingIndex] = entry;
  else versions.push(entry);
  writeJson(DATA_FILES.gameVersions, {
    current_version: version,
    versions,
    notes: `Current game version recorded via scripts/verify-data.js on ${date}.`
  });

  const slug = version.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'version';
  appendChangelog({
    record: { record_id: 'game-version', test_type: slug },
    version,
    date,
    changes: [{
      item: 'Game version',
      previous: previousVersion || 'Not recorded',
      current: version,
      source_ids: announcementUrl ? ['developer-announcement'] : [],
      verification: `Game version observed on ${date}. Data values were not re-verified by this command.`
    }],
    sourceIds: [],
    title: `Game version recorded: ${version}`,
    summary: `Game version ${version} was recorded on ${date}.${notes ? ` ${notes}` : ''}${announcementUrl ? ` Update announcement: ${announcementUrl}` : ' No announcement URL was recorded.'} Existing data values keep their prior verification status until tested.`
  });
  const entries = readJson(DATA_FILES.dataChangeLog);
  const latest = entries[entries.length - 1];
  latest.announcement_url = announcementUrl;
  latest.links = ['/data/', '/data/changelog/'];
  writeJson(DATA_FILES.dataChangeLog, entries);
  console.log(`Recorded game version ${version}. Run: node scripts/build.js && npm test`);
}

function printHelp() {
  console.log(`Garden Horizons data verification CLI (TASK-006)

Usage:
  node scripts/verify-data.js list [--status pending|passed|failed]
  node scripts/verify-data.js show <record-id>
  node scripts/verify-data.js check
  node scripts/verify-data.js add --test-type <type> [--plant <plant-id>] [--notes <text>]
  node scripts/verify-data.js complete <record-id> --result passed|failed --game-version <v>
      --expected <number> --observed <number> --evidence <url> --tester <name>
      [--date YYYY-MM-DD] [--notes <text>] [--verify-target <dataset>:<id>[,<id>]]
      [--cross-check-source <source-id>] [--no-changelog]
  node scripts/verify-data.js set-status <dataset>:<id> --status <status>
      --source <source-id> [--game-version <v>] [--date YYYY-MM-DD] [--reason <text>]
  node scripts/verify-data.js record-version --version <v> [--date YYYY-MM-DD]
      [--announcement-url <url>] [--notes <text>]

Datasets: ${Object.keys(DATASETS).join(', ')}
Statuses: ${VALID_STATUSES.join(', ')}

Rules enforced:
  - Pending records cannot carry observed values, evidence, tester, or test dates.
  - A passed test is required before --verify-target can promote an entry to Verified.
  - Promoting or changing a status appends a public entry to data/data-change-log.json.
  - Never mark an entry Verified without real in-game evidence.
`);
}

function main() {
  const { positional, options } = parseArgs(process.argv.slice(2));
  const command = positional[0];
  if (!command || command === 'help' || options.help) {
    printHelp();
    return;
  }
  const args = positional.slice(1);
  switch (command) {
    case 'list': cmdList(options); break;
    case 'show': cmdShow(args); break;
    case 'check': cmdCheck(); break;
    case 'add': cmdAdd(options); break;
    case 'complete': cmdComplete(args, options); break;
    case 'set-status': cmdSetStatus(args, options); break;
    case 'record-version': cmdRecordVersion(options); break;
    default: die(`unknown command: ${command}\nRun: node scripts/verify-data.js help`);
  }
}

main();
