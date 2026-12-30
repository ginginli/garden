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

const ROUTE = '/mutations/';
const TITLE = 'Garden Horizons Mutations – All Multipliers, Triggers, Combinations & Admin Mutations';

const TYPE_LABELS = { weather: 'Weather', combo: 'Combination', admin: 'Admin' };

function mutationName(data, id) {
  const mutation = data.mutations.find((m) => m.id === id);
  return mutation ? `${mutation.name} (×${mutation.multiplier})` : id;
}

function acquisitionText(data, mutation) {
  if (mutation.mutation_type === 'weather') {
    const weather = data.weather.find((w) => w.id === mutation.source_weather);
    return `Weather: ${weather ? weather.name : mutation.source_weather || 'Not documented'}`;
  }
  if (mutation.mutation_type === 'combo') {
    return `Combination: ${mutation.trigger}`;
  }
  return 'Admin-applied';
}

function comboInputsText(data, combo) {
  const inputs = (combo.inputs || []).map((id) => mutationName(data, id));
  if (combo.requires_one_of && combo.requires_one_of.length > 0) {
    inputs.push(`one of: ${combo.requires_one_of.map((id) => mutationName(data, id)).join(', ')}`);
  }
  return inputs.join(' + ');
}

function renderMutationCard(ctx, mutation) {
  const data = ctx.data;
  const sources = sourceMap(data);
  const sourceNames = (mutation.source_ids || [])
    .map((id) => (sources[id] ? sources[id].name : id))
    .join(', ') || 'Not recorded';
  const isAdmin = mutation.mutation_type === 'admin';
  const rows = [
    ['Multiplier', `×${escapeHtml(mutation.multiplier)}`],
    ['Mutation Type', escapeHtml(TYPE_LABELS[mutation.mutation_type] || mutation.mutation_type)],
    ['Source Weather', mutation.source_weather ? escapeHtml(mutation.source_weather) : '—'],
    ['Trigger / Acquisition', escapeHtml(mutation.trigger || 'Not documented')],
    ['Admin Mutation', isAdmin ? 'Yes — admin-applied, not naturally obtainable' : 'No'],
    ['Event Mutation', 'Not documented — no event-tagged mutation exists in the dataset'],
    ['Naturally Obtainable', isAdmin ? 'No' : 'Yes — reported method, not yet verified in-game'],
    ['Combination Condition', mutation.requires || mutation.requires_one_of
      ? `${escapeHtml((mutation.requires || []).map((id) => mutationName(data, id)).join(' + ') || '—')}${mutation.requires_one_of && mutation.requires_one_of.length ? ` + one of: ${escapeHtml(mutation.requires_one_of.map((id) => mutationName(data, id)).join(', '))}` : ''}`
      : 'None documented'],
    ['Incompatible Mutations', (mutation.incompatible_mutations || []).length
      ? escapeHtml(mutation.incompatible_mutations.map((id) => mutationName(data, id)).join(', '))
      : 'None documented'],
    ['Stacking Rule', escapeHtml(mutation.stacking_rule || 'unknown')],
    ['Game Version', escapeHtml(mutation.game_version || 'Not recorded')],
    ['Last Verified', escapeHtml(formatDate(mutation.last_verified))],
    ['Verification Status', statusBadge(mutation.verification_status)],
    ['Source', escapeHtml(sourceNames)]
  ];
  const notes = (mutation.notes || []).map((note) => `<li>${escapeHtml(note)}</li>`).join('');
  return `<article class="plant-card" id="mutation-${escapeHtml(mutation.id)}">
            <h3>${mutation.emoji ? escapeHtml(mutation.emoji) + ' ' : ''}${escapeHtml(mutation.name)}</h3>
            ${keyFactsTable(rows)}
            ${notes ? `<ul class="answer-list plant-notes">${notes}</ul>` : ''}
            <p class="plant-actions">
                <a class="btn btn-primary" href="/calculator/#calculator">Use in Calculator</a>
                <a href="/guides/mutation-stacking/">Stacking rules</a>
                <a href="/data/verification/#records">Verification records</a>
            </p>
        </article>`;
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const mutations = data.mutations;
  const META_DESCRIPTION = `Complete Garden Horizons mutation list: weather mutation multipliers, combination mutations, incompatible pairs, admin mutations, triggers, and verification status for all ${mutations.length} documented mutations.`;
  const weatherMutations = mutations.filter((m) => m.mutation_type === 'weather');
  const comboMutations = mutations.filter((m) => m.mutation_type === 'combo');
  const adminMutations = mutations.filter((m) => m.mutation_type === 'admin');
  const combos = data.mutationCombinations.filter((c) => c.type === 'combine');
  const incompatible = data.mutationCombinations.filter((c) => c.type === 'incompatible');
  const weatherNames = weatherMutations.map((m) => `${m.name} ×${m.multiplier}`).join(', ');
  const adminNames = adminMutations.map((m) => `${m.name} ×${m.multiplier}`).join(', ');

  const directAnswer = directAnswerHtml([
    `Garden Horizons has ${mutations.length} mutations documented in the GardenHorizons.org Mutation Database: ${weatherMutations.length} weather mutations (${weatherNames}), ${comboMutations.length} combination mutations (${comboMutations.map((m) => `${m.name} ×${m.multiplier}`).join(', ')}), and ${adminMutations.length} admin mutations (${adminNames}).`,
    'All multipliers, triggers, combinations, and incompatible pairs below are Community Reported from the Fandom Wiki and not verified in-game; stacking two mutations is flagged Conflicting.'
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Total mutations documented', String(mutations.length)],
      ['Weather mutations', String(weatherMutations.length)],
      ['Combination mutations', String(comboMutations.length)],
      ['Admin mutations', String(adminMutations.length)],
      ['Documented combination rules', `${combos.length} combine, ${incompatible.length} incompatible`],
      ['Tested combinations', `${coverage.combinations.tested} of ${coverage.combinations.total} (all pending)`],
      ['Mutation stacking rule', statusBadge('conflicting')],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')]
    ])
  );

  const multiplierRows = mutations.map((m) => [
    { html: `<a href="#mutation-${escapeHtml(m.id)}">${m.emoji ? escapeHtml(m.emoji) + ' ' : ''}${escapeHtml(m.name)}</a>` },
    `×${escapeHtml(m.multiplier)}`,
    escapeHtml(TYPE_LABELS[m.mutation_type] || m.mutation_type),
    escapeHtml(acquisitionText(data, m)),
    escapeHtml(m.trigger || 'Not documented'),
    m.mutation_type === 'admin' ? 'No (admin-applied)' : 'Yes (reported)',
    (m.incompatible_mutations || []).length
      ? escapeHtml(m.incompatible_mutations.map((id) => mutationName(data, id)).join(', '))
      : 'None documented',
    { html: statusBadge(m.verification_status) }
  ]);

  const multiplierSection = section(
    'mutation-list',
    'All Mutation Multipliers',
    dataTable({
      caption: `All ${mutations.length} documented Garden Horizons mutations. Click a mutation name to open its details below.`,
      columns: ['Mutation', 'Multiplier', 'Type', 'How It Is Obtained', 'Trigger', 'Naturally Obtainable', 'Incompatible With', 'Verification Status'],
      rows: multiplierRows
    }) + `<p class="coverage-note">Multipliers multiply crop sell value directly when applied to a crop. Combining two mutations is not confirmed; see the <a href="/guides/mutation-stacking/">Mutation Stacking Guide</a>.</p>`
  );

  const comboSection = section(
    'combinations',
    'Combination Mutations',
    dataTable({
      caption: 'Documented combination rules from data/mutation-combinations.json',
      columns: ['Result Mutation', 'Multiplier', 'Inputs', 'Stacking Result', 'Tested', 'Verification Status', 'Notes'],
      rows: combos.map((combo) => {
        const result = data.mutations.find((m) => m.id === combo.result_mutation_id);
        return [
          result ? { html: `<a href="#mutation-${escapeHtml(result.id)}">${escapeHtml(result.name)}</a>` } : combo.result_mutation_id,
          result ? `×${escapeHtml(result.multiplier)}` : '—',
          escapeHtml(comboInputsText(data, combo)),
          escapeHtml(combo.stacking_result || 'Not recorded'),
          combo.tested ? 'Yes' : 'No',
          { html: statusBadge(combo.verification_status) },
          escapeHtml((combo.notes || []).join(' '))
        ];
      })
    }) + `<p class="coverage-note">Combination rules describe which weather mutations must be present to produce a combo mutation. They are legacy community-reported rules and have not been tested in-game.</p>`
  );

  const incompatibleSection = section(
    'incompatible',
    'Incompatible Mutations',
    dataTable({
      caption: 'Mutation pairs that cannot appear on the same crop',
      columns: ['Pair', 'Mutations', 'Tested', 'Verification Status', 'Notes'],
      rows: incompatible.map((combo) => [
        escapeHtml(combo.id),
        escapeHtml(combo.inputs.map((id) => mutationName(data, id)).join(' + ')),
        combo.tested ? 'Yes' : 'No',
        { html: statusBadge(combo.verification_status) },
        escapeHtml((combo.notes || []).join(' '))
      ])
    }) + `<p class="coverage-note">The <a href="/calculator/">Calculator</a> rejects these pairs and shows an error instead of calculating a value.</p>`
  );

  const detailsSection = section(
    'mutation-details',
    'Mutation Details',
    `<p>Each card links to a stable anchor on this page (<code>/mutations/#mutation-&lt;id&gt;</code>), so every mutation can be referenced directly without creating thin single-number pages.</p>
        <div class="plant-grid">
        ${mutations.map((mutation) => renderMutationCard(ctx, mutation)).join('\n        ')}
        </div>`
  );

  const adminSection = section(
    'admin-mutations',
    'Admin &amp; Event Mutations',
    `<p>Admin mutations are applied by game admins and are not part of normal farming:</p>
        <ul class="answer-list">
            ${adminMutations.map((m) => `<li><strong>${escapeHtml(m.name)}</strong> — ×${escapeHtml(m.multiplier)}: ${escapeHtml(m.trigger || 'Admin-applied')}. ${escapeHtml((m.notes || []).join(' '))}</li>`).join('\n            ')}
        </ul>
        <p>No mutation in the dataset is tagged as an event-exclusive mutation. Weather-triggered mutations (including ${weatherMutations.map((m) => escapeHtml(m.name)).join(', ')}) come from in-game weather events and are listed in the <a href="/weather/">Weather Database</a>.</p>`
  );

  const howItWorks = section(
    'how-mutations-work',
    'How Mutations Apply to Crop Value',
    `<ol class="answer-steps">
            <li>A single mutation multiplies the crop's calculated value by its multiplier. Example via the <a href="/calculator/">Calculator</a>: an Onion at Ripened sells for 440 coins; with Foggy (×1.25) it becomes 550 coins.</li>
            <li>Multiple mutations on the same crop use an unverified additive assumption in the calculator because community sources disagree between additive and multiplicative stacking. Multi-mutation results are labelled Conflicting/Unverified.</li>
            <li>Incompatible pairs are blocked: ${incompatible.map((c) => `<code>${escapeHtml(c.id)}</code>`).join(' and ')}.</li>
            <li>Combination mutations (${comboMutations.map((m) => escapeHtml(m.name)).join(', ')}) require specific weather mutations to be present and are listed as standalone mutations with their own multipliers.</li>
            <li>Verification status is shown for every mutation. None is Verified until an in-game test with evidence is recorded via <code>scripts/verify-data.js</code>.</li>
        </ol>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>All tables are generated by <code>node scripts/build.js</code> from <code>data/mutations.json</code> and <code>data/mutation-combinations.json</code>.</li>
            <li>${coverage.mutations.verified} of ${coverage.mutations.total} mutation entries are Verified; all ${coverage.mutations.communityReported} are Community Reported from the Fandom Wiki.</li>
            <li>Stacking behavior is marked Conflicting and is governed by <code>data/stacking-rules.json</code>.</li>
            <li>Tested combinations: ${coverage.combinations.tested} of ${coverage.combinations.total}. Pending tests are listed on the <a href="/data/verification/#records">Verification Status page</a>.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'No mutation has been tested in-game yet. Multipliers, triggers, and combination rules were migrated from the legacy calculator data whose source is the Fandom Wiki.',
    evidence: 'Pending tests test-004 (single mutation), test-005 (stacking), and test-006 (combo mutation) are listed in the verification records.',
    knownExceptions: 'Stacking is unverified and conflicting; no event-tagged mutation exists in the dataset; admin mutations are not naturally obtainable.'
  });

  const faqItems = [
    {
      q: 'What are all Garden Horizons mutations and their multipliers?',
      a: `<p>There are ${mutations.length} documented mutations: weather mutations ${weatherMutations.map((m) => `${m.name} ×${m.multiplier}`).join(', ')}; combination mutations ${comboMutations.map((m) => `${m.name} ×${m.multiplier}`).join(', ')}; and admin mutations ${adminMutations.map((m) => `${m.name} ×${m.multiplier}`).join(', ')}. All are Community Reported, not Verified.</p>`
    },
    {
      q: 'Which Garden Horizons mutation gives the highest multiplier?',
      a: '<p>Among weather mutations, Starstruck gives ×6.5 from Starfall weather. Among admin mutations, Salad and Banned give ×20, but admin mutations are applied by admins and are not naturally obtainable.</p>'
    },
    {
      q: 'Which mutations cannot be combined?',
      a: '<p>Two incompatible pairs are documented: Soaked and Flooded (both from Rain), and Chilled and Snowy (both from Snowstorm). The calculator blocks both pairs.</p>'
    },
    {
      q: 'How do combinations like Mossy, Muddy, and Frostbit work?',
      a: '<p>Combination mutations require specific weather mutations: Mossy needs Foggy + Chilled, Muddy needs Sandy + (Flooded or Soaked), and Frostbit needs Soaked + Snowy. Each has its own multiplier (×3.5, ×5, ×3.5). These rules are Community Reported and untested.</p>'
    },
    {
      q: 'Are admin mutations like Salad and Banned naturally obtainable?',
      a: '<p>No. Tidal, Galactic, Nova, Meteoric, Salad, and Banned are marked as admin-applied mutations in the dataset. They are listed for completeness and should not be treated as farming goals.</p>'
    },
    {
      q: 'How do two mutations stack on one crop?',
      a: '<p>Stacking is currently Conflicting: community sources disagree between additive and multiplicative stacking. The calculator adds multipliers as an unverified assumption and labels the result Unverified/Conflicting. See the <a href="/guides/mutation-stacking/">Mutation Stacking Guide</a>.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'Garden Horizons Mutations List & Multipliers',
    heroBadge: 'Mutation Database',
    heroIntro: `All ${mutations.length} documented mutations with multipliers, triggers, combinations, incompatible pairs, and verification status.`,
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: multiplierSection + comboSection + incompatibleSection + detailsSection,
    methodology: adminSection + howItWorks + methodology,
    verification,
    faq: faqSection(faqItems, 'Mutation Database FAQ'),
    related: relatedPages(ctx, [
      { href: '/guides/mutation-stacking/', title: 'Mutation Stacking Guide', description: 'How multiple mutations combine, with worked examples.' },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Apply mutations, ripeness, variants, and weight to any plant.' },
      { href: '/weather/', title: 'Weather Database', description: 'Which weather gives which mutation.' },
      { href: '/plants/', title: 'Plant Database', description: `Base values and weights of all ${data.plants.length} plants.` },
      { href: '/best-crops/', title: 'Best Crops', description: 'Best crops under mutation conditions.' },
      { href: '/data/verification/', title: 'Verification Status', description: 'Which data points still need in-game tests.' }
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
  output: 'mutations/index.html',
  group: 'pages',
  render
};
