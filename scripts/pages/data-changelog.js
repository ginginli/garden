'use strict';

const { renderDocument, webPageJsonLd } = require('../lib/html');
const { escapeHtml } = require('../lib/html');
const {
  statusBadge,
  section,
  directAnswerHtml,
  keyFactsTable,
  faqSection,
  faqSchema,
  sourcesVerification,
  relatedPages,
  answerPage
} = require('../lib/components');
const { sourceMap, formatDate } = require('../lib/data');

const ROUTE = '/data/changelog/';
const TITLE = 'Garden Horizons Data Changelog – Game Data Changes & Verification';
const META_DESCRIPTION = 'Public changelog of every Garden Horizons data update on GardenHorizons.org, including game version, verification date, and changed plants, mutations, weather rules, and stacking rules.';

function listOrNone(items, formatter) {
  if (!items || items.length === 0) return 'None';
  return items.map(formatter).join(', ');
}

function renderEntry(entry, sources) {
  const sourceNames = (entry.source_ids || [])
    .map((id) => (sources[id] ? sources[id].name : id))
    .join(', ') || 'Not recorded';
  const links = (entry.links || [])
    .map((href) => `<a href="${escapeHtml(href)}">${escapeHtml(href)}</a>`)
    .join(', ');

  const rows = [
    ['Game Version', escapeHtml(entry.game_version || 'Not recorded')],
    ['Verification Date', escapeHtml(formatDate(entry.verification_date))],
    ['Changelog Date', escapeHtml(formatDate(entry.date))],
    ['Added Plants', escapeHtml(listOrNone(entry.added_plants, (id) => id))],
    ['Removed Plants', escapeHtml(listOrNone(entry.removed_plants, (id) => id))],
    ['Updated Base Values', escapeHtml(listOrNone(entry.updated_base_values, (v) => JSON.stringify(v)))],
    ['Updated Mutation Multipliers', escapeHtml(listOrNone(entry.updated_mutation_multipliers, (v) => JSON.stringify(v)))],
    ['Updated Weather Rules', escapeHtml(listOrNone(entry.updated_weather_rules, (v) => JSON.stringify(v)))],
    ['Updated Stacking Rules', escapeHtml(listOrNone(entry.updated_stacking_rules, (v) => JSON.stringify(v)))],
    ['Updated Seed Costs', escapeHtml(listOrNone(entry.updated_seed_costs, (v) => JSON.stringify(v)))],
    ['Source', escapeHtml(sourceNames)],
    ['Related Pages', links || 'None']
  ];

  const changes = (entry.changes || [])
    .map((change) => `<li><strong>${escapeHtml(change.item)}:</strong> ${escapeHtml(change.previous)} → ${escapeHtml(change.current)}. Source: ${escapeHtml((change.source_ids || []).join(', ') || 'none')}. Verification: ${escapeHtml(change.verification || 'Not recorded')}.</li>`)
    .join('\n                ');

  return `<article class="changelog-entry" id="${escapeHtml(entry.id)}">
            <h3>${escapeHtml(entry.date)} — ${escapeHtml(entry.title)}</h3>
            <p>${escapeHtml(entry.summary)}</p>
            ${keyFactsTable(rows)}
            <h4>Changes</h4>
            <ul class="answer-list">
                ${changes || '<li>No individual field changes recorded.</li>'}
            </ul>
        </article>`;
}

