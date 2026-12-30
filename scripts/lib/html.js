'use strict';

const {
  LOCALES,
  NAV_ITEMS,
  FOOTER_GROUPS,
  FOOTER_TEXT,
  ENTITY_DESCRIPTION,
  localeInfo,
  uiText,
  translationBaseRoute,
  hasLocaleVariants,
  localizedHref,
  variantRoutesFor
} = require('./i18n');

const BASE_URL = 'https://gardenhorizons.org';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function headerHtml(locale = 'en') {
  const nav = NAV_ITEMS.map((link) =>
    `<a href="${localizedHref(link.href, locale)}">${escapeHtml(link.label[locale] || link.label.en)}</a>`
  ).join('\n                ');
  return `    <header class="header">
        <div class="container header-inner">
            <a href="${localizedHref('/', locale)}" class="logo">
                <span class="text-green">Garden</span> <span class="text-orange">Horizons</span>
            </a>
            <nav class="nav-menu" id="navMenu" aria-label="${escapeHtml(uiText('navAria', locale))}">
                ${nav}
            </nav>
            <div class="header-right">
                <div class="nav-search-wrapper" id="navSearchWrapper">
                    <svg class="nav-search-icon" viewBox="0 0 24 24" width="18" height="18">
                        <path fill="currentColor" d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                    </svg>
                    <input type="text" class="nav-search-input" id="navSearchInput" placeholder="${escapeHtml(uiText('searchPlaceholder', locale))}" autocomplete="off">
                    <kbd class="nav-search-kbd">Ctrl+K</kbd>
                </div>
                <button class="menu-toggle" id="menuToggle" aria-label="${escapeHtml(uiText('menuAria', locale))}">
                    <span></span>
                    <span></span>
                    <span></span>
                </button>
            </div>
        </div>
    </header>`;
}

function footerHtml(ctx, locale = 'en', extraHtml = '') {
  const columns = FOOTER_GROUPS.map((group) => {
    const links = group.links
      .filter((link) => ctx.routes.has(link.href))
      .map((link) => `<a href="${localizedHref(link.href, locale)}">${escapeHtml(link.label[locale] || link.label.en)}</a>`)
      .join('\n                    ');
    if (!links) return '';
    return `                <div class="footer-col">
                    <h4>${escapeHtml(group.heading[locale] || group.heading.en)}</h4>
                    <div class="footer-links">
                    ${links}
                    </div>
                </div>`;
  }).filter(Boolean).join('\n');
  const footerText = FOOTER_TEXT[locale] || FOOTER_TEXT.en;

  return `    <footer class="footer">
        <div class="container">
            <div class="footer-entity">
                <p>${escapeHtml(ENTITY_DESCRIPTION[locale] || ENTITY_DESCRIPTION.en)}</p>
            </div>
            <div class="footer-columns">
${columns}
            </div>
${extraHtml ? extraHtml + '\n' : ''}            <div class="footer-bottom">
                <p>${escapeHtml(footerText.copyright)}</p>
                <p class="disclaimer">${escapeHtml(footerText.disclaimer)}</p>
            </div>
        </div>
    </footer>`;
}

function langSelectorHtml(route = '/', locale = 'en') {
  const base = hasLocaleVariants(route) ? translationBaseRoute(route) : '/';
  const shortLang = { en: 'en', ph: 'fil', vn: 'vi' };
  const options = Object.values(LOCALES).map((info) => {
    const href = info.code === 'en' ? base : `${info.prefix}${base}`;
    const active = info.code === locale ? ' active' : '';
    return `            <a href="${href}" class="lang-option${active}" data-lang="${shortLang[info.code]}">${info.flag} ${escapeHtml(info.name)}</a>`;
  }).join('\n');
  const current = localeInfo(locale);
  return `    <div class="lang-selector" id="langSelector" aria-label="${escapeHtml(uiText('langAria', locale))}">
        <button class="lang-selector-btn" id="langSelectorBtn">
            <span class="lang-current-flag">${current.flag}</span>
            <span class="lang-current-text">${current.uiLabel}</span>
            <span class="lang-arrow">▾</span>
        </button>
        <div class="lang-dropdown" id="langDropdown">
${options}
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
    scripts = [],
    locale = 'en',
    footerExtra = ''
  } = options;

  const info = localeInfo(locale);
  const canonical = BASE_URL + route;
  const variants = variantRoutesFor(route);
  const hreflang = variants
    ? [
      `    <link rel="alternate" hreflang="en" href="${BASE_URL}${variants.en}">`,
      `    <link rel="alternate" hreflang="tl" href="${BASE_URL}${variants.tl}">`,
      `    <link rel="alternate" hreflang="vi" href="${BASE_URL}${variants.vi}">`,
      `    <link rel="alternate" hreflang="x-default" href="${BASE_URL}${variants.xDefault}">`
    ].join('\n') + '\n'
    : '';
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
<html lang="${info.htmlLang}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${escapeHtml(metaDescription)}">
    <link rel="canonical" href="${canonical}">
${hreflang}    <link rel="icon" type="image/png" href="/icon.png">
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
    <meta property="og:locale" content="${info.ogLocale}">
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
${headerHtml(locale)}

${mainHtml}

${footerHtml(ctx, locale, footerExtra)}
${langSelectorHtml(route, locale)}
    <script src="/main.js"></script>
    <script src="/search.js"></script>
    <script src="/highlight.js"></script>
${extraScripts}
</body>
</html>
`;
}

function webPageJsonLd(route, name, description, locale = 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${BASE_URL}${route}#webpage`,
    url: `${BASE_URL}${route}`,
    name,
    description,
    isPartOf: { '@id': `${BASE_URL}/#website` },
    inLanguage: localeInfo(locale).htmlLang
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
  escapeHtml,
  headerHtml,
  footerHtml,
  langSelectorHtml,
  renderDocument,
  webPageJsonLd,
  faqJsonLd
};
