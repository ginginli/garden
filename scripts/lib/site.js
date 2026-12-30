'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SITEMAP_GROUPS = {
  tools: 'sitemap-tools.xml',
  data: 'sitemap-data.xml',
  guides: 'sitemap-guides.xml',
  pages: 'sitemap-pages.xml'
};

const STATIC_DISCOVERY_EXCLUDE = new Set([
  '.git',
  'node_modules',
  'scripts',
  'tests',
  'docs',
  'data',
  '.kiro',
  '.screenshots',
  'api',
  'chrome-extension',
  '.streamlit'
]);

function discoverStaticRoutes(root, dir = root, routes = new Map()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    const rel = path.relative(root, fullPath).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (STATIC_DISCOVERY_EXCLUDE.has(entry.name) || STATIC_DISCOVERY_EXCLUDE.has(rel)) continue;
      discoverStaticRoutes(root, fullPath, routes);
    } else if (entry.name === 'index.html') {
      const route = rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, '');
      routes.set(route, rel);
    }
  }
  return routes;
}

function gitLastmod(root, relFile) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', relFile], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch (error) {
    // git history is optional
  }
  try {
    const stat = fs.statSync(path.join(root, relFile));
    return stat.mtime.toISOString().slice(0, 10);
  } catch (error) {
    return null;
  }
}

function classifyStaticRoute(route) {
  if (route.startsWith('/data/')) return 'data';
  if (route.startsWith('/guid') || route.startsWith('/guides/')) return 'guides';
  if (route === '/calculator/') return 'tools';
  return 'pages';
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderUrlSet(baseUrl, entries) {
  const urls = entries
    .map((entry) => `  <url><loc>${xmlEscape(baseUrl + entry.loc)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function renderSitemapIndex(baseUrl, sitemaps) {
  const items = sitemaps
    .map((item) => `  <sitemap><loc>${xmlEscape(baseUrl + '/' + item.file)}</loc>${item.lastmod ? `<lastmod>${item.lastmod}</lastmod>` : ''}</sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</sitemapindex>
`;
}

module.exports = {
  SITEMAP_GROUPS,
  discoverStaticRoutes,
  gitLastmod,
  classifyStaticRoute,
  renderUrlSet,
  renderSitemapIndex
};
