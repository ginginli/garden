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
  dataCoveragePanel,
  relatedPages,
  dataChangelogSection,
  answerPage
} = require('../lib/components');
const { formatDate, dataCoverage, sourceMap } = require('../lib/data');
const { highestWeatherMutation } = require('../lib/rankings');

const ROUTE = '/weather/';
const TITLE = 'Garden Horizons Weather & Mutations – What Weather Gives Which Mutation';
const META_DESCRIPTION = 'What weather gives which mutation in Garden Horizons? All 7 documented weather types, the mutations they trigger, their multipliers, growth effects, and verification status.';

function renderWeatherCard(ctx, weather) {
  const data = ctx.data;
  const sources = sourceMap(data);
  const sourceNames = (weather.source_ids || [])
    .map((id) => (sources[id] ? sources[id].name : id))
    .join(', ') || 'Not recorded';
  const mutationRows = (weather.mutations || []).map((id) => {
    const mutation = data.mutations.find((m) => m.id === id);
    if (!mutation) return `<li>${escapeHtml(id)}</li>`;
    return `<li><a href="/mutations/#mutation-${escapeHtml(mutation.id)}">${escapeHtml(mutation.name)}</a> — ×${escapeHtml(mutation.multiplier)} (${escapeHtml(mutation.trigger || 'trigger not documented')}; ${statusBadge(mutation.verification_status)})</li>`;
  }).join('');
  const rows = [
    ['Weather Type', escapeHtml(weather.name)],
    ['Mutations Triggered', (weather.mutations || []).length ? `${weather.mutations.length} documented` : 'None documented'],
    ['Growth Effect', escapeHtml(weather.growth_effect || 'Not recorded')],
    ['Game Version', escapeHtml(weather.game_version || 'Not recorded')],
    ['Last Verified', escapeHtml(formatDate(weather.last_verified))],
    ['Verification Status', statusBadge(weather.verification_status)],
    ['Source', escapeHtml(sourceNames)]
  ];
  const notes = (weather.notes || []).map((note) => `<li>${escapeHtml(note)}</li>`).join('');
  return `<article class="plant-card" id="weather-${escapeHtml(weather.id)}">
            <h3>${weather.emoji ? escapeHtml(weather.emoji) + ' ' : ''}${escapeHtml(weather.name)}</h3>
            ${keyFactsTable(rows)}
            <h4>Mutations</h4>
            ${mutationRows ? `<ul class="answer-list">${mutationRows}</ul>` : '<p class="status-unknown">No mutation is documented for this weather.</p>'}
            ${notes ? `<ul class="answer-list plant-notes">${notes}</ul>` : ''}
            <p class="plant-actions">
                <a class="btn btn-primary" href="/calculator/#calculator">Try in Calculator</a>
                <a href="/guides/mutation-stacking/">Stacking rules</a>
            </p>
        </article>`;
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const weatherList = data.weather;
  const mappedMutationIds = [...new Set(weatherList.flatMap((w) => w.mutations || []))];
  const topMutation = highestWeatherMutation(data);
  const growthEffectsRecorded = weatherList.filter((w) => w.growth_effect).length;
  const mappingSummary = weatherList
    .map((weather) => {
      const names = (weather.mutations || []).map((id) => {
        const m = data.mutations.find((x) => x.id === id);
        return m ? `${m.name} ×${m.multiplier}` : id;
      });
      return `${weather.name} gives ${names.length ? names.join(' or ') : 'no documented mutation'}`;
    })
    .join('; ');

  const directAnswer = directAnswerHtml([
    `In Garden Horizons, weather triggers specific mutations: ${mappingSummary}.`,
    'All 7 weather entries and their mutation mappings are Community Reported from the Fandom Wiki and have not been verified in-game. Growth effects for weather are not recorded in the dataset.'
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Weather types documented', String(weatherList.length)],
      ['Weather mutations mapped', `${mappedMutationIds.length} of ${coverage.mutations.total}`],
      ['Weather with no mutation', 'Sunny'],
      ['Highest weather mutation', `${topMutation.name} ×${topMutation.multiplier}`],
      ['Growth effects recorded', `${growthEffectsRecorded} of ${weatherList.length}`],
      ['Incompatible pairs within one weather', 'Soaked + Flooded (Rain); Chilled + Snowy (Snowstorm)'],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')]
    ])
  );

  const tableRows = weatherList.map((weather) => {
    const mutations = (weather.mutations || []).map((id) => data.mutations.find((m) => m.id === id)).filter(Boolean);
    const highest = mutations.reduce((best, m) => (!best || m.multiplier > best.multiplier ? m : best), null);
    return [
      { html: `<a href="#weather-${escapeHtml(weather.id)}">${escapeHtml(weather.emoji || '')} ${escapeHtml(weather.name)}</a>` },
      weather.emoji ? weather.emoji : '—',
      { html: mutations.length
        ? mutations.map((m) => `<a href="/mutations/#mutation-${escapeHtml(m.id)}">${escapeHtml(m.name)}</a> ×${escapeHtml(m.multiplier)}`).join(', ')
        : 'None documented' },
      highest ? `${escapeHtml(highest.name)} ×${escapeHtml(highest.multiplier)}` : '—',
      weather.growth_effect ? escapeHtml(weather.growth_effect) : 'Not recorded',
      { html: statusBadge(weather.verification_status) }
    ];
  });

  const tableHtml = section(
    'weather-table',
    'Weather to Mutation Table',
    dataTable({
      caption: 'All documented Garden Horizons weather types and the mutations they trigger',
      columns: ['Weather', 'Icon', 'Mutations Triggered', 'Highest Mutation', 'Growth Effect', 'Verification Status'],
      rows: tableRows
    }) + `<p class="coverage-note">Mutation probabilities, durations, and cooldowns are not documented and are not estimated here. The trigger column in <code>data/mutations.json</code> uses weather event names such as "Fog event" and "Starfall event".</p>`
  );

  const detailsSection = section(
    'weather-details',
    'Weather Details',
    `<p>Each card lists the documented mutations, growth effect, source, and verification status for that weather. Weather anchors are stable links (<code>/weather/#weather-&lt;id&gt;</code>).</p>
        <div class="plant-grid">
        ${weatherList.map((weather) => renderWeatherCard(ctx, weather)).join('\n        ')}
        </div>`
  );

  const howItWorks = section(
    'how-weather-mutations-work',
    'How Weather Mutations Work',
    `<ol class="answer-steps">
            <li>Weather events apply a mutation to crops when the event occurs. Rain can produce Soaked or Flooded; Snowstorm can produce Chilled or Snowy. These two pairs are also listed as incompatible with each other, so a single crop cannot hold both members of a pair.</li>
            <li>Each weather mutation multiplies crop sell value by its own multiplier when present on the crop. Combine multipliers using the unverified stacking rule only if you accept the Conflicting status: see the <a href="/guides/mutation-stacking/">Mutation Stacking Guide</a>.</li>
            <li>Combination mutations such as Mossy (Foggy + Chilled) require weather mutations from different weather events. They are listed in the <a href="/mutations/#combinations">Mutation Database</a>.</li>
            <li>Weather growth effects (if any) are not recorded in the dataset, so this page makes no claim about faster growth or higher weight from weather.</li>
            <li>All mappings are Community Reported. No in-game weather test has been logged yet.</li>
        </ol>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>Generated from <code>data/weather.json</code> and cross-linked with <code>data/mutations.json</code> by <code>node scripts/build.js</code>.</li>
            <li>Weather-to-mutation mapping was inherited from legacy calculator trigger labels and is labelled Community Reported.</li>
            <li>Weather durations, spawn probabilities, and growth effects are not documented.</li>
            <li>Highest-mutation column reads the multiplier from the same mutation records used by the <a href="/calculator/">Calculator</a> and <a href="/mutations/">Mutation Database</a>.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'No in-game weather test has been recorded. Weather-to-mutation mappings come from the legacy calculator data and the Fandom Wiki.',
    evidence: 'Pending tests test-004 (single mutation) and test-006 (combo mutation) cover mutation triggering; see /data/verification/.',
    knownExceptions: 'Growth effects are not recorded for any weather; mutation probabilities and durations are undocumented.'
  });

  const faqItems = [
    {
      q: 'What weather gives the Foggy mutation in Garden Horizons?',
      a: '<p>Fog triggers Foggy (×1.25). This mapping is Community Reported and has not been verified in-game yet.</p>'
    },
    {
      q: 'What mutations does Rain give in Garden Horizons?',
      a: '<p>Rain triggers Soaked (×1.2) or Flooded (×1.75). Soaked and Flooded are incompatible and cannot both appear on the same crop.</p>'
    },
    {
      q: 'What is the best weather mutation in Garden Horizons?',
      a: '<p>Among weather mutations, Starstruck from Starfall has the highest documented multiplier at ×6.5, followed by Shocked ×4.5 from Storm and Sandy ×2.5 from Sandstorm. Admin mutations are higher but are not weather-triggered.</p>'
    },
    {
      q: 'Does weather affect crop growth in Garden Horizons?',
      a: '<p>Not documented. Growth effects are marked "Not recorded" for all 7 weather types in the dataset, so the site makes no claim about weather speeding up growth or increasing weight.</p>'
    },
    {
      q: 'Does Sunny weather give a mutation?',
      a: '<p>No mutation is documented for Sunny weather. The 8 weather mutations come from Fog, Rain, Snowstorm, Sandstorm, Storm, and Starfall.</p>'
    },
    {
      q: 'How often does each weather event happen?',
      a: '<p>Weather event frequency, duration, and mutation probability are not documented in the dataset. Only the weather-to-mutation mapping and multipliers are listed here.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Weather & Mutations',
    heroBadge: 'Weather Database',
    heroIntro: 'All 7 documented weather types, the mutations they trigger, and the verification status of every mapping.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: tableHtml + detailsSection,
    methodology: howItWorks + methodology,
    verification,
    faq: faqSection(faqItems, 'Weather FAQ'),
    related: relatedPages(ctx, [
      { href: '/mutations/', title: 'Mutation Database', description: `All ${data.mutations.length} mutations with multipliers, triggers, and combinations.` },
      { href: '/guides/mutation-stacking/', title: 'Mutation Stacking Guide', description: 'How multiple mutations combine and what is unverified.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Apply weather mutations to any plant and see each factor.' },
      { href: '/plants/', title: 'Plant Database', description: `Base values and base weights of all ${data.plants.length} plants.` },
      { href: '/best-crops/', title: 'Best Crops', description: 'Best crops under mutation conditions.' },
      { href: '/data/verification/', title: 'Verification Status', description: 'Pending tests for weather and mutation data.' }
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
  output: 'weather/index.html',
  group: 'pages',
  render
};
