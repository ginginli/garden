'use strict';

const { renderDocument, webPageJsonLd, BASE_URL } = require('../lib/html');
const { escapeHtml } = require('../lib/html');
const {
  statusBadge,
  section,
  directAnswerHtml,
  keyFactsTable,
  faqSection,
  faqSchema,
  sourcesVerification,
  dataCoveragePanel,
  relatedPages,
  dataChangelogSection,
  answerPage
} = require('../lib/components');
const { dataCoverage, formatDate } = require('../lib/data');

const ROUTE = '/calculator/';
const TITLE = 'Garden Horizons Crop Value Calculator – Plants, Weight & Mutations';
const META_DESCRIPTION = 'Calculate Garden Horizons crop selling values with plant, weight, ripeness, color variants, and mutations. Explore the formula, compare crop values, and check verified game data.';

const DIRECT_ANSWER = [
  "The Garden Horizons Crop Value Calculator estimates crop selling value using the plant's base value, crop weight, ripeness, color variant, and applicable mutations.",
  'Select a plant, enter its weight, choose its growth stage and variant, and apply supported mutations to view the estimated selling value.',
  'This page also documents the calculation formula, data coverage, verification status, and known exceptions.'
];

const FACTORS = [
  {
    key: 'plant',
    label: 'Plant',
    formula: 'Selected plant from the Plant Database',
    source: '/data/plants.json',
    explanation: 'The selected plant determines the base value and base weight used by the formula. Plant values come from a single data source shared with the Plant Database and Mutation Database.'
  },
  {
    key: 'base_value',
    label: 'Base Value',
    formula: 'plant.base_value (in Shillings)',
    source: '/data/plants.json',
    explanation: 'The base selling value of the selected plant before ripeness, color variant, mutation, or weight adjustments. Every base value is currently Community Reported from the Fandom Wiki.'
  },
  {
    key: 'weight',
    label: 'Weight',
    formula: 'Selected crop weight in kg',
    source: '/data/plants.json (base_weight)',
    explanation: 'The weight of the harvested crop. The slider defaults to the plant base weight and can be adjusted in 0.01 kg steps; the weight factor compares it with the plant base weight.'
  },
  {
    key: 'weight_factor',
    label: 'Weight Factor',
    formula: '(weight ÷ base_weight)²',
    source: 'Calculation methodology on this page',
    explanation: 'The squared ratio between the selected weight and the plant base weight. At base weight the factor is 1; at twice the base weight it is 4. This formula is Community Reported and has not been verified in-game (test-001 pending).'
  },
  {
    key: 'ripeness',
    label: 'Ripeness Factor',
    formula: 'Unripe ×1.0 · Ripened ×2.0 · Lush ×3.0',
    source: '/data/growth-stages.json',
    explanation: 'The selected growth stage (or slider value between 1.0 and 3.0). Stage multipliers are Community Reported from the Fandom Wiki and have not been verified in-game (test-002 pending).'
  },
  {
    key: 'variant',
    label: 'Color Variant Factor',
    formula: 'None ×1.0 · Silver ×2.0 · Gold ×5.0',
    source: '/data/color-variants.json',
    explanation: 'The color variant multiplier for the selected crop. Variant multipliers are Community Reported from the Fandom Wiki and have not been verified in-game (test-003 pending).'
  },
  {
    key: 'mutation',
    label: 'Mutation Calculation',
    formula: '0 mutations ×1 · 1 mutation ×multiplier · 2+ mutations: sum of multipliers (unverified assumption)',
    source: '/data/mutations.json and /data/stacking-rules.json',
    explanation: 'A single mutation applies its own multiplier directly. For two or more mutations the calculator adds the multipliers together, which is an unverified assumption: community sources conflict on additive versus multiplicative stacking (test-005 pending). Results with multiple mutations are labelled Unverified.'
  },
  {
    key: 'final_value',
    label: 'Final Sell Value',
    formula: 'round(base_value × ripeness × variant × mutation × weight_factor)',
    source: 'Calculation methodology on this page',
    explanation: 'All factors are multiplied in the order listed and the final value is rounded with Math.round. Values are estimates; no formula component has been verified in-game yet.'
  }
];

