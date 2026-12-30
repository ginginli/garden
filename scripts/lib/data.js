'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT, 'data');

const DATA_FILES = {
  meta: 'meta.json',
  sources: 'sources.json',
  plants: 'plants.json',
  mutations: 'mutations.json',
  mutationCombinations: 'mutation-combinations.json',
  weather: 'weather.json',
  growthStages: 'growth-stages.json',
  colorVariants: 'color-variants.json',
  gameVersions: 'game-versions.json',
  stackingRules: 'stacking-rules.json',
  verificationRecords: 'verification-records.json',
  dataChangeLog: 'data-change-log.json',
  codes: 'codes.json'
};

const STATUS_LABELS = {
  verified: 'Verified',
  community_reported: 'Community Reported',
  unverified: 'Unverified',
  conflicting: 'Conflicting'
};

const SOURCE_TYPE_LABELS = {
  official_game_source: 'Official Game Source',
  in_game_test: 'In-Game Test',
  developer_announcement: 'Developer Announcement',
  community_report: 'Community Report',
  independent_cross_check: 'Independent Cross-Check'
};

function loadData() {
  const data = {};
  for (const [key, file] of Object.entries(DATA_FILES)) {
    const fullPath = path.join(DATA_DIR, file);
    data[key] = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  }
  return data;
}

function statusLabel(status) {
  return STATUS_LABELS[status] || status || 'Unverified';
}

function sourceTypeLabel(type) {
  return SOURCE_TYPE_LABELS[type] || type;
}

function sourceMap(data) {
  const map = {};
  for (const source of data.sources) map[source.id] = source;
  return map;
}

function formatDate(isoDate) {
  if (!isoDate) return 'Not recorded';
  const date = new Date(isoDate + 'T00:00:00Z');
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  });
}

function countByStatus(items, status) {
  return items.filter((item) => item.verification_status === status).length;
}

function sortChangelog(entries) {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.index - a.index)
    .map(({ entry }) => entry);
}

function dataCoverage(data) {
  const combinations = data.mutationCombinations;
  return {
    plants: {
      verified: countByStatus(data.plants, 'verified'),
      communityReported: countByStatus(data.plants, 'community_reported'),
      unverified: countByStatus(data.plants, 'unverified'),
      total: data.plants.length
    },
    mutations: {
      verified: countByStatus(data.mutations, 'verified'),
      communityReported: countByStatus(data.mutations, 'community_reported'),
      unverified: countByStatus(data.mutations, 'unverified'),
      total: data.mutations.length
    },
    combinations: {
      tested: combinations.filter((c) => c.tested).length,
      total: combinations.length
    },
    gameVersion: data.meta.game_version,
    lastVerification: data.meta.last_verification,
    dataStatus: data.meta.data_status
  };
}

module.exports = {
  ROOT,
  DATA_DIR,
  DATA_FILES,
  STATUS_LABELS,
  SOURCE_TYPE_LABELS,
  loadData,
  statusLabel,
  sourceTypeLabel,
  sourceMap,
  formatDate,
  dataCoverage,
  sortChangelog
};
