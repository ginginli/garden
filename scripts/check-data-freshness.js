'use strict';

const { loadData, formatDate } = require('./lib/data');
const { latestDataUpdate } = require('./lib/api');

const DEFAULT_MAX_AGE_DAYS = 30;

function parseMaxAge(argv) {
  const index = argv.indexOf('--max-age-days');
  if (index === -1) return DEFAULT_MAX_AGE_DAYS;
  const value = Number(argv[index + 1]);
  if (!Number.isFinite(value) || value <= 0) {
    console.error('ERROR: --max-age-days must be a positive number');
    process.exit(1);
  }
  return value;
}

function daysBetween(fromIso, toIso) {
  const from = new Date(fromIso + 'T00:00:00Z');
  const to = new Date(toIso + 'T00:00:00Z');
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

function main() {
  const data = loadData();
  const maxAgeDays = parseMaxAge(process.argv.slice(2));
  const today = new Date().toISOString().slice(0, 10);
  const lastUpdate = latestDataUpdate(data);
  const ageDays = daysBetween(lastUpdate, today);
  const pending = data.verificationRecords.filter((record) => record.result === 'pending');
  const failed = data.verificationRecords.filter((record) => record.result === 'failed');
  const versions = data.gameVersions.versions || [];
  const latestVersion = versions[versions.length - 1] || null;
  const warnings = [];

  if (!data.meta.game_version) {
    warnings.push('Game version is not recorded. Run node scripts/verify-data.js record-version --version <observed version> after checking a real game update.');
  }
  if (!data.meta.last_verification) {
    warnings.push('No in-game verification date is recorded. All game values remain Community Reported.');
  }
  if (!latestVersion || !latestVersion.announcement_url) {
    warnings.push('No game update announcement URL is recorded in data/game-versions.json.');
  }
  if (ageDays > maxAgeDays) {
    warnings.push(`Data version ${lastUpdate} is ${ageDays} days old (threshold ${maxAgeDays} days). Audit changed values before citing it as current.`);
  }
  if (failed.length > 0) {
    warnings.push(`${failed.length} failed verification record(s) need a data correction: ${failed.map((r) => r.record_id).join(', ')}.`);
  }

  console.log('Garden Horizons Data Audit');
  console.log('---------------------------');
  console.log(`Game Data Version: ${data.meta.game_version || 'Not recorded'}`);
  console.log(`Data Version: ${data.meta.data_version}`);
  console.log(`Last Data Update: ${lastUpdate} (${ageDays} days ago)`);
  console.log(`Last Verified: ${formatDate(data.meta.last_verification)}`);
  console.log(`Data Status: ${data.meta.data_status}`);
  console.log(`Update Announcement: ${latestVersion && latestVersion.announcement_url ? latestVersion.announcement_url : 'Not recorded'}`);
  console.log(`Verification Queue: ${pending.length} pending, ${failed.length} failed`);
  console.log(`Important Data Update Dates: ${data.dataChangeLog.map((entry) => entry.date).sort().slice(-3).join(', ') || 'None recorded'}`);
  if (pending.length > 0) {
    console.log(`Pending Test IDs: ${pending.map((record) => record.record_id).join(', ')}`);
  }
  if (warnings.length > 0) {
    console.log('\nWarnings:');
    for (const warning of warnings) console.log('  - ' + warning);
  } else {
    console.log('\nNo freshness warnings.');
  }
}

main();
