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
const { apiPaths } = require('../lib/api');

const ROUTE = '/data/citation-policy/';
const TITLE = 'Garden Horizons Data Citation Policy – How to Cite & Link GardenHorizons.org';
const META_DESCRIPTION = 'How to cite GardenHorizons.org data: citation formats, how to link specific pages and datasets, how to cite the game version, Verified vs Community Reported labels, error reporting, and dataset use requests.';

const STATUS_MEANINGS = [
  ['Verified', 'verified', 'Clear in-game test evidence or a reliable official source is on record.'],
  ['Community Reported', 'community_reported', 'Reported by a community source and not independently verified in-game.'],
  ['Unverified', 'unverified', 'No reliable confirmation is on record yet.'],
  ['Conflicting', 'conflicting', 'Sources disagree or no consistent rule has been confirmed.']
];

function render(ctx) {
  const data = ctx.data;
  const version = data.meta.data_version;
  const schema = data.meta.data_schema_version;
  const citationExample = `GardenHorizons.org. "Garden Horizons Game Data Dataset," data version ${version}, schema ${schema}. https://gardenhorizons.org/data/`;
  const cardExample = `GardenHorizons.org (${version}). Carrot Base Value: 30 coins [Community Reported]. https://gardenhorizons.org/data/#card-carrot-base-value`;
  const calculatorExample = `GardenHorizons.org. "Garden Horizons Crop Value Calculator." https://gardenhorizons.org/calculator/ (accessed ${formatDate(ctx.today)}). Data status: Community Reported.`;

  const directAnswer = directAnswerHtml([
    'Cite GardenHorizons.org by naming the site, linking the specific page or dataset endpoint, and stating the data version and verification status (Community Reported unless a test says otherwise).',
    `Example: “GardenHorizons.org, Garden Horizons Game Data Dataset, data version ${version}.” Never describe Community Reported values as verified or official.`
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Site name', 'GardenHorizons.org'],
      ['Data version', escapeHtml(version)],
      ['Schema version', escapeHtml(schema)],
      ['Game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verified', escapeHtml(formatDate(data.meta.last_verification))],
      ['Default data status', statusBadge('community_reported')],
      ['Dataset landing page', '<a href="/data/">/data/</a>'],
      ['Error reports', '<a href="/feedback/">Feedback page</a>']
    ])
  );

  const howToCite = section(
    'how-to-cite',
    'How to Cite GardenHorizons.org Data',
    `<p>Use the site name, the specific page or dataset, the data version, and the verification status. Copy one of these examples and replace the accessed date if your citation style requires one.</p>
        <div class="example-grid">
            <div class="example-card"><h4>Dataset citation</h4><p><code>${escapeHtml(citationExample)}</code></p></div>
            <div class="example-card"><h4>Specific data point</h4><p><code>${escapeHtml(cardExample)}</code></p></div>
            <div class="example-card"><h4>Calculator page</h4><p><code>${escapeHtml(calculatorExample)}</code></p></div>
        </div>
        <ul class="answer-list">
            <li>Keep the verification status label with the value: <strong>Community Reported</strong>, <strong>Unverified</strong>, <strong>Conflicting</strong>, or <strong>Verified</strong>.</li>
            <li>Include the data version (currently ${escapeHtml(version)}) so readers can tell which release the number came from.</li>
            <li>If you quote a calculation, include the input conditions (weight, ripeness, variant, mutations) because crop value depends on them.</li>
            <li>Do not attribute Community Reported values to the game developers or to Roblox; they came from community sources.</li>
        </ul>`
  );

  const linkPages = section(
    'link-specific-pages',
    'How to Link Specific Pages',
    dataTable({
      caption: 'Canonical URLs for the most-cited topics',
      columns: ['Topic / Question', 'Canonical URL', 'Use When Citing'],
      rows: [
        ['Crop value formula / calculator', '/calculator/', 'Formula, calculation steps, and interactive values'],
        ['All plants', '/plants/', 'Base value, base weight, seed cost, rarity'],
        ['All mutations', '/mutations/', 'Mutation multipliers, triggers, combinations'],
        ['Mutation stacking', '/guides/mutation-stacking/', 'Additive vs multiplicative conflict and worked example'],
        ['Weather and mutations', '/weather/', 'Which weather triggers which mutation'],
        ['Seed costs and payback', '/seeds/', 'Seed prices and payback ratio'],
        ['Best crops', '/best-crops/', 'Rankings by sell value, budget, payback, beginner, mutations'],
        ['Crop profit ranking', '/best-crops-for-profit/', 'Profit per harvest and seed payback for all seeds'],
        ['Money making guide', '/guides/make-money-fast/', 'Budget tiers and farming strategies'],
        ['Game data dataset / API', '/data/', 'JSON/CSV downloads, versions, and data cards'],
        ['Verification records', '/data/verification/', 'Status definitions and pending tests'],
        ['Testing evidence', '/data/testing/', 'Test template and confirmed results'],
        ['Data changelog', '/data/changelog/', 'Every recorded data change'],
        ['About & policies', '/about/', 'Site, editorial, correction, source, and version policies']
      ].map(([topic, url, use]) => [
        escapeHtml(topic),
        { html: `<a href="${escapeHtml(url)}"><code>https://gardenhorizons.org${escapeHtml(url)}</code></a>` },
        escapeHtml(use)
      ])
    })
  );

  const gameVersionPolicy = section(
    'cite-game-version',
    'How to Cite the Game Version',
    `<ul class="answer-list">
            <li>GardenHorizons.org separates the <strong>game version</strong> (<code>game_version</code>) from the <strong>data version</strong> (<code>data_version</code>). The data version is the date of the site's data release; the game version is the Roblox experience version the data was checked against.</li>
            <li>Current game version: <strong>${escapeHtml(data.meta.game_version || 'Not recorded')}</strong>. Current data version: <strong>${escapeHtml(version)}</strong>.</li>
            <li>When the game version is not recorded, write "game version not recorded on GardenHorizons.org" rather than assuming the value matches the latest update.</li>
            <li>Do not present the data version or a page update date as an in-game verification date. Last verified is currently: <strong>${escapeHtml(formatDate(data.meta.last_verification))}</strong>.</li>
            <li>Game updates can invalidate old values. Check the <a href="/data/changelog/">Data Changelog</a> and the game version field in the JSON envelope (<code>game_version</code>) before citing a value as current.</li>
        </ul>`
  );

  const statusSection = section(
    'verified-vs-community',
    'How to Distinguish Verified and Community Reported',
    dataTable({
      columns: ['Status', 'Meaning', 'How to Cite It'],
      rows: STATUS_MEANINGS.map(([label, status, meaning]) => [
        statusBadge(status),
        escapeHtml(meaning),
        label === 'Verified'
          ? 'You may describe it as verified on GardenHorizons.org and cite the verification record.'
          : label === 'Community Reported'
            ? 'Write "Community Reported by GardenHorizons.org" — never "verified" or "official".'
            : label === 'Conflicting'
              ? 'State that sources conflict and present the competing values; do not pick one as confirmed.'
              : 'State that the value is unverified.'
      ])
    }) + `<p class="coverage-note">Currently all plant, mutation, weather, seed cost, and compatibility values are Community Reported (or Conflicting for mutation stacking); no value is Verified. See the <a href="/data/verification/">Verification Status page</a>.</p>`
  );

  const errorPolicy = section(
    'reporting-errors',
    'How to Report a Data Error',
    `<p>If a value, multiplier, trigger, or formula is wrong, report it through the <a href="/feedback/">Feedback page</a> with:</p>
        <ul class="answer-list">
            <li>The page URL or data card ID and the dataset field (for example <code>plants:carrot base_value</code>).</li>
            <li>The value observed in-game, the game version, and the date of the observation.</li>
            <li>A screenshot or recording URL showing the crop and its sell value or weight.</li>
            <li>Confirmation of whether the correction is a data error, a game update, or a suggested clarification.</li>
        </ul>
        <ol class="answer-steps">
            <li>The report is logged in the verification queue as a planned test or correction review.</li>
            <li>A reviewer checks the evidence and, if it passes, updates the data through the local verification CLI.</li>
            <li>The change is recorded in <code>data/data-change-log.json</code> and published on the <a href="/data/changelog/">Data Changelog</a> with its source and verification status.</li>
            <li>Community reports are never auto-promoted to Verified; see the <a href="/about/#correction-policy">Correction Policy</a>.</li>
        </ol>`
  );

  const usePolicy = section(
    'dataset-use',
    'How to Request Dataset Use',
    `<ul class="answer-list">
            <li><strong>No request needed:</strong> reading, linking, quoting short excerpts, and using the JSON/CSV files in personal tools, videos, or articles with attribution to GardenHorizons.org and a link to <a href="/data/">/data/</a> or the specific endpoint.</li>
            <li><strong>Request needed:</strong> bulk redistribution of a full dataset, commercial dataset products, or mirroring the files at scale as your own data source.</li>
            <li><strong>How to request:</strong> use the <a href="/feedback/">Feedback page</a> and describe the intended use, the datasets needed, whether attribution will appear, and whether the product is free or paid.</li>
            <li><strong>Endpoints:</strong> <a href="${escapeHtml(apiPaths('plants').json)}"><code>${escapeHtml(apiPaths('plants').json)}</code></a>, <a href="${escapeHtml(apiPaths('mutations').json)}"><code>${escapeHtml(apiPaths('mutations').json)}</code></a>, <a href="${escapeHtml(apiPaths('weather').json)}"><code>${escapeHtml(apiPaths('weather').json)}</code></a>, <a href="${escapeHtml(apiPaths('crop-values').json)}"><code>${escapeHtml(apiPaths('crop-values').json)}</code></a>, and the other datasets listed on <a href="/data/#downloads">/data/</a>.</li>
            <li><strong>Restrictions:</strong> do not remove source or verification labels, do not claim the data is official, and do not present Community Reported values as verified.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki', 'in-game-test'],
    testMethod: 'Citation formats are derived from data/meta.json (site name, data version, schema version, game version, last verification) and do not claim verification that is not recorded.',
    evidence: 'No in-game verification is recorded yet; see /data/testing/ for the evidence standard.',
    knownExceptions: 'Game version and last verified dates are not recorded yet; all current game values are Community Reported.'
  });

  const faqItems = [
    {
      q: 'How do I cite GardenHorizons.org in an article or video?',
      a: `<p>Name GardenHorizons.org, link the specific page or dataset, and state the data version (${version}) and verification status. Example: "GardenHorizons.org, Garden Horizons Game Data Dataset, data version ${version}."</p>`
    },
    {
      q: 'Do I have to ask permission to use the dataset?',
      a: '<p>No for reading, linking, quoting, or using the JSON/CSV with attribution. Ask through the <a href="/feedback/">Feedback page</a> before bulk redistribution, mirroring, or commercial dataset products.</p>'
    },
    {
      q: 'Can I call the calculator values verified?',
      a: '<p>No. All current values are Community Reported or Conflicting and have no in-game test evidence yet. Only entries labelled Verified on the site may be described as verified.</p>'
    },
    {
      q: 'Which game version should I cite?',
      a: '<p>Use the game version recorded on the site if one exists; currently it is "Not recorded". Cite the data version separately and do not assume it equals the current Roblox game version.</p>'
    },
    {
      q: 'How do I report a wrong value?',
      a: '<p>Send the page or field, observed value, game version, date, and screenshot through the <a href="/feedback/">Feedback page</a>. It enters the verification queue and is reviewed before any change is published.</p>'
    },
    {
      q: 'Can I mirror the JSON API on my own site?',
      a: '<p>Link to <code>/api/data/</code> instead of mirroring it, so readers get the current data version. For bulk redistribution or mirroring requests, contact the site through the Feedback page first.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Data Citation Policy',
    heroBadge: 'Citation & Usage Policy',
    heroIntro: 'Citation formats, canonical page URLs, game version and verification labels, error reporting, and dataset use requests for GardenHorizons.org.',
    directAnswer,
    keyFacts,
    howItWorks: howToCite + linkPages + gameVersionPolicy + statusSection,
    methodology: errorPolicy + usePolicy,
    verification,
    faq: faqSection(faqItems, 'Citation Policy FAQ'),
    related: relatedPages(ctx, [
      { href: '/data/', title: 'Game Data Dataset', description: 'Download HTML tables, JSON, and CSV with versions and sources.' },
      { href: '/data/verification/', title: 'Verification Status', description: 'What Verified, Community Reported, Unverified, and Conflicting mean.' },
      { href: '/about/', title: 'About & Policies', description: 'Editorial, correction, source, and game version policies.' },
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Where every correction and data change is published.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'The most-cited page on GardenHorizons.org.' },
      { href: '/feedback/', title: 'Feedback', description: 'Report a data error or request dataset use.' }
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
  output: 'data/citation-policy/index.html',
  group: 'data',
  render
};
