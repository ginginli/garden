'use strict';

const fs = require('fs');
const path = require('path');
const { ROOT, STATUS_LABELS, SOURCE_TYPE_LABELS } = require('./data');
const { cropMetrics } = require('./rankings');

const API_ROUTE_PREFIX = '/api/data/';
const API_OUTPUT_DIR = 'data/api';

function plantRow(plant) {
  return {
    plant_id: plant.id,
    plant_name: plant.name,
    seed_cost: typeof plant.seed_cost === 'number' ? plant.seed_cost : null,
    acquisition: plant.acquisition,
    rarity: plant.rarity,
    verification_status: plant.verification_status,
    last_verified: plant.last_verified,
    game_version: plant.game_version,
    source_ids: plant.source_ids
  };
}

function cropValueRow(data, metric) {
  const plant = metric.plant;
  return {
    plant_id: plant.id,
    plant_name: plant.name,
    base_value: plant.base_value,
    base_weight: plant.base_weight,
    seed_cost: metric.seedCost,
    ripened_value: metric.ripenedValue,
    profit_per_harvest: metric.profitPerHarvest,
    payback_ratio: metric.paybackRatio == null ? null : Number(metric.paybackRatio.toFixed(4)),
    seed_payback_harvests: metric.seedPaybackHarvests,
    lush_gold_value: metric.lushGoldValue,
    best_weather_mutation: metric.bestMutationName,
    best_mutation_value: metric.bestMutationValue,
    harvest_type: plant.harvest_type,
    verification_status: plant.verification_status,
    last_verified: plant.last_verified,
    game_version: plant.game_version,
    source_ids: plant.source_ids
  };
}

function recordStatuses(records) {
  return records.map((record) => record.verification_status).filter(Boolean);
}

function deriveStatus(data, records) {
  const statuses = recordStatuses(records);
  if (statuses.length === 0) {
    return String(data.meta.data_status || 'unverified').toLowerCase().replace(/\s+/g, '_');
  }
  if (statuses.every((status) => status === 'verified')) return 'verified';
  if (statuses.includes('conflicting')) return 'conflicting';
  if (statuses.includes('community_reported')) return 'community_reported';
  return 'unverified';
}

const DATASETS = [
  {
    name: 'plants',
    title: 'Plants Dataset',
    description: 'All documented Garden Horizons plants with base value, base weight, seed cost, acquisition, rarity, growth stages, and verification fields.',
    htmlUrl: '/plants/',
    records: (data) => data.plants
  },
  {
    name: 'mutations',
    title: 'Mutations Dataset',
    description: 'All documented Garden Horizons mutations with multiplier, type, trigger, required inputs, incompatible mutations, and verification fields.',
    htmlUrl: '/mutations/',
    records: (data) => data.mutations
  },
  {
    name: 'weather',
    title: 'Weather Dataset',
    description: 'All documented Garden Horizons weather types and the mutations they trigger.',
    htmlUrl: '/weather/',
    records: (data) => data.weather
  },
  {
    name: 'seed-costs',
    title: 'Seed Cost Dataset',
    description: 'Seed cost and acquisition source for every plant that has a documented Seed Shop price. Pack, code, and event plants have seed_cost null.',
    htmlUrl: '/seeds/',
    records: (data) => data.plants.map(plantRow)
  },
  {
    name: 'crop-values',
    title: 'Crop Value Dataset',
    description: 'Derived crop values at Ripened (base weight, no variant, no mutation), profit per harvest, seed payback ratio, Lush + Gold value, and best single weather mutation value.',
    htmlUrl: '/best-crops-for-profit/',
    records: (data) => cropMetrics(data).map((metric) => cropValueRow(data, metric))
  },
  {
    name: 'mutation-compatibility',
    title: 'Mutation Compatibility Dataset',
    description: 'Documented combination and incompatible mutation rules with test status.',
    htmlUrl: '/guides/mutation-stacking/',
    records: (data) => data.mutationCombinations
  },
  {
    name: 'verification',
    title: 'Verification Dataset',
    description: 'Verification records for planned and completed in-game tests.',
    htmlUrl: '/data/verification/',
    status: (data, records) => {
      if (records.length > 0 && records.every((record) => record.result === 'passed')) return 'verified';
      return 'unverified';
    },
    records: (data) => data.verificationRecords
  },
  {
    name: 'changelog',
    title: 'Changelog Dataset',
    description: 'Public data change log for the GardenHorizons.org game dataset.',
    htmlUrl: '/data/changelog/',
    records: (data) => data.dataChangeLog
  }
];

