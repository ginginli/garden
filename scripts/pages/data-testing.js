'use strict';

const { renderDocument, webPageJsonLd, escapeHtml } = require('../lib/html');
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
const { formatDate } = require('../lib/data');

const ROUTE = '/data/testing/';
const TITLE = 'Garden Horizons Testing Evidence – In-Game Formula Tests & Results';
const META_DESCRIPTION = 'Garden Horizons in-game test evidence for the crop value formula: planned tests for weight, ripeness, color variants, mutations, seed cost, and harvest type, with the required evidence format and current results.';

const TEST_TITLES = {
  weight_formula: 'Crop Weight Formula Test',
  ripeness_multiplier: 'Ripeness Multiplier Test',
  color_variant_multiplier: 'Color Variant Multiplier Test',
  single_mutation: 'Single Mutation Multiplier Test',
  mutation_stacking: 'Mutation Stacking Test',
  combo_mutation: 'Combination Mutation Test',
  plant_base_value: 'Plant Base Value Test',
  plant_base_weight: 'Plant Base Weight Test',
  plant_seed_cost: 'Plant Seed Cost Test',
  plant_harvest_type: 'Plant Harvest Type Test'
};

function differenceText(record) {
  if (typeof record.observed_value === 'number' && typeof record.expected_value === 'number') {
    return String(record.observed_value - record.expected_value);
  }
  return 'Not recorded';
}

function renderTestCard(record, plant) {
  const title = TEST_TITLES[record.test_type] || record.test_type;
  const rows = [
    ['Test', `${record.record_id} — ${title}`],
    ['Game Version', escapeHtml(record.game_version || 'Not recorded')],
    ['Test Date', escapeHtml(record.tested_at ? formatDate(record.tested_at) : 'Not recorded')],
    ['Plant', plant ? escapeHtml(plant.name) : escapeHtml(record.plant_id || 'Not recorded')],
    ['Base Weight', plant ? String(plant.base_weight) : 'Not recorded'],
    ['Input Conditions', escapeHtml(Object.keys(record.input || {}).length ? JSON.stringify(record.input) : 'Not recorded')],
    ['Observed Weight', escapeHtml(record.input && record.input.weight != null ? record.input.weight : 'Not recorded')],
    ['Observed Sell Value', record.observed_value == null ? 'Not recorded' : fmtValue(record.observed_value)],
    ['Calculated Sell Value', record.expected_value == null ? 'Not recorded' : fmtValue(record.expected_value)],
    ['Difference', differenceText(record)],
    ['Test Evidence', record.evidence_url
      ? `<a href="${escapeHtml(record.evidence_url)}" target="_blank" rel="noopener">Recorded evidence</a>`
      : 'Not recorded'],
    ['Result', escapeHtml(record.result)],
    ['Tester', escapeHtml(record.tester || 'Not recorded')]
  ];
  return `<article class="plant-card" id="${escapeHtml(record.record_id)}">
            <h3>${escapeHtml(record.record_id)} — ${escapeHtml(title)}</h3>
            ${keyFactsTable(rows)}
            <ul class="answer-list plant-notes">
                <li><strong>Notes:</strong> ${escapeHtml(record.notes || 'Not recorded')}</li>
                <li><strong>Status:</strong> ${record.result === 'pending' ? 'Planned test — no result or evidence recorded yet. This card is not a test result.' : `Recorded result: ${escapeHtml(record.result)}.`}</li>
            </ul>
            <p class="plant-actions">
                <a href="/data/verification/#records">Verification records</a>
                <a href="/calculator/">Open Calculator</a>
                <a href="/data/citation-policy/">Citation policy</a>
            </p>
        </article>`;
}

function fmtValue(value) {
  return `${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })} coins`;
}

