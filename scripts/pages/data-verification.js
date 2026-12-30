'use strict';

const { renderDocument, webPageJsonLd } = require('../lib/html');
const { escapeHtml } = require('../lib/html');
const {
  statusBadge,
  section,
  directAnswerHtml,
  keyFactsTable,
  dataTable,
  faqSection,
  faqSchema,
  sourcesVerification,
  relatedPages,
  dataChangelogSection,
  answerPage
} = require('../lib/components');
const { sourceTypeLabel, formatDate, dataCoverage } = require('../lib/data');

const ROUTE = '/data/verification/';
const TITLE = 'Garden Horizons Data Verification Status – Verified vs Community Reported';
const META_DESCRIPTION = 'Read-only verification status for every Garden Horizons data entry: verified counts, community-reported counts, pending in-game tests, and the four verification status definitions.';

const STATUS_DEFINITIONS = [
  ['Verified', 'verified', 'Clear in-game test evidence or a reliable official source is on record.'],
  ['Community Reported', 'community_reported', 'Reported by a community source and not yet independently verified.'],
  ['Unverified', 'unverified', 'No reliable confirmation is on record yet.'],
  ['Conflicting', 'conflicting', 'Multiple sources disagree or no consistent rule has been confirmed.']
];

function statusCountRow(label, group) {
  return [
    label,
    String(group.verified),
    String(group.communityReported),
    String(group.unverified),
    String(group.total)
  ];
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const records = data.verificationRecords;

  const directAnswer = directAnswerHtml([
    'GardenHorizons.org assigns a verification status to every game data entry: Verified, Community Reported, Unverified, or Conflicting. No entry is marked Verified without recorded test evidence or a reliable official source.',
    `${coverage.plants.verified} of ${coverage.plants.total} plant entries and ${coverage.mutations.verified} of ${coverage.mutations.total} mutation entries are currently Verified; all documented values are Community Reported and ${records.filter((r) => r.result === 'pending').length} in-game tests are pending.`
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Data status', statusBadge('community_reported')],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification', escapeHtml(formatDate(data.meta.last_verification))],
      ['Pending in-game tests', String(records.filter((r) => r.result === 'pending').length)],
      ['Completed tests', String(records.filter((r) => r.result !== 'pending').length)],
      ['Data schema version', escapeHtml(data.meta.data_schema_version)]
    ])
  );

  const overview = section(
    'overview',
    'Data Status Overview',
    dataTable({
      caption: 'Verification status counts by dataset',
      columns: ['Dataset', 'Verified', 'Community Reported', 'Unverified', 'Total'],
      rows: [
        statusCountRow('Plants', coverage.plants),
        statusCountRow('Mutations', coverage.mutations),
        ['Mutation Combinations', '0', String(coverage.combinations.total), '0', String(coverage.combinations.total)]
      ]
    }) + `<p class="coverage-note">Counts show how many entries exist in each status. Coverage is not a measure of accuracy: Community Reported entries have not been independently verified in-game.</p>`
  );

  const definitions = section(
    'definitions',
    'Verification Status Definitions',
    dataTable({
      columns: ['Status', 'Meaning'],
      rows: STATUS_DEFINITIONS.map(([label, status, meaning]) => [statusBadge(status), meaning])
    })
  );

  const recordRows = records.map((record) => {
    const plant = data.plants.find((p) => p.id === record.plant_id);
    return [
      record.record_id,
      record.test_type,
      plant ? plant.name : (record.plant_id || '—'),
      record.game_version || 'Not recorded',
      record.tested_at ? formatDate(record.tested_at) : 'Not recorded',
      record.expected_value == null ? '—' : String(record.expected_value),
      record.observed_value == null ? '—' : String(record.observed_value),
      record.result,
      record.evidence_url ? { html: `<a href="${escapeHtml(record.evidence_url)}" target="_blank" rel="noopener">Evidence</a>` } : '—',
      record.tester || '—',
      record.notes || ''
    ];
  });

  const recordsHtml = section(
    'records',
    'Verification Records',
    dataTable({
      caption: 'All verification records in data/verification-records.json',
      columns: ['Record', 'Test Type', 'Plant', 'Game Version', 'Tested At', 'Expected', 'Observed', 'Result', 'Evidence', 'Tester', 'Notes'],
      rows: recordRows
    }) + `<p class="coverage-note">Pending records describe planned tests only. They contain no observed values and must not be cited as results.</p>`
  );

  const sourcesRows = data.sources.map((source) => [
    source.id,
    source.name,
    sourceTypeLabel(source.type),
    source.url ? { html: `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.url)}</a>` } : '—',
    source.notes || ''
  ]);

  const sourcesHtml = section(
    'sources',
    'Source Types',
    dataTable({
      caption: 'Sources registered in data/sources.json',
      columns: ['ID', 'Source', 'Type', 'URL', 'Notes'],
      rows: sourcesRows
    }) + `<p class="coverage-note">Sources are labelled by type. A community wiki is never labelled Official, and an Official Game Source is not used to fill numeric balance values without test evidence.</p>`
  );

  const workflow = section(
    'workflow',
    'How Verification Status Is Maintained',
    `<ol class="answer-steps">
                <li>All game data lives in <code>data/*.json</code>; each entry carries a <code>verification_status</code>, <code>last_verified</code>, <code>game_version</code>, and <code>source_ids</code>.</li>
                <li>Planned tests are stored as <code>pending</code> records in <code>data/verification-records.json</code> with no observed values.</li>
                <li>When a test is performed, its result, observed value, evidence URL, tester, game version, and date are written with <code>node scripts/verify-data.js</code>.</li>
                <li>Any data change made through the review script is appended to <code>data/data-change-log.json</code> so the public <a href="/data/changelog/">Data Changelog</a> stays traceable.</li>
                <li>This page is regenerated by <code>node scripts/build.js</code> from those files; it is a read-only view and exposes no admin or private data.</li>
            </ol>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki', 'in-game-test'],
    testMethod: 'Verification records track in-game tests; no test has been completed yet.',
    evidence: `${records.length} records exist, ${records.filter((r) => r.result === 'pending').length} pending.`,
    knownExceptions: 'None documented yet.'
  });

  const faqItems = [
    {
      q: 'What does Verified mean on GardenHorizons.org?',
      a: '<p>Verified means clear in-game test evidence or a reliable official source is on record for that data entry, including the test date, game version, and evidence. A number copied from another wiki is not Verified.</p>'
    },
    {
      q: 'Why are all current plant and mutation values Community Reported?',
      a: '<p>Every numeric value was migrated from the legacy calculator data whose only source is the Fandom Wiki. No in-game test evidence has been recorded yet, so the entries remain Community Reported.</p>'
    },
    {
      q: 'What is a Conflicting status?',
      a: '<p>Conflicting means sources disagree or no consistent rule has been confirmed. The mutation stacking rule is currently Conflicting because community sources describe both additive and multiplicative stacking, and the calculator labels multi-mutation results as an unverified additive estimate.</p>'
    },
    {
      q: 'Are pending verification records test results?',
      a: '<p>No. Pending records are a published test queue: they have no observed value, no evidence URL, and no tester. They are listed so players can see which mechanisms still need in-game testing.</p>'
    },
    {
      q: 'How do I report a data error?',
      a: '<p>Use the <a href="/feedback/">Feedback page</a> and include the plant or mutation, the value you observed, the game version, and a screenshot or recording. Reported corrections enter the verification queue rather than being marked Verified automatically.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Data Verification Status',
    heroBadge: 'Read-Only Data Panel',
    heroIntro: 'What is Verified, what is Community Reported, and which formulas still need in-game testing.',
    directAnswer,
    keyFacts,
    howItWorks: overview + definitions + recordsHtml + sourcesHtml,
    methodology: workflow,
    verification,
    faq: faqSection(faqItems, 'Data Verification FAQ'),
    related: relatedPages(ctx, [
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Every recorded change to the game data.' },
      { href: '/data/', title: 'Game Data Dataset', description: 'Download the public data and verification records.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'See which inputs are used in the value formula.' },
      { href: '/data/testing/', title: 'Testing Evidence', description: 'In-game test scenarios and recorded results.' }
    ]),
    changelog: dataChangelogSection(ctx)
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
  output: 'data/verification/index.html',
  group: 'data',
  render
};