function factorTable() {
  const rows = FACTORS.map((factor) => [
    factor.label,
    factor.formula,
    factor.source,
    statusBadge('community_reported')
  ]);
  return `<div class="table-scroll">
            <table class="data-table">
                <thead><tr><th scope="col">Factor</th><th scope="col">Formula / Values</th><th scope="col">Data Source</th><th scope="col">Status</th></tr></thead>
                <tbody>
                ${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('\n                ')}
                </tbody>
            </table>
        </div>`;
}

function calculatorToolHtml() {
  return `<section id="calculator" class="calculator-section">
        <div class="container">
            <div class="calculator-grid">
                <div class="calculator-panel">
                    <div class="panel-section">
                        <h3>🌱 Select Plant</h3>
                        <div class="plant-search-container">
                            <input type="text" id="plantSearch" class="plant-search-input" placeholder="Search plants..." autocomplete="off">
                            <div id="plantSearchResults" class="plant-search-results" style="display: none;"></div>
                        </div>
                        <div id="plantList" class="plant-list"></div>
                    </div>

                    <div class="panel-section">
                        <div class="weight-header">
                            <h3>⚖️ Crop Weight</h3>
                            <div class="weight-display">
                                <span id="weightValue">1.00</span> kg <span class="weight-base-label">(base)</span>
                            </div>
                        </div>
                        <div class="weight-slider-container">
                            <input type="range" id="weightSlider" class="weight-slider" min="0.01" max="10" step="0.01" value="1">
                        </div>
                    </div>

                    <div class="panel-section">
                        <h3>⚡ Mutations <span class="mutation-count">(0 selected · ×1.0)</span></h3>
                        <div id="mutationMessage" class="mutation-message" style="display: none;"></div>
                        <div id="mutationList" class="mutation-list"></div>
                    </div>
                </div>

                <div class="calculator-panel results-panel">
                    <div class="result-header">
                        <h3>📊 Result</h3>
                        <button id="clearBtn" class="btn-clear" type="button">Clear All</button>
                    </div>

                    <div id="resultContent" class="result-content">
                        <div class="result-placeholder">
                            <span class="placeholder-icon">🌱</span>
                            <p>Select a plant to start calculating</p>
                        </div>
                    </div>

                    <div id="resultDetails" style="display: none;">
                        <div class="result-plant-display">
                            <img id="resultPlantImage" class="result-plant-image" src="" alt="Plant">
                            <div class="result-plant-name" id="resultPlantName">Plant Name</div>
                        </div>

                        <div class="result-card main-result">
                            <div class="result-main-value">
                                <span class="result-label">Estimated Sell Value</span>
                                <span class="result-value" id="resultSellPrice">0</span>
                            </div>
                        </div>

                        <div class="result-status" id="resultStatus"></div>
                        <div class="result-warnings" id="resultWarnings" style="display: none;"></div>

                        <div class="panel-section">
                            <h3>🌿 Ripeness Stage</h3>
                            <div class="stage-buttons">
                                <button class="stage-btn" data-stage="unripe" type="button">
                                    <span class="stage-emoji">🌱</span>
                                    <span class="stage-name">Unripe</span>
                                    <span class="stage-mult">×1.0</span>
                                </button>
                                <button class="stage-btn active" data-stage="ripened" type="button">
                                    <span class="stage-emoji">🌿</span>
                                    <span class="stage-name">Ripened</span>
                                    <span class="stage-mult">×2.0</span>
                                </button>
                                <button class="stage-btn" data-stage="lush" type="button">
                                    <span class="stage-emoji">🌳</span>
                                    <span class="stage-name">Lush</span>
                                    <span class="stage-mult">×3.0</span>
                                </button>
                            </div>
                            <div class="ripeness-slider-container">
                                <input type="range" id="ripenessSlider" class="ripeness-slider" min="1" max="3" step="0.1" value="2">
                                <div class="ripeness-labels">
                                    <span class="ripeness-label-left">1.0 Unripe</span>
                                    <span class="ripeness-current">
                                        <span id="ripenessCurrentEmoji">🌿</span>
                                        <span id="ripenessCurrentName">Ripened</span>
                                        <span id="ripenessCurrentMult">×2.0</span>
                                    </span>
                                    <span class="ripeness-label-right">3.0 Lush</span>
                                </div>
                            </div>
                        </div>

                        <div class="panel-section">
                            <h3>🎨 Color Variant</h3>
                            <div class="stage-buttons">
                                <button class="stage-btn active" data-variant="none" type="button">
                                    <span class="stage-emoji">⚪</span>
                                    <span class="stage-name">None</span>
                                    <span class="stage-mult">×1.0</span>
                                </button>
                                <button class="stage-btn" data-variant="silver" type="button">
                                    <span class="stage-emoji">🥈</span>
                                    <span class="stage-name">Silver</span>
                                    <span class="stage-mult">×2.0</span>
                                </button>
                                <button class="stage-btn" data-variant="gold" type="button">
                                    <span class="stage-emoji">🥇</span>
                                    <span class="stage-name">Gold</span>
                                    <span class="stage-mult">×5.0</span>
                                </button>
                            </div>
                        </div>

                        <div class="formula-breakdown">
                            <h4>📐 Formula Breakdown</h4>
                            <p class="formula-breakdown-hint">Tap any factor to see its formula and data source.</p>
                            <div class="formula-steps" id="formulaSteps"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>`;
}

