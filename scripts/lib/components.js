'use strict';

const { escapeHtml, faqJsonLd } = require('./html');
const { statusLabel, sourceTypeLabel, sourceMap, formatDate, dataCoverage } = require('./data');

function stripHtml(html) {
  return String(html)
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function statusBadge(status) {
  const label = statusLabel(status);
  return `<span class="status-badge status-${escapeHtml(status || 'unverified')}">${escapeHtml(label)}</span>`;
}

function section(id, heading, innerHtml, extraClass = '') {
  const headingHtml = heading ? `<div class="section-header"><h2>${heading}</h2></div>` : '';
  return `<section${id ? ` id="${escapeHtml(id)}"` : ''} class="answer-section${extraClass ? ' ' + extraClass : ''}">
        <div class="container">
            ${headingHtml}
            ${innerHtml}
        </div>
    </section>`;
}

function directAnswerHtml(paragraphs, label = 'Direct Answer') {
  return `<section class="direct-answer" id="direct-answer" aria-label="${escapeHtml(label)}">
        <div class="container">
            <p class="direct-answer-label">${escapeHtml(label)}</p>
            ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n            ')}
        </div>
    </section>`;
}

function keyFactsTable(rows) {
  const body = rows
    .map(([label, valueHtml]) => `<tr><th scope="row">${escapeHtml(label)}</th><td>${valueHtml}</td></tr>`)
    .join('\n                ');
  return `<div class="table-scroll">
            <table class="data-table key-facts-table">
                <tbody>
                ${body}
                </tbody>
            </table>
        </div>`;
}

function renderCell(cell) {
  if (cell && typeof cell === 'object' && 'html' in cell) return cell.html;
  return escapeHtml(cell == null ? '' : cell);
}

function dataTable({ caption, columns, rows, className = '' }) {
  const captionHtml = caption ? `<caption>${escapeHtml(caption)}</caption>` : '';
  const head = columns.map((col) => `<th scope="col">${escapeHtml(col)}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${renderCell(cell)}</td>`).join('')}</tr>`)
    .join('\n                ');
  return `<div class="table-scroll">
            <table class="data-table${className ? ' ' + className : ''}">
                ${captionHtml}
                <thead><tr>${head}</tr></thead>
                <tbody>
                ${body}
                </tbody>
            </table>
        </div>`;
}

function faqSection(items, heading = 'FAQ', id = 'faq') {
  const body = items
    .map(
      (item) => `<div class="faq-item">
                <button class="faq-question" aria-expanded="false">
                    ${escapeHtml(item.q)}
                    <span class="icon">+</span>
                </button>
                <div class="faq-answer">
                    ${item.a}
                </div>
            </div>`
    )
    .join('\n            ');
  return section(id, heading, `<div class="faq-container">\n            ${body}\n            </div>`, 'faq-section');
}

function faqSchema(items) {
  return faqJsonLd(items.map((item) => ({ q: item.q, a: stripHtml(item.a) })));
}

function sourceListHtml(ctx, sourceIds) {
  const map = sourceMap(ctx.data);
  const ids = (sourceIds || []).filter((id) => map[id]);
  if (ids.length === 0) return 'None recorded';
  return ids
    .map((id) => {
      const source = map[id];
      const label = escapeHtml(source.name);
      const name = source.url
        ? `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${label}</a>`
        : label;
      return `${name} <span class="source-type">(${escapeHtml(sourceTypeLabel(source.type))})</span>`;
    })
    .join('<br>');
}

function sourcesVerification(ctx, options = {}) {
  const {
    sourceIds = [],
    testMethod = 'No in-game test method has been recorded yet. Values are inherited from community-reported data.',
    evidence = 'No in-game test evidence recorded yet. See the verification records for scheduled tests.',
    knownExceptions = 'None documented yet.',
    dataStatus = ctx.data.meta.data_status,
    gameVersion = ctx.data.meta.game_version,
    lastVerified = ctx.data.meta.last_verification
  } = options;
  const rows = [
    ['Game Version', escapeHtml(gameVersion || 'Not recorded')],
    ['Last Verified', escapeHtml(formatDate(lastVerified))],
    ['Test Method', escapeHtml(testMethod)],
    ['Source Type', sourceListHtml(ctx, sourceIds)],
    ['Evidence', escapeHtml(evidence)],
    ['Known Exceptions', escapeHtml(knownExceptions)],
    ['Data Status', statusBadge(dataStatus)]
  ];
  return section(
    'verification',
    'Sources &amp; Verification',
    keyFactsTable(rows)
  );
}

function dataCoveragePanel(data, options = {}) {
  const coverage = dataCoverage(data);
  const coverageSource = options.sources || 'GardenHorizons.org unified data source (/data)';
  const rows = [
    ['Plants', `${coverage.plants.verified} verified / ${coverage.plants.total} total known (${coverage.plants.communityReported} community reported)`],
    ['Mutations', `${coverage.mutations.verified} verified / ${coverage.mutations.total} total known (${coverage.mutations.communityReported} community reported)`],
    ['Mutation Combinations', `${coverage.combinations.tested} tested / ${coverage.combinations.total} documented`],
    ['Current Game Version', escapeHtml(coverage.gameVersion || 'Not recorded')],
    ['Last Verification', escapeHtml(formatDate(coverage.lastVerification))],
    ['Data Status', statusBadge(String(coverage.dataStatus || '').toLowerCase().replace(/\s+/g, '_'))]
  ];
  return `<div class="coverage-panel" id="data-coverage">
        <h3>Data Coverage</h3>
        ${keyFactsTable(rows)}
        <p class="coverage-note">Data coverage counts how many entries are documented and tested. It is not a measure of accuracy: Verified, Community Reported, and Unverified entries are listed separately. Source: ${escapeHtml(coverageSource)}.</p>
        <p class="coverage-legend"><strong>Coverage Status:</strong> ${statusBadge('verified')} ${statusBadge('community_reported')} ${statusBadge('unverified')} ${statusBadge('conflicting')}</p>
    </div>`;
}

function relatedPages(ctx, links, heading = 'Related Pages') {
  const items = links
    .filter((link) => ctx.routes.has(link.href))
    .map(
      (link) => `<a class="related-card" href="${link.href}">
                <strong>${escapeHtml(link.title)}</strong>
                <span>${escapeHtml(link.description)}</span>
            </a>`
    )
    .join('\n            ');
  if (!items) return '';
  return section('related', heading, `<div class="related-grid">\n            ${items}\n            </div>`);
}

function dataChangelogSection(ctx) {
  const entries = [...ctx.data.dataChangeLog].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const items = entries
    .map((entry) => {
      const links = (entry.links || [])
        .filter((href) => ctx.routes.has(href))
        .map((href) => `<a href="${href}">${escapeHtml(href)}</a>`)
        .join(', ');
      return `<li><strong>${escapeHtml(entry.date)}</strong> — ${escapeHtml(entry.title)}. ${escapeHtml(entry.summary)}${links ? ` Pages: ${links}.` : ''}</li>`;
    })
    .join('\n            ');
  const moreLink = ctx.routes.has('/data/changelog/')
    ? `<p><a href="/data/changelog/">View the full Garden Horizons Data Changelog →</a></p>`
    : '';
  return section('data-changelog', 'Data Changelog', `<ul class="changelog-list">\n            ${items}\n            </ul>\n            ${moreLink}`);
}

function answerPage(opts) {
  const {
    h1,
    heroBadge = '',
    heroIntro = '',
    directAnswer = '',
    keyFacts = '',
    tool = '',
    howItWorks = '',
    methodology = '',
    verification = '',
    knownExceptions = '',
    faq = '',
    related = '',
    changelog = ''
  } = opts;

  return `<main>
    <section class="hero-section answer-hero">
        <div class="container">
            <div class="hero-content answer-hero-content">
                <div class="hero-text">
                    ${heroBadge ? `<span class="badge">${heroBadge}</span>` : ''}
                    <h1>${h1}</h1>
                    ${heroIntro ? `<p>${heroIntro}</p>` : ''}
                </div>
            </div>
        </div>
    </section>
${directAnswer}
${keyFacts}
${tool}
${howItWorks}
${methodology}
${verification}
${knownExceptions}
${faq}
${related}
${changelog}
    </main>`;
}

module.exports = {
  stripHtml,
  statusBadge,
  section,
  directAnswerHtml,
  keyFactsTable,
  dataTable,
  renderCell,
  faqSection,
  faqSchema,
  sourcesVerification,
  dataCoveragePanel,
  relatedPages,
  dataChangelogSection,
  answerPage
};