function apiPaths(name) {
  return {
    json: `${API_ROUTE_PREFIX}${name}.json`,
    csv: `${API_ROUTE_PREFIX}${name}.csv`
  };
}

function sourceSummaries(data) {
  return data.sources.map((source) => ({
    id: source.id,
    name: source.name,
    type: source.type,
    type_label: SOURCE_TYPE_LABELS[source.type] || source.type,
    url: source.url || null
  }));
}

function latestDataUpdate(data) {
  const dates = (data.dataChangeLog || []).map((entry) => entry.date).filter(Boolean).sort();
  return dates.length ? dates[dates.length - 1] : data.meta.data_version;
}

function datasetEnvelope(data, dataset) {
  const records = dataset.records(data);
  const sourceIds = [...new Set(records.flatMap((record) => record.source_ids || []))];
  const status = dataset.status ? dataset.status(data, records) : deriveStatus(data, records);
  const paths = apiPaths(dataset.name);
  return {
    dataset: dataset.name,
    title: dataset.title,
    description: dataset.description,
    data_version: data.meta.data_version,
    schema_version: data.meta.data_schema_version,
    game_version: data.meta.game_version,
    last_verified: data.meta.last_verification,
    updated_at: latestDataUpdate(data),
    verification_status: status,
    verification_status_label: STATUS_LABELS[status] || status,
    source_ids: sourceIds,
    sources: sourceSummaries(data).filter((source) => sourceIds.includes(source.id)),
    citation_url: `https://gardenhorizons.org${paths.json}`,
    html_url: `https://gardenhorizons.org${dataset.htmlUrl}`,
    license_url: 'https://gardenhorizons.org/data/citation-policy/',
    record_count: records.length,
    records
  };
}

function csvEscape(value) {
  if (value == null) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function recordsToCsv(records) {
  if (!records.length) return '';
  const columns = [];
  const seen = new Set();
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!seen.has(key)) {
        seen.add(key);
        columns.push(key);
      }
    }
  }
  const lines = [columns.map(csvEscape).join(',')];
  for (const record of records) {
    lines.push(columns.map((column) => csvEscape(record[column])).join(','));
  }
  return lines.join('\n') + '\n';
}

function buildApiFiles(data) {
  const index = [];
  const files = [];
  for (const dataset of DATASETS) {
    const envelope = datasetEnvelope(data, dataset);
    const paths = apiPaths(dataset.name);
    index.push({
      dataset: dataset.name,
      title: dataset.title,
      description: dataset.description,
      record_count: envelope.record_count,
      verification_status: envelope.verification_status,
      data_version: envelope.data_version,
      json: paths.json,
      csv: paths.csv,
      html_url: dataset.htmlUrl
    });
    files.push({
      relPath: `${API_OUTPUT_DIR}/${dataset.name}.json`,
      content: JSON.stringify(envelope, null, 2) + '\n'
    });
    files.push({
      relPath: `${API_OUTPUT_DIR}/${dataset.name}.csv`,
      content: recordsToCsv(envelope.records)
    });
  }
  files.push({
    relPath: `${API_OUTPUT_DIR}/index.json`,
    content: JSON.stringify({
      name: 'GardenHorizons.org Data API',
      description: 'Static JSON and CSV exports of the GardenHorizons.org Garden Horizons game dataset. No authentication, no private data.',
      data_version: data.meta.data_version,
      schema_version: data.meta.data_schema_version,
      updated_at: latestDataUpdate(data),
      documentation_url: 'https://gardenhorizons.org/data/',
      citation_policy_url: 'https://gardenhorizons.org/data/citation-policy/',
      datasets: index
    }, null, 2) + '\n'
  });
  return files;
}

function writeApiFiles(data) {
  const files = buildApiFiles(data);
  for (const file of files) {
    const fullPath = path.join(ROOT, file.relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, file.content);
  }
  return files.length;
}

module.exports = {
  API_ROUTE_PREFIX,
  API_OUTPUT_DIR,
  DATASETS,
  apiPaths,
  latestDataUpdate,
  datasetEnvelope,
  recordsToCsv,
  buildApiFiles,
  writeApiFiles
};