function render(ctx) {
  const data = ctx.data;
  const entries = [...data.dataChangeLog].sort((a, b) => b.date.localeCompare(a.date));
  const sources = sourceMap(data);
  const latest = entries[0];

  const directAnswer = directAnswerHtml([
    'The Garden Horizons Data Changelog records every change to the game data published on GardenHorizons.org, including the game version, verification date, added or removed plants, and updated base values, mutation multipliers, weather rules, stacking rules, and seed costs.',
    latest
      ? `The latest entry (${latest.date}) created the unified data source from legacy calculator data: 26 plants and 17 mutations were migrated unchanged and labelled Community Reported because their only source is the Fandom Wiki.`
      : 'No data changes have been recorded yet.'
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Latest data version', escapeHtml(data.meta.data_version)],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')],
      ['Changelog entries', String(entries.length)],
      ['Data-change tracking', 'Every change is recorded in data/data-change-log.json and linked to the affected pages']
    ])
  );

  const entryHtml = `<div class="changelog-entries">
            ${entries.map((entry) => renderEntry(entry, sources)).join('\n            ')}
        </div>`;

  const historyNote = section(
    'history-policy',
    'Changelog Policy',
    `<ul class="answer-list">
                <li>Data changes are traceable: each entry links to the affected plant, mutation, or calculator pages and names its source and verification status.</li>
                <li>Old entries are kept in the history; data is never deleted without a recorded reason.</li>
                <li>Dates come from real data edits and verifications, not from deployment dates.</li>
                <li>Game version and verification date are shown as "Not recorded" until an actual version and in-game verification exist.</li>
            </ul>
            <p>Data files are public: see the <a href="/data/">Game Data Dataset</a> and <a href="/data/verification/">Verification Status</a> pages.</p>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'Changelog entries are generated from data/data-change-log.json. Data values are tracked to their source in data/sources.json.',
    evidence: 'See the Verification Status page for pending in-game tests.',
    knownExceptions: 'No game version or in-game verification date has been recorded yet.'
  });

  const faqItems = [
    {
      q: 'What changed in the latest Garden Horizons data update on this site?',
      a: '<p>The entry dated 2026-12-30 moved all 26 plants, 17 mutations, 3 growth stages, 3 color variants, and 7 weather entries into a single data source and labelled them Community Reported. No numeric value changed; the mutation stacking rule was flagged as conflicting.</p>'
    },
    {
      q: 'Does this changelog track Roblox patch notes?',
      a: '<p>No. It tracks changes to GardenHorizons.org game data. Roblox developer announcements are a separate source type listed in <a href="/data/verification/#sources">Sources &amp; Verification</a>; a game version appears here only after it has been recorded against the data.</p>'
    },
    {
      q: 'Why is the verification date "Not recorded"?',
      a: '<p>Because no in-game verification has been performed yet. The site does not use deployment dates or retrieval dates as a substitute for a real verification date.</p>'
    },
    {
      q: 'Can old data be removed from the changelog?',
      a: '<p>Old entries stay in the changelog history. When a value changes, the previous value is shown alongside the new value, its source, and its verification status.</p>'
    },
    {
      q: 'Where can I see the current verification status of each data point?',
      a: '<p>The <a href="/data/verification/">Verification Status page</a> lists every verification record (all currently pending) and the status counts for plants and mutations.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Data Changelog',
    heroBadge: 'Public Data Log',
    heroIntro: 'Every change to the game data behind the Garden Horizons calculator and databases, with dates, sources, and verification status.',
    directAnswer,
    keyFacts,
    howItWorks: section('entries', 'Changelog Entries', entryHtml),
    methodology: historyNote,
    verification,
    faq: faqSection(faqItems, 'Data Changelog FAQ'),
    related: relatedPages(ctx, [
      { href: '/data/', title: 'Game Data Dataset', description: 'Public JSON and CSV downloads with version and license details.' },
      { href: '/data/verification/', title: 'Verification Status', description: 'Pending tests and the status of every data entry.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'See how the data is used in the value formula.' },
      { href: '/mutations/', title: 'Mutation Database', description: 'Mutation multipliers and triggers from the same data source.' }
    ]),
    changelog: ''
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(ROUTE, TITLE, META_DESCRIPTION),
      faqSchema(faqItems)
    ]
  };

  return renderDocument(ctx, {
    route: ROUTE,
    title: TITLE,
    metaDescription: META_DESCRIPTION,
    jsonLd,
    mainHtml
  });
}

module.exports = {
  route: ROUTE,
  output: 'data/changelog/index.html',
  group: 'data',
  render
};
