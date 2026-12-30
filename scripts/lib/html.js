'use strict';

const BASE_URL = 'https://gardenhorizons.org';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/stock/', label: 'Live Stock' },
  { href: '/calculator/', label: 'Calculator' },
  { href: '/codes/', label: 'Codes' },
  { href: '/adminabuse/', label: 'Admin Abuse' },
  { href: '/updates/', label: 'Updates' },
  { href: '/mutations/', label: 'Mutations' },
  { href: '/secrets/', label: 'Secrets' },
  { href: '/feedback/', label: 'Feedback' }
];

const FOOTER_LINK_GROUPS = [
  {
    heading: 'Core Pages',
    links: [
      { href: '/calculator/', label: 'Crop Value Calculator' },
      { href: '/plants/', label: 'Plant Database' },
      { href: '/mutations/', label: 'Mutation Database' },
      { href: '/best-crops/', label: 'Best Crops' },
      { href: '/codes/', label: 'Active Codes' }
    ]
  },
  {
    heading: 'Guides & Rankings',
    links: [
      { href: '/best-crops-for-profit/', label: 'Profit Ranking' },
      { href: '/guides/make-money-fast/', label: 'Money Making Guide' },
      { href: '/guides/mutation-stacking/', label: 'Mutation Stacking Guide' },
      { href: '/weather/', label: 'Weather Database' },
      { href: '/seeds/', label: 'Seed Database' }
    ]
  },
  {
    heading: 'Data & Verification',
    links: [
      { href: '/data/', label: 'Game Data Dataset' },
      { href: '/data/changelog/', label: 'Data Changelog' },
      { href: '/data/testing/', label: 'Testing Evidence' },
      { href: '/data/verification/', label: 'Verification Status' },
      { href: '/data/citation-policy/', label: 'Citation Policy' },
      { href: '/about/', label: 'About & Policies' }
    ]
  }
];

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function headerHtml() {
  const nav = NAV_LINKS.map((link) => `<a href="${link.href}">${escapeHtml(link.label)}</a>`).join('\n                ');
  return `    <header class="header">
        <div class="container header-inner">
            <a href="/" class="logo">
                <span class="text-green">Garden</span> <span class="text-orange">Horizons</span>
            </a>
            <nav class="nav-menu" aria-label="Main navigation">
                ${nav}
            </nav>
            <div class="header-right">
                <div class="nav-search-wrapper" id="navSearchWrapper">
                    <svg class="nav-search-icon" viewBox="0 0 24 24" width="18" height="18">
                        <path fill="currentColor" d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                    </svg>
                    <input type="text" class="nav-search-input" id="navSearchInput" placeholder="Search pages..." autocomplete="off">
                    <kbd class="nav-search-kbd">Ctrl+K</kbd>
                </div>
                <button class="menu-toggle" id="menuToggle" aria-label="Toggle menu">
                    <span></span>
                    <span></span>
                    <span></span>
                </button>
            </div>
        </div>
    </header>`;
}

function footerHtml(ctx) {
  const columns = FOOTER_LINK_GROUPS.map((group) => {
    const links = group.links
      .filter((link) => ctx.routes.has(link.href))
      .map((link) => `<a href="${link.href}">${escapeHtml(link.label)}</a>`)
      .join('\n                    ');
    if (!links) return '';
    return `                <div class="footer-col">
                    <h4>${escapeHtml(group.heading)}</h4>
                    <div class="footer-links">
                    ${links}
                    </div>
                </div>`;
  }).filter(Boolean).join('\n');

  return `    <footer class="footer">
        <div class="container">
            <div class="footer-entity">
                <p>${escapeHtml(ctx.data.meta.entity_description)}</p>
            </div>
            <div class="footer-columns">
${columns}
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 GardenHorizons.org. All rights reserved.</p>
                <p class="disclaimer">This is an unofficial fan site for Garden Horizons. We are not affiliated with, endorsed by, or sponsored by Roblox Corporation. "Roblox" is a registered trademark of Roblox Corporation.</p>
            </div>
        </div>
    </footer>`;
}

function langSelectorHtml() {
  return `    <div class="lang-selector" id="langSelector" aria-label="Language selector">
        <button class="lang-selector-btn" id="langSelectorBtn">
            <span class="lang-current-flag">🌐</span>
            <span class="lang-current-text">EN</span>
            <span class="lang-arrow">▾</span>
        </button>
        <div class="lang-dropdown" id="langDropdown">
            <a href="/" class="lang-option active" data-lang="en">🇺🇸 English</a>
            <a href="/ph/" class="lang-option" data-lang="fil">🇵🇭 Filipino</a>
            <a href="/vn/" class="lang-option" data-lang="vi">🇻🇳 Tiếng Việt</a>
        </div>
    </div>`;
}

function renderDocument(ctx, options) {
  const {
    route,
    title,
    metaDescription,
    jsonLd,
    mainHtml,
    stylesheets = [],
    scripts = []
  } = options;

  const canonical = BASE_URL + route;
  const extraStyles = stylesheets
    .map((href) => `    <link rel="stylesheet" href="${href}">`)
    .join('\n');
  const schema = jsonLd
    ? `    <script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n    </script>\n`
    : '';
  const extraScripts = scripts
    .map((script) => (typeof script === 'string'
      ? `    <script src="${script}"></script>`
      : `    <script>${script.inline}</script>`))
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${escapeHtml(metaDescription)}">
    <link rel="canonical" href="${canonical}">
    <link rel="icon" type="image/png" href="/icon.png">
    <link rel="apple-touch-icon" href="/icon.png">
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="/style.css">
    <link rel="stylesheet" href="/answer-pages.css">
${extraStyles}
${schema}    <!-- Open Graph -->
    <meta property="og:type" content="website">
    <meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(metaDescription)}">
    <meta property="og:image" content="${BASE_URL}/hero.webp">
    <meta property="og:site_name" content="GardenHorizons.org">
    <meta property="og:locale" content="en_US">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(metaDescription)}">
    <meta name="twitter:image" content="${BASE_URL}/hero.webp">

    <!-- Analytics -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-QYW046RLDK"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-QYW046RLDK');
    </script>
    <script src="https://analytics.ahrefs.com/analytics.js" data-key="qkyXit7blqJxnl5ayssTNA" async></script>
</head>
<body>
${headerHtml()}

${mainHtml}

${footerHtml(ctx)}
${langSelectorHtml()}
    <script src="/main.js"></script>
    <script src="/search.js"></script>
    <script src="/highlight.js"></script>
${extraScripts}
</body>
</html>
`;
}

function webPageJsonLd(route, name, description) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${BASE_URL}${route}#webpage`,
    url: `${BASE_URL}${route}`,
    name,
    description,
    isPartOf: { '@id': `${BASE_URL}/#website` },
    inLanguage: 'en'
  };
}

function faqJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a
      }
    }))
  };
}

module.exports = {
  BASE_URL,
  NAV_LINKS,
  FOOTER_LINK_GROUPS,
  escapeHtml,
  headerHtml,
  footerHtml,
  langSelectorHtml,
  renderDocument,
  webPageJsonLd,
  faqJsonLd
};
