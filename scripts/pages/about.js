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
const { formatDate, SOURCE_TYPE_LABELS } = require('../lib/data');

const ROUTE = '/about/';
const TITLE = 'About GardenHorizons.org – Editorial, Data Verification & Correction Policies';
const META_DESCRIPTION = 'About GardenHorizons.org: an independent Garden Horizons game data, calculator, and strategy resource for Roblox players. Data verification, editorial, correction, source, and game version policies.';

const SOURCE_TYPE_MEANINGS = {
  official_game_source: 'A primary source published by the game developers or Roblox (for example in-game text or official announcements).',
  in_game_test: 'A recorded in-game measurement with game version, date, inputs, observed value, and screenshot or recording evidence.',
  developer_announcement: 'A public statement from the game developers such as patch notes, changelog posts, or social announcements.',
  community_report: 'A community source such as a fan wiki or player report that has not been independently verified.',
  independent_cross_check: 'A measurement or comparison performed independently by GardenHorizons.org against another source.'
};

function render(ctx) {
  const data = ctx.data;
  const entity = data.meta.entity_description;
  const records = data.verificationRecords;
  const sourceIds = data.sources.map((source) => source.id);

  const directAnswer = directAnswerHtml([
    escapeHtml(entity),
    'It is not an official wiki and is not affiliated with or endorsed by Roblox Corporation or the game developers. Every game value is labelled Verified, Community Reported, Unverified, or Conflicting, and no value is marked Verified without recorded test evidence.'
  ]);

  const aboutSection = section(
    'about',
    'About GardenHorizons.org',
    `<p class="entity-description">${escapeHtml(entity)}</p>
        <ul class="answer-list">
            <li><strong>What the site covers:</strong> the Garden Horizons crop value calculator and formula, plant, mutation, weather, and seed databases, best-crop rankings, money-making and mutation-stacking guides, and an open game dataset.</li>
            <li><strong>What the site is not:</strong> it is not the official Garden Horizons wiki, not a developer page, and not affiliated with, endorsed by, or sponsored by Roblox Corporation or the game's developers.</li>
            <li><strong>Brand name:</strong> the site is consistently named GardenHorizons.org (gardenhorizons.org). "Garden Horizons" and "Roblox" belong to their respective owners.</li>
            <li><strong>Data approach:</strong> all numeric game data lives in one unified source (<code>data/*.json</code>) that generates the calculator, databases, rankings, downloadable datasets, and changelog. No page keeps a separate hand-copied number set.</li>
            <li><strong>Transparency:</strong> every important page shows its data coverage, sources, verification status, game version, and known exceptions.</li>
        </ul>`
  );

  const verificationPolicy = section(
    'data-verification-policy',
    'Data Verification Policy',
    `<ol class="answer-steps">
            <li><strong>Four statuses only:</strong> ${statusBadge('verified')} Verified, ${statusBadge('community_reported')} Community Reported, ${statusBadge('unverified')} Unverified, ${statusBadge('conflicting')} Conflicting.</li>
            <li><strong>Verified requires evidence:</strong> an entry becomes Verified only when a completed in-game test (or a reliable official source) is recorded with game version, test date, input conditions, observed value, expected value, difference, and a public screenshot or recording URL.</li>
            <li><strong>Community Reported stays labelled:</strong> values inherited from a fan wiki or legacy calculator are never presented as Verified. Copying a value from another site is not verification.</li>
            <li><strong>Conflicting is explicit:</strong> when sources disagree, the entry is marked Conflicting and the competing values are shown. Mutation stacking is currently Conflicting: the calculator uses additive stacking as a clearly labelled unverified assumption.</li>
            <li><strong>Pending tests are not results:</strong> the ${records.length} verification records are currently pending and contain no observed values or evidence.</li>
            <li><strong>Coverage counts never imply accuracy:</strong> data coverage panels state how many entries exist and how many are verified, not that the data is correct.</li>
        </ol>
        <p>Details: <a href="/data/verification/">Verification Status</a> and <a href="/data/testing/">Testing Evidence</a>.</p>`
  );

  const editorialPolicy = section(
    'editorial-policy',
    'Editorial Policy',
    `<ul class="answer-list">
            <li><strong>Answer first:</strong> every answer page starts with a Direct Answer that responds to the target question without introductory filler, followed by key facts, tables, methodology, verification, and FAQ.</li>
            <li><strong>Value over page count:</strong> pages are created only when they have a distinct search intent, facts, tables, and data sourced from the unified dataset. Thin single-number pages are not created; mutations and plants are anchored within database pages instead.</li>
            <li><strong>No invented data:</strong> undocumented fields (harvest type, weather growth effects, pack seed prices, game version, verification dates) are shown as "Not recorded" or <code>null</code>, never estimated or filled for completeness.</li>
            <li><strong>No fake freshness:</strong> update and verification dates come from real data edits and tests, never from deployment or regeneration dates.</li>
            <li><strong>No accuracy hype:</strong> the site does not claim "100% accurate", "official", or "most accurate" results.</li>
            <li><strong>Formulas are visible:</strong> the calculator shows the formula, each input factor, rounding rules, and the unverified assumptions behind its output.</li>
        </ul>`
  );

  const correctionPolicy = section(
    'correction-policy',
    'Correction Policy',
    `<ol class="answer-steps">
            <li>Readers report a suspected error through the <a href="/feedback/">Feedback page</a> with the page or dataset field, observed in-game value, game version, date, and a screenshot or recording.</li>
            <li>Reports are reviewed against the evidence standard; a report without evidence stays in the queue and does not change the data.</li>
            <li>When evidence passes review, the data is corrected through the local review CLI, which validates the record and updates the affected entries.</li>
            <li>Every correction is appended to <code>data/data-change-log.json</code> and shown on the <a href="/data/changelog/">Data Changelog</a> with the previous value, new value, source, and verification status.</li>
            <li>Failed tests and conflicting reports are kept and disclosed; old changelog entries are not deleted.</li>
            <li>If a correction is not resolved, the entry remains at its current status (Community Reported or Conflicting) and is marked as under review in the verification queue.</li>
        </ol>`
  );

  const sourcePolicy = section(
    'source-policy',
    'Source Policy',
    dataTable({
      caption: 'Source types used in data/sources.json',
      columns: ['Source Type', 'Meaning'],
      rows: Object.entries(SOURCE_TYPE_LABELS).map(([id, label]) => [
        escapeHtml(label),
        escapeHtml(SOURCE_TYPE_MEANINGS[id] || '')
      ])
    }) + `<ul class="answer-list">
            <li>Every data entry lists its <code>source_ids</code>, and sources are labelled by type. A community wiki is never labelled Official or Developer Announcement.</li>
            <li>Official game sources and developer announcements are not used to fill numeric balance values without test evidence; they are used for facts they actually state.</li>
            <li>Sources currently registered: ${escapeHtml(data.sources.map((source) => `${source.name} (${SOURCE_TYPE_LABELS[source.type] || source.type})`).join('; '))}.</li>
            <li>External links point to the original public source; GardenHorizons.org does not copy other sites' data without labeling it Community Reported and citing the source.</li>
        </ul>`
  );

  const versionPolicy = section(
    'game-version-policy',
    'Game Version Policy',
    `<ul class="answer-list">
            <li>Garden Horizons is a live Roblox game, so values can change after updates. Every dataset and page separates the <strong>game version</strong> from the site's <strong>data version</strong>.</li>
            <li><strong>Game version:</strong> recorded only after a real game update is observed and checked against the data. Current value: <strong>${escapeHtml(data.meta.game_version || 'Not recorded')}</strong>.</li>
            <li><strong>Data version:</strong> the release date of the site's data files. Current value: <strong>${escapeHtml(data.meta.data_version)}</strong> (schema ${escapeHtml(data.meta.data_schema_version)}).</li>
            <li><strong>Last verified:</strong> the date of the most recent recorded in-game verification. Current value: <strong>${escapeHtml(formatDate(data.meta.last_verification))}</strong>.</li>
            <li><strong>Update workflow:</strong> after a game update, the site checks which recorded values changed, queues affected data points as audit tests, updates entries through the review CLI, and logs the change with the new game version in the <a href="/data/changelog/">Data Changelog</a>.</li>
            <li>Deployment dates and page rebuild dates are never substituted for a game version or verification date.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds,
    testMethod: 'Site policies describe the review workflow in scripts/verify-data.js and the data status recorded in data/meta.json; no in-game verification has been completed yet.',
    evidence: `${records.length} verification records exist (${records.filter((r) => r.result === 'pending').length} pending).`,
    knownExceptions: 'No game version or verification date is recorded yet; all current numeric game values are Community Reported.'
  });

  const faqItems = [
    {
      q: 'Is GardenHorizons.org an official Garden Horizons wiki?',
      a: '<p>No. GardenHorizons.org is an independent fan resource and is not affiliated with, endorsed by, or sponsored by Roblox Corporation or the game developers. The site does not present itself as an official wiki.</p>'
    },
    {
      q: 'Who runs GardenHorizons.org?',
      a: '<p>The site is maintained by its independent operator as a game data, calculator, and strategy resource for Roblox players. Corrections and data reports are handled through the <a href="/feedback/">Feedback page</a> and recorded in the site\'s public changelog.</p>'
    },
    {
      q: 'How does the site decide whether data is Verified?',
      a: '<p>An entry is Verified only with recorded in-game test evidence (or a reliable official source): game version, date, inputs, observed and calculated values, difference, and a public screenshot or recording. No current value meets that bar yet.</p>'
    },
    {
      q: 'How do I report a mistake or request a correction?',
      a: '<p>Use the <a href="/feedback/">Feedback page</a> with the page or field, observed value, game version, date, and screenshot. Corrections are reviewed, changed through the review CLI, and published in the <a href="/data/changelog/">Data Changelog</a>.</p>'
    },
    {
      q: 'Why does the site show "game version: Not recorded"?',
      a: '<p>Because no real game version has been checked against the data yet. The site does not guess a version or treat its rebuild date as a game version; see the <a href="/about/#game-version-policy">Game Version Policy</a>.</p>'
    },
    {
      q: 'What data sources does GardenHorizons.org use?',
      a: '<p>Each entry lists its sources and source type: Official Game Source, In-Game Test, Developer Announcement, Community Report, or Independent Cross-Check. Current numeric values are Community Reported from the Fandom Wiki; see <a href="/about/#source-policy">Source Policy</a>.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'About GardenHorizons.org',
    heroBadge: 'About & Policies',
    heroIntro: 'What GardenHorizons.org is, how its data is verified and corrected, and the source and game version rules behind every page.',
    directAnswer,
    keyFacts: section(
      'key-facts',
      'Key Facts',
      keyFactsTable([
        ['Site name', 'GardenHorizons.org'],
        ['Entity', escapeHtml(entity)],
        ['Official status', 'Independent fan site — not an official wiki, not affiliated with Roblox or the game developers'],
        ['Data version', escapeHtml(data.meta.data_version)],
        ['Schema version', escapeHtml(data.meta.data_schema_version)],
        ['Game version', escapeHtml(data.meta.game_version || 'Not recorded')],
        ['Last verified', escapeHtml(formatDate(data.meta.last_verification))],
        ['Data status', statusBadge('community_reported')],
        ['Corrections', '<a href="/feedback/">Feedback page</a>']
      ])
    ),
    howItWorks: aboutSection + verificationPolicy + editorialPolicy,
    methodology: correctionPolicy + sourcePolicy + versionPolicy,
    verification,
    faq: faqSection(faqItems, 'About GardenHorizons.org FAQ'),
    related: relatedPages(ctx, [
      { href: '/data/', title: 'Game Data Dataset', description: 'Public HTML tables, JSON, and CSV with versions and sources.' },
      { href: '/data/citation-policy/', title: 'Citation Policy', description: 'How to cite and link GardenHorizons.org data.' },
      { href: '/data/verification/', title: 'Verification Status', description: 'Status definitions and pending tests.' },
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Public log of every data change and correction.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Transparent calculation with visible formula and labels.' },
      { href: '/feedback/', title: 'Feedback', description: 'Report an error or send a correction.' }
    ]),
    changelog: dataChangelogSection(ctx)
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(ROUTE, TITLE, META_DESCRIPTION),
      faqSchema(faqItems),
      {
        '@type': 'AboutPage',
        '@id': 'https://gardenhorizons.org/about/#webpage',
        url: 'https://gardenhorizons.org/about/',
        name: TITLE,
        description: META_DESCRIPTION,
        about: {
          '@type': 'Organization',
          name: 'GardenHorizons.org',
          url: 'https://gardenhorizons.org/',
          description: entity
        }
      }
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
  output: 'about/index.html',
  group: 'pages',
  render
};