function render(ctx) {
  const data = ctx.data;
  const records = data.verificationRecords;
  const pending = records.filter((r) => r.result === 'pending');
  const completed = records.filter((r) => r.result !== 'pending');
  const passed = records.filter((r) => r.result === 'passed');

  const directAnswer = directAnswerHtml([
    'No in-game Garden Horizons test has been completed yet. The Verification Dataset lists 10 planned tests covering the weight formula, ripeness, color variants, single mutations, mutation stacking, combo mutations, base value, base weight, seed cost, and harvest type.',
    'This page defines the required evidence format — game version, date, screenshot or recording, inputs, observed value, calculated value, and difference — so results can be recorded honestly instead of claiming "tested" without evidence.'
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Planned tests (pending)', String(pending.length)],
      ['Completed tests', String(completed.length)],
      ['Passed tests', String(passed.length)],
      ['Evidence links recorded', String(records.filter((r) => r.evidence_url).length)],
      ['Game version recorded', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('unverified')],
      ['Verification dataset', '<a href="/api/data/verification.json">JSON</a> · <a href="/api/data/verification.csv">CSV</a>']
    ])
  );

  const recordsTable = dataTable({
    caption: `All ${records.length} verification records (pending records contain no results)`,
    columns: ['Record', 'Test', 'Plant', 'Game Version', 'Tested At', 'Expected', 'Observed', 'Difference', 'Evidence', 'Result', 'Tester'],
    rows: records.map((record) => {
      const plant = data.plants.find((p) => p.id === record.plant_id);
      return [
        { html: `<a href="#${escapeHtml(record.record_id)}">${escapeHtml(record.record_id)}</a>` },
        escapeHtml(TEST_TITLES[record.test_type] || record.test_type),
        plant ? escapeHtml(plant.name) : escapeHtml(record.plant_id || '—'),
        escapeHtml(record.game_version || 'Not recorded'),
        escapeHtml(record.tested_at ? formatDate(record.tested_at) : 'Not recorded'),
        record.expected_value == null ? 'Not recorded' : fmtValue(record.expected_value),
        record.observed_value == null ? 'Not recorded' : fmtValue(record.observed_value),
        differenceText(record),
        record.evidence_url ? { html: `<a href="${escapeHtml(record.evidence_url)}" target="_blank" rel="noopener">Evidence</a>` } : 'Not recorded',
        escapeHtml(record.result),
        escapeHtml(record.tester || 'Not recorded')
      ];
    })
  });

  const cardsSection = section(
    'test-cards',
    'Test Records',
    `<p>Each card follows the same evidence template. Pending tests are a published test queue: fields stay "Not recorded" until a real in-game test is logged.</p>
        <div class="plant-grid">
        ${records.map((record) => renderTestCard(record, data.plants.find((p) => p.id === record.plant_id))).join('\n        ')}
        </div>`
  );

  const standardSection = section(
    'evidence-standard',
    'Required Evidence Standard',
    `<ol class="answer-steps">
            <li><strong>Test scenario:</strong> one clear question per record, such as "Crop Weight Formula" or "Mutation Stacking Test".</li>
            <li><strong>Game version:</strong> the version shown in the Roblox experience at test time. If it cannot be determined, record that limitation instead of guessing.</li>
            <li><strong>Test date:</strong> the real date the test was performed in-game.</li>
            <li><strong>In-game screenshot or recording:</strong> a public URL to an unedited image or clip showing the crop, its weight or sell value, and the inputs (stage, variant, mutation).</li>
            <li><strong>Input conditions:</strong> plant, observed weight, ripeness, color variant, and mutation selection.</li>
            <li><strong>In-game displayed value vs Calculator value:</strong> record the sell value shown in-game and the value calculated with the published formula, then compute the difference.</li>
            <li><strong>Conclusion:</strong> <code>passed</code> only when observed and calculated values match within rounding; <code>failed</code> when they do not, with notes explaining the mismatch. A failed test is kept, not deleted.</li>
        </ol>`
  );

  const submissionSection = section(
    'submission',
    'How Test Evidence Is Recorded',
    `<p>Verification records are edited only through the local review CLI so every change is validated and logged. Run these commands from the site repository:</p>
        <pre class="formula-box"><code>node scripts/verify-data.js list --status pending
node scripts/verify-data.js complete test-001 \\
  --result passed \\
  --game-version "&lt;observed version&gt;" \\
  --expected 60 \\
  --observed 60 \\
  --evidence "&lt;public screenshot or video URL&gt;" \\
  --tester "&lt;name&gt;" \\
  --date 2026-12-30 \\
  --verify-target plants:carrot</code></pre>
        <ul class="answer-list">
            <li>Completing a record requires observed value, expected value, game version, test date, evidence URL, and tester. The CLI refuses incomplete records.</li>
            <li>Promoting a data entry to Verified requires a completed, passed test with evidence; a pending record never changes data status.</li>
            <li>Every completion appends an entry to the <a href="/data/changelog/">Data Changelog</a> and regenerates <a href="/data/verification/">Verification Status</a> and this page.</li>
            <li>To suggest a new test or submit evidence without editing files, use the <a href="/feedback/">Feedback page</a>. Community submissions are reviewed before they enter the dataset and are not marked Verified automatically.</li>
        </ul>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>Generated from <code>data/verification-records.json</code> by <code>node scripts/build.js</code>; this page does not maintain separate test data.</li>
            <li>The calculator implements the published formula: <code>round(Base Value × Ripeness × Variant × Mutation × (Weight ÷ Base Weight)²)</code>.</li>
            <li>No in-game test has been performed yet, so every test card shows "Not recorded" for game version, evidence, expected value, and observed value.</li>
            <li>Calculator expected values become meaningful once input conditions and the current formula version are recorded alongside the test.</li>
            <li>Community Reported data is not upgraded to Verified by adding a planned test; only completed, passed records with evidence can do that.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['in-game-test', 'fandom-wiki'],
    testMethod: 'In-game testing against the published crop value formula, recorded through node scripts/verify-data.js with screenshots or recordings. No test has been completed yet.',
    evidence: `${records.length} verification records exist: ${pending.length} pending, ${completed.length} completed, ${records.filter((r) => r.evidence_url).length} with evidence URLs.`,
    knownExceptions: 'No observed values, test dates, game versions, or evidence are recorded yet; all test cards are plans.',
    dataStatus: 'unverified'
  });

  const faqItems = [
    {
      q: 'Has the Garden Horizons crop value formula been tested in-game?',
      a: '<p>Not yet. All 10 verification records are pending, so the formula and every plant and mutation value remain Community Reported rather than Verified.</p>'
    },
    {
      q: 'What does a test record need to count as evidence?',
      a: '<p>A test scenario, game version, test date, public screenshot or recording URL, input conditions, in-game sell value, calculator value, the difference, and a passed or failed conclusion. See <a href="#evidence-standard">Required Evidence Standard</a>.</p>'
    },
    {
      q: 'Why do pending test cards show "Not recorded" everywhere?',
      a: '<p>Because a pending record is a plan, not a result. It has no observed values, no evidence URL, and no tester; showing placeholder results would misrepresent the test as completed.</p>'
    },
    {
      q: 'Which formulas are queued for testing?',
      a: '<p>Ten tests are queued: weight formula, ripeness multiplier, color variant multiplier, single mutation, mutation stacking, combination mutation, plant base value, plant base weight, plant seed cost, and plant harvest type. See the <a href="#test-cards">test cards</a>.</p>'
    },
    {
      q: 'If a test fails, will the site hide it?',
      a: '<p>No. Failed results are recorded with notes, kept in the Verification Dataset, and linked from the Data Changelog. They trigger a data correction rather than being discarded.</p>'
    },
    {
      q: 'How can I submit my own test screenshot?',
      a: '<p>Send the plant or mutation, observed value, game version, date, and screenshot or video link through the <a href="/feedback/">Feedback page</a>. A reviewer checks the evidence and records it with the verification CLI; it is not marked Verified automatically.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Testing Evidence',
    heroBadge: 'Verification Evidence',
    heroIntro: 'Planned in-game tests, the evidence format each test requires, and the current confirmed results (none completed yet).',
    directAnswer,
    keyFacts,
    howItWorks: recordsTable + cardsSection,
    methodology: standardSection + submissionSection + methodology,
    verification,
    faq: faqSection(faqItems, 'Testing Evidence FAQ'),
    related: relatedPages(ctx, [
      { href: '/data/verification/', title: 'Verification Status', description: 'Status definitions and all verification records.' },
      { href: '/data/', title: 'Game Data Dataset', description: 'Download plants, mutations, and verification datasets.' },
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Track data and verification changes.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Reproduce the formula for any input combination.' },
      { href: '/plants/', title: 'Plant Database', description: 'Base values and base weights used in tests.' },
      { href: '/mutations/', title: 'Mutation Database', description: 'Multipliers and triggers used in mutation tests.' }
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
  output: 'data/testing/index.html',
  group: 'data',
  render
};
