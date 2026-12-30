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
const { formatDate, dataCoverage } = require('../lib/data');

const ROUTE = '/guides/mutation-stacking/';
const TITLE = 'Garden Horizons Mutation Stacking Rules – Additive vs Multiplicative (Unverified)';
const META_DESCRIPTION = 'How do mutations stack in Garden Horizons? Compare additive and multiplicative stacking with a worked example, combination rules, incompatible mutations, and the current unverified/conflicting status.';

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const stackingRule = data.stackingRules;
  const foggy = data.mutations.find((m) => m.id === 'foggy');
  const soaked = data.mutations.find((m) => m.id === 'soaked');
  const carrot = data.plants.find((p) => p.id === 'carrot');
  const carrotRipened = carrot.base_value * 2;
  const singleFoggy = Math.round(carrotRipened * foggy.multiplier);
  const singleSoaked = Math.round(carrotRipened * soaked.multiplier);
  const additiveValue = Math.round(carrotRipened * (foggy.multiplier + soaked.multiplier));
  const multiplicativeValue = Math.round(carrotRipened * foggy.multiplier * soaked.multiplier);
  const combos = data.mutationCombinations.filter((c) => c.type === 'combine');
  const incompatible = data.mutationCombinations.filter((c) => c.type === 'incompatible');
  const weatherMutations = data.mutations.filter((m) => m.mutation_type === 'weather');

  const directAnswer = directAnswerHtml([
    'Mutation stacking in Garden Horizons is not verified in-game. Community sources conflict: some describe additive stacking (adding the multipliers of extra mutations) and others describe multiplicative stacking (multiplying the multipliers together).',
    'The GardenHorizons.org calculator uses additive stacking only as an explicitly unverified assumption and labels every multi-mutation result Unverified/Conflicting. Single mutations apply their own multiplier directly.'
  ]);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Stacking rule status', statusBadge('conflicting')],
      ['Calculator assumption', `Additive stacking for two or more mutations (${escapeHtml(stackingRule.calculation_basis)})`],
      ['Single mutation behavior', 'Uses the mutation\'s own multiplier directly (Community Reported)'],
      ['Tested combinations', `${coverage.combinations.tested} of ${coverage.combinations.total} documented combinations`],
      ['Incompatible pairs', String(incompatible.length)],
      ['Combination mutations documented', String(combos.length)],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification date', escapeHtml(formatDate(data.meta.last_verification))],
      ['Data status', statusBadge('community_reported')]
    ])
  );

  const exampleSection = section(
    'worked-example',
    'Additive vs Multiplicative: Worked Example',
    `<p>Example plant: <strong>${escapeHtml(carrot.name)}</strong> at Ripened (base value ${escapeHtml(carrot.base_value)} × 2.0 = ${escapeHtml(carrotRipened)} coins), base weight, no color variant. Mutations applied: <strong>${escapeHtml(foggy.name)} ×${escapeHtml(foggy.multiplier)}</strong> and <strong>${escapeHtml(soaked.name)} ×${escapeHtml(soaked.multiplier)}</strong>.</p>
        <div class="example-grid">
            <div class="example-card"><h4>Only ${escapeHtml(foggy.name)}</h4><p>Formula: ${escapeHtml(carrotRipened)} × ${escapeHtml(foggy.multiplier)}</p><p>Result: <strong>${escapeHtml(singleFoggy)} coins</strong></p><p>Basis: single mutation multiplier</p></div>
            <div class="example-card"><h4>Only ${escapeHtml(soaked.name)}</h4><p>Formula: ${escapeHtml(carrotRipened)} × ${escapeHtml(soaked.multiplier)}</p><p>Result: <strong>${escapeHtml(singleSoaked)} coins</strong></p><p>Basis: single mutation multiplier</p></div>
            <div class="example-card"><h4>Additive (calculator assumption)</h4><p>Formula: ${escapeHtml(carrotRipened)} × (${escapeHtml(foggy.multiplier)} + ${escapeHtml(soaked.multiplier)})</p><p>Result: <strong>${escapeHtml(additiveValue)} coins</strong></p><p>Status: ${statusBadge('conflicting')} unverified assumption</p></div>
            <div class="example-card"><h4>Multiplicative (alternative)</h4><p>Formula: ${escapeHtml(carrotRipened)} × ${escapeHtml(foggy.multiplier)} × ${escapeHtml(soaked.multiplier)}</p><p>Result: <strong>${escapeHtml(multiplicativeValue)} coins</strong></p><p>Status: ${statusBadge('conflicting')} not used by the calculator</p></div>
        </div>
        <p class="coverage-note">Both multi-mutation results are shown to make the conflict visible. Neither is presented as the correct in-game value: test <code>test-005</code> on the <a href="/data/verification/#records">Verification Status page</a> will determine which rule the game uses once an in-game sale with two mutations is recorded.</p>`
  );

  const rulesSection = section(
    'stacking-rules',
    'Mutation Stacking Rules',
    `<p>${escapeHtml(stackingRule.rule)}</p>
        <p>Notes: ${escapeHtml((stackingRule.notes || []).join(' '))}</p>
        ${dataTable({
          columns: ['Rule', 'Current Value', 'Status', 'Source'],
          rows: [
            ['Single mutation', 'Apply the mutation\'s own multiplier once', { html: statusBadge('community_reported') }, 'data/mutations.json'],
            ['Two or more mutations', 'Additive assumption: sum the multipliers, then multiply the crop value once', { html: statusBadge('conflicting') }, 'data/stacking-rules.json'],
            ['Incompatible mutations', 'Rejected with an error; no value is calculated', { html: statusBadge('community_reported') }, 'data/mutation-combinations.json'],
            ['Combination mutations', 'Listed as standalone mutations with their own multiplier when the required weather mutations are present', { html: statusBadge('community_reported') }, 'data/mutation-combinations.json'],
            ['Admin mutations', 'Not naturally obtainable; listed separately from weather and combination mutations', { html: statusBadge('community_reported') }, 'data/mutations.json'],
            ['Game version', 'Not recorded', '—', 'data/meta.json'],
            ['Verification date', 'Not recorded', '—', 'data/meta.json'],
            ['Test result', `${coverage.combinations.tested} of ${coverage.combinations.total} combinations tested`, '—', 'data/verification-records.json']
          ]
        })}`
  );

  const individualSection = section(
    'individual-mutations',
    'Individual Mutation Multipliers',
    dataTable({
      caption: 'Weather mutation multipliers used as the inputs for stacking comparisons',
      columns: ['Mutation', 'Multiplier', 'Weather', 'Naturally Obtainable', 'Verification Status'],
      rows: weatherMutations.map((m) => [
        { html: `<a href="/mutations/#mutation-${escapeHtml(m.id)}">${escapeHtml(m.name)}</a>` },
        `×${escapeHtml(m.multiplier)}`,
        escapeHtml(m.source_weather || '—'),
        'Yes (reported)',
        { html: statusBadge(m.verification_status) }
      ])
    }) + `<p class="coverage-note">Combination mutations (${combos.map((c) => `<a href="/mutations/#mutation-${escapeHtml(c.result_mutation_id)}">${escapeHtml(c.id)}</a>`).join(', ')}) and admin mutations are listed in the <a href="/mutations/">Mutation Database</a>.</p>`
  );

  const combosSection = section(
    'tested-combinations',
    'Tested Combinations &amp; Combination Conditions',
    dataTable({
      caption: 'Documented combinations and their test status',
      columns: ['Combination', 'Inputs Required', 'Result', 'Tested', 'Game Version', 'Test Result', 'Status'],
      rows: combos.map((combo) => {
        const result = data.mutations.find((m) => m.id === combo.result_mutation_id);
        const inputs = [
          ...(combo.inputs || []).map((id) => {
            const m = data.mutations.find((x) => x.id === id);
            return m ? `${m.name} ×${m.multiplier}` : id;
          }),
          ...(combo.requires_one_of && combo.requires_one_of.length
            ? [`one of: ${combo.requires_one_of.map((id) => {
              const m = data.mutations.find((x) => x.id === id);
              return m ? `${m.name} ×${m.multiplier}` : id;
            }).join(', ')}`]
            : [])
        ].join(' + ');
        return [
          escapeHtml(combo.id),
          escapeHtml(inputs),
          result ? `${escapeHtml(result.name)} ×${escapeHtml(result.multiplier)}` : '—',
          combo.tested ? 'Yes' : 'No',
          escapeHtml(combo.game_version || 'Not recorded'),
          escapeHtml(combo.stacking_result || 'Not recorded'),
          { html: statusBadge(combo.verification_status) }
        ];
      })
    }) + `<p class="coverage-note">No combination has been tested in-game yet. Combination conditions describe which mutations produce a combo mutation; they do not by themselves prove how two generic mutations stack. Pending tests: <code>test-005</code> (stacking) and <code>test-006</code> (combo mutation).</p>`
  );

  const incompatibleSection = section(
    'incompatible-mutations',
    'Incompatible Mutations',
    dataTable({
      columns: ['Incompatible Pair', 'Mutations', 'Tested', 'Status', 'Behavior in Calculator'],
      rows: incompatible.map((combo) => [
        escapeHtml(combo.id),
        escapeHtml(combo.inputs.map((id) => {
          const m = data.mutations.find((x) => x.id === id);
          return m ? `${m.name} ×${m.multiplier}` : id;
        }).join(' + ')),
        combo.tested ? 'Yes' : 'No',
        { html: statusBadge(combo.verification_status) },
        'Blocked — selecting both shows an incompatible mutations error and no value is calculated'
      ])
    })
  );

  const weatherSection = section(
    'weather-rules',
    'Weather &amp; Trigger Rules',
    dataTable({
      columns: ['Weather', 'Mutations Applied', 'Growth Effect', 'Verification Status'],
      rows: data.weather.map((w) => [
        { html: `<a href="/weather/#weather-${escapeHtml(w.id)}">${escapeHtml(w.emoji || '')} ${escapeHtml(w.name)}</a>` },
        w.mutations.length
          ? w.mutations.map((id) => {
            const m = data.mutations.find((x) => x.id === id);
            return m ? `${escapeHtml(m.name)} ×${escapeHtml(m.multiplier)}` : escapeHtml(id);
          }).join(', ')
          : 'None documented',
        escapeHtml(w.growth_effect || 'Not recorded'),
        { html: statusBadge(w.verification_status) }
      ])
    }) + `<p class="coverage-note">Weather-to-mutation mappings and growth effects are Community Reported; see the <a href="/weather/">Weather Database</a>.</p>`
  );

  const calcSection = section(
    'calculator-usage',
    'How to Use the Calculator for Multiple Mutations',
    `<ol class="answer-steps">
            <li>Open the <a href="/calculator/">Crop Value Calculator</a> and select a plant, weight, growth stage, and color variant.</li>
            <li>Select one mutation: the result uses that mutation's multiplier directly, with a Community Reported estimate badge.</li>
            <li>Select a second compatible mutation: the result switches to the additive assumption, shows the calculation <code>A + B = total</code>, and displays an Unverified/Conflicting badge and warning.</li>
            <li>Try to select an incompatible pair (soaked + flooded or chilled + snowy): the calculator rejects the pair and shows an error instead of a number.</li>
            <li>The <a href="/calculator/#formula">Methodology</a> section documents every factor and its verification status.</li>
        </ol>`
  );

  const methodology = section(
    'methodology',
    'Methodology &amp; Limitations',
    `<ul class="answer-list">
            <li>Stacking behavior is not confirmed by the game developers or by in-game testing. Community sources disagree, so the rule is marked <strong>Conflicting</strong> in <code>data/stacking-rules.json</code>.</li>
            <li>The calculator never hides the assumption: multi-mutation results carry an Unverified/Conflicting badge, a warning, and the exact additive formula used.</li>
            <li>Combination mutations and incompatible pairs come from the legacy calculator data and are Community Reported.</li>
            <li>Once a real in-game test is recorded with <code>node scripts/verify-data.js complete</code>, the stacking rule, calculator behavior, and this page will be updated together from the same data files.</li>
        </ul>`
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki', 'in-game-test'],
    testMethod: 'No in-game stacking test has been recorded yet. The additive assumption is derived from the legacy calculator behavior, not from an in-game measurement.',
    evidence: 'Pending tests test-005 (two-mutation stacking) and test-006 (combination mutation) are listed on the Verification Status page.',
    knownExceptions: 'Stacking is conflicting/unverified; combination conditions are untested; incompatible pairs are community-reported; admin mutations are excluded from natural stacking.'
  });

  const faqItems = [
    {
      q: 'How do mutations stack in Garden Horizons?',
      a: '<p>It is not verified yet. Community sources conflict between additive stacking (summing multipliers) and multiplicative stacking (multiplying multipliers). The calculator uses additive as an unverified assumption and labels multi-mutation results Unverified/Conflicting.</p>'
    },
    {
      q: 'Are mutations additive or multiplicative in Garden Horizons?',
      a: `<p>Both are reported by different community sources, with no in-game evidence recorded. On a Ripened Carrot (${carrotRipened} coins), Foggy (${foggy.multiplier}) plus Soaked (${soaked.multiplier}) gives ${additiveValue} coins additively and ${multiplicativeValue} coins multiplicatively. Test-005 is pending.</p>`
    },
    {
      q: 'Which mutations cannot be combined?',
      a: '<p>Soaked with Flooded, and Chilled with Snowy. Both pairs are documented as incompatible, and the calculator blocks them with an error.</p>'
    },
    {
      q: 'What do Mossy, Muddy, and Frostbit require?',
      a: '<p>Mossy requires Foggy + Chilled; Muddy requires Sandy plus Flooded or Soaked; Frostbit requires Soaked + Snowy. They are separate combination mutations with their own multipliers (×3.5, ×5, ×3.5), not evidence of how generic mutations stack.</p>'
    },
    {
      q: 'How does the calculator show stacking results?',
      a: '<p>With one mutation, the result shows a Community Reported estimate. With two or more compatible mutations, the result shows the additive calculation and an Unverified/Conflicting badge with a warning. Incompatible pairs show an error and no value.</p>'
    },
    {
      q: 'What is needed to mark stacking as Verified?',
      a: '<p>An in-game screenshot or recording of a crop with two known mutations showing its sell value, recorded with game version, expected additive/multiplicative values, and tester details via the verification CLI. Until then, status remains Conflicting.</p>'
    }
  ];

  const mainHtml = answerPage({
    h1: 'How Mutations Stack in Garden Horizons',
    heroBadge: 'Mutation Stacking Guide',
    heroIntro: 'Single mutation multipliers, additive vs multiplicative stacking, combination rules, incompatible pairs, and the calculator assumption.',
    directAnswer,
    keyFacts,
    tool: dataCoveragePanel(data),
    howItWorks: exampleSection + rulesSection + individualSection + combosSection,
    methodology: incompatibleSection + weatherSection + calcSection + methodology,
    verification,
    faq: faqSection(faqItems, 'Mutation Stacking FAQ'),
    related: relatedPages(ctx, [
      { href: '/mutations/', title: 'Mutation Database', description: `All ${data.mutations.length} mutations with multipliers, triggers, and sources.` },
      { href: '/calculator/', title: 'Crop Value Calculator', description: 'Test single and stacked mutations with clear verification labels.' },
      { href: '/weather/', title: 'Weather Database', description: 'Which weather gives which mutation.' },
      { href: '/best-crops/', title: 'Best Crops', description: 'Best crops under mutation conditions.' },
      { href: '/data/verification/', title: 'Verification Status', description: 'Pending stacking tests and evidence rules.' },
      { href: '/data/changelog/', title: 'Data Changelog', description: 'Track changes to stacking rules.' }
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
  output: 'guides/mutation-stacking/index.html',
  group: 'guides',
  render
};