function render(ctx) {
  const data = ctx.data;
  const coverage = dataCoverage(data);
  const lastVerification = formatDate(data.meta.last_verification);

  const directAnswer = directAnswerHtml(DIRECT_ANSWER);

  const keyFacts = section(
    'key-facts',
    'Key Facts',
    keyFactsTable([
      ['Calculator type', 'Crop selling value estimator (estimated values, not in-game guaranteed prices)'],
      ['Plants covered', `${data.plants.length} documented`],
      ['Mutations covered', `${data.mutations.length} documented`],
      ['Data source', `Unified GardenHorizons.org data (<a href="/data/">/data/</a>)`],
      ['Current game version', escapeHtml(data.meta.game_version || 'Not recorded')],
      ['Last verification', escapeHtml(lastVerification)],
      ['Data status', statusBadge('community_reported')],
      ['Verification records', `<a href="/data/verification/">${data.verificationRecords.length} pending tests</a>`]
    ])
  );

  const coverageHtml = section(
    'coverage',
    'Data Coverage',
    dataCoveragePanel(data)
  );

  const howItWorks = section(
    'how-it-works',
    'How the Calculator Works',
    `<ol class="answer-steps">
                <li><strong>Select a plant.</strong> The plant supplies its base value and base weight from the unified data source.</li>
                <li><strong>Enter crop weight.</strong> The weight factor is (weight ÷ base weight)² relative to that plant's base weight.</li>
                <li><strong>Choose a ripeness stage.</strong> Unripe ×1.0, Ripened ×2.0, or Lush ×3.0; the slider allows values between 1.0 and 3.0.</li>
                <li><strong>Choose a color variant.</strong> None ×1.0, Silver ×2.0, or Gold ×5.0.</li>
                <li><strong>Apply supported mutations.</strong> A single mutation applies its multiplier directly. Incompatible mutations (Flooded + Soaked, Snowy + Chilled) cannot be selected together.</li>
                <li><strong>Read the breakdown.</strong> Each factor lists its formula, source, and verification status. Results using multiple mutations are marked as unverified estimates.</li>
            </ol>
            <p class="answer-inline-note">Need the underlying data? See the <a href="/plants/">Plant Database</a>, <a href="/mutations/">Mutation Database</a>, and <a href="/guides/mutation-stacking/">Mutation Stacking Guide</a>.</p>`
  );

  const methodology = section(
    'formula',
    'Calculation Methodology',
    `<div class="formula-box">
                <p class="formula-box-label">Formula</p>
                <p class="formula-box-code">Estimated Sell Value = round( Base Value × Ripeness Factor × Color Variant Factor × Mutation Factor × (Weight ÷ Base Weight)² )</p>
            </div>
            <h3>Each Factor, Its Formula, and Its Source</h3>
            ${factorTable()}
            <h3>Calculation Steps</h3>
            <ol class="answer-steps">
                <li>Look up the plant base value and base weight from the unified data source.</li>
                <li>Compute Weight Factor = (selected weight ÷ base weight)².</li>
                <li>Apply the Ripeness Factor for the chosen stage (or slider value).</li>
                <li>Apply the Color Variant Factor for the chosen variant.</li>
                <li>Compute the Mutation Factor: none = ×1; one mutation = its multiplier; two or more = sum of multipliers (unverified additive assumption).</li>
                <li>Multiply all factors, then round the final value with Math.round.</li>
            </ol>
            <h3>Rounding Rule</h3>
            <p>The final estimated sell value is rounded with <code>Math.round</code> (half values round toward positive infinity). Intermediate factors are not rounded before the final step. Weight uses 0.01 kg slider steps; stored base weights keep their documented precision.</p>
            <h3>Data Source, Game Version, and Scope</h3>
            <ul class="answer-list">
                <li><strong>Data source:</strong> GardenHorizons.org unified data files (<a href="/data/">/data/</a>), currently sourced from the Fandom Wiki and labelled Community Reported.</li>
                <li><strong>Game version:</strong> ${escapeHtml(data.meta.game_version || 'Not recorded')}.</li>
                <li><strong>Last verification:</strong> ${escapeHtml(lastVerification)}.</li>
                <li><strong>Scope:</strong> ${data.plants.length} plants, ${data.mutations.length} mutations, ${data.growthStages.length} growth stages, and ${data.colorVariants.length} color variants. Harvest type is not yet documented for any plant.</li>
            </ul>
            <h3>Verified vs Unverified Mechanisms</h3>
            <div class="table-scroll">
            <table class="data-table">
                <thead><tr><th scope="col">Mechanism</th><th scope="col">Status</th><th scope="col">Notes</th></tr></thead>
                <tbody>
                    <tr><td>Base value per plant</td><td>${statusBadge('community_reported')}</td><td>${coverage.plants.verified} of ${coverage.plants.total} plants verified in-game; test-007 pending.</td></tr>
                    <tr><td>Weight formula (weight ÷ base weight)²</td><td>${statusBadge('community_reported')}</td><td>Unverified; test-001 pending.</td></tr>
                    <tr><td>Ripeness multipliers</td><td>${statusBadge('community_reported')}</td><td>Unverified; test-002 pending.</td></tr>
                    <tr><td>Color variant multipliers</td><td>${statusBadge('community_reported')}</td><td>Unverified; test-003 pending.</td></tr>
                    <tr><td>Single mutation multiplier</td><td>${statusBadge('community_reported')}</td><td>Unverified; test-004 pending.</td></tr>
                    <tr><td>Multiple mutation stacking</td><td>${statusBadge('conflicting')}</td><td>Sources conflict on additive vs multiplicative stacking; calculator uses an additive assumption and labels multi-mutation results Unverified; test-005 pending.</td></tr>
                    <tr><td>Combo mutation rules</td><td>${statusBadge('community_reported')}</td><td>Unverified; test-006 pending.</td></tr>
                </tbody>
            </table>
            </div>
            <h3>Known Exceptions</h3>
            <ul class="answer-list">
                <li>Flooded and Soaked are mutually exclusive (Community Reported).</li>
                <li>Snowy and Chilled are mutually exclusive (Community Reported).</li>
                <li>Combo mutations (Frostbit, Mossy, Muddy) are listed as separate selectable mutations; their interaction with other selected mutations has not been tested.</li>
                <li>Results with two or more mutations are estimates, not verified game values.</li>
            </ul>
            <h3>Test Cases and Verification Records</h3>
            <p>Planned in-game tests are listed on the <a href="/data/verification/">Verification Status page</a> and will be published with evidence on the <a href="/data/testing/">Testing Evidence page</a> when recorded. No test result has been fabricated or marked Verified without evidence.</p>`,
    'methodology-section'
  );

  const verification = sourcesVerification(ctx, {
    sourceIds: ['fandom-wiki'],
    testMethod: 'No in-game test has been recorded yet. Every value is inherited from the legacy calculator data (Fandom Wiki) and labelled Community Reported.',
    evidence: `${data.verificationRecords.filter((r) => r.result === 'pending').length} planned verification tests are pending (see Verification Status).`,
    knownExceptions: 'Mutation stacking is conflicting; Flooded + Soaked and Snowy + Chilled are incompatible; harvest type is not documented.'
  });

  const faqItems = [
    {
      q: 'How do I calculate crop value in Garden Horizons?',
      a: '<p>Multiply the plant base value by the ripeness factor, the color variant factor, the mutation factor, and the weight factor (weight ÷ base weight)², then round the result. The calculator above applies the same formula and shows each factor separately.</p>'
    },
    {
      q: 'What is the Garden Horizons crop value formula?',
      a: '<p>The formula used here is <code>round(Base Value × Ripeness × Color Variant × Mutation Factor × (Weight ÷ Base Weight)²)</code>. The structure is documented, but every value currently comes from community-reported data and has not been verified in-game — see <a href="#formula">Calculation Methodology</a>.</p>'
    },
    {
      q: 'How does crop weight affect selling value?',
      a: '<p>Weight is applied as a squared ratio against the plant base weight. At base weight the factor is ×1; at twice the base weight it is ×4. Each plant has its own base weight listed in the <a href="/plants/">Plant Database</a>.</p>'
    },
    {
      q: 'How do mutations affect the calculated value?',
      a: '<p>A single mutation applies its own multiplier directly. When two or more mutations are selected, the calculator adds their multipliers together — an unverified additive assumption, because sources conflict on whether stacking is additive or multiplicative. Multi-mutation results are labelled Unverified in the result panel.</p>'
    },
    {
      q: 'How accurate is the Garden Horizons Crop Value Calculator?',
      a: `<p>No formula component has been verified in-game yet: all ${data.plants.length} plant entries and ${data.mutations.length} mutation entries are Community Reported from the Fandom Wiki, with 10 verification tests pending. Treat every result as an estimate until testing evidence is published on the <a href="/data/testing/">Testing Evidence page</a>.</p>`
    },
    {
      q: 'What do Unripe, Ripened, and Lush mean in the calculator?',
      a: '<p>They are the documented ripeness stages: Unripe ×1.0, Ripened ×2.0, and Lush ×3.0. The slider allows values between 1.0 and 3.0 for estimation; stage values are Community Reported (test-002 pending).</p>'
    }
  ];

  const faq = faqSection(faqItems, 'Garden Horizons Calculator FAQ');
  const related = relatedPages(ctx, [
    { href: '/plants/', title: 'Plant Database', description: `All ${data.plants.length} documented plants with base value, weight, and seed cost.` },
    { href: '/mutations/', title: 'Mutation Database', description: `All ${data.mutations.length} documented mutations with multipliers and triggers.` },
    { href: '/guides/mutation-stacking/', title: 'Mutation Stacking Guide', description: 'How multiple mutations are combined and what is unverified.' },
    { href: '/best-crops-for-profit/', title: 'Crop Profit Ranking', description: 'Crops ranked by calculated profit using this formula.' },
    { href: '/data/', title: 'Game Data Dataset', description: 'Download the JSON and CSV data used by this calculator.' }
  ]);
  const changelog = dataChangelogSection(ctx);

  const mainHtml = answerPage({
    h1: 'Garden Horizons Crop Value Calculator',
    heroBadge: 'Community Reported Data',
    heroIntro: 'Estimate crop selling value from plant, weight, ripeness, color variant, and mutations — with the formula, data source, and verification status shown for every factor.',
    directAnswer,
    keyFacts,
    tool: coverageHtml + calculatorToolHtml(),
    howItWorks,
    methodology,
    verification,
    faq,
    related,
    changelog
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(ROUTE, TITLE, META_DESCRIPTION),
      {
        '@type': 'SoftwareApplication',
        name: 'Garden Horizons Crop Value Calculator',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web',
        url: BASE_URL + ROUTE,
        description: META_DESCRIPTION,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
      },
      faqSchema(faqItems)
    ]
  };

  const factorInfo = {};
  for (const factor of FACTORS) {
    factorInfo[factor.key] = {
      label: factor.label,
      formula: factor.formula,
      source: factor.source,
      explanation: factor.explanation
    };
  }

  return renderDocument(ctx, {
    route: ROUTE,
    title: TITLE,
    metaDescription: META_DESCRIPTION,
    jsonLd,
    mainHtml,
    stylesheets: ['/calculator/calculator.css'],
    scripts: [
      '/calculator/calculator-data.js',
      '/calculator/calculator-core.js',
      { inline: `window.GH_FACTOR_INFO = ${JSON.stringify(factorInfo)};` },
      '/calculator/calculator.js'
    ]
  });
}

module.exports = {
  route: ROUTE,
  output: 'calculator/index.html',
  group: 'tools',
  render
};
