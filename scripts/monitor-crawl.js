'use strict';

const fs = require('fs');
const path = require('path');

const { ROOT } = require('./lib/data');
const { BASE_URL } = require('./lib/html');

const MIN_MAIN_CHARS = 100;
const ANSWER_PAGE_MIN_CHARS = 300;
const KEY_PAGES_MIN_CHARS = { '/calculator/': 1000, '/mutations/': 1000, '/data/changelog/': 1000 };
const DEFAULT_TIMEOUT_MS = 15000;

function parseArgs(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--local') {
      options.local = true;
    } else if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) options[key] = true;
      else {
        options[key] = next;
        i += 1;
      }
    }
  }
  return options;
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseRobots(text) {
  const groups = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const match = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!match) continue;
    const field = match[1].toLowerCase();
    const value = match[2].trim();
    if (field === 'user-agent') {
      if (!current || current.hasRules) {
        current = { agents: [], rules: [], hasRules: false };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if ((field === 'allow' || field === 'disallow') && current) {
      current.hasRules = true;
      if (value) current.rules.push({ type: field, path: value });
    }
  }
  return groups;
}

function ruleMatches(rulePath, pathname) {
  if (rulePath === '/') return true;
  const anchored = rulePath.endsWith('$');
  const pattern = anchored ? rulePath.slice(0, -1) : rulePath;
  if (pattern.includes('*')) {
    const regex = new RegExp('^' + pattern.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
    return regex.test(pathname);
  }
  return pathname.startsWith(pattern);
}

function isAllowed(groups, agent, pathname) {
  const agentLower = agent.toLowerCase();
  let applicable = groups.filter((g) => g.agents.some((a) => a !== '*' && agentLower.includes(a)));
  if (applicable.length === 0) applicable = groups.filter((g) => g.agents.includes('*'));
  if (applicable.length === 0) return true;
  const rules = applicable.flatMap((g) => g.rules);
  let best = null;
  for (const rule of rules) {
    if (!ruleMatches(rule.path, pathname)) continue;
    const length = rule.path.length;
    if (!best || length > best.length || (length === best.length && rule.type === 'allow')) {
      best = { length, type: rule.type };
    }
  }
  return !best || best.type === 'allow';
}

function extractLocs(xml) {
  const locs = [];
  const regex = /<loc>\s*([^<\s]+)\s*<\/loc>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) locs.push(decodeEntities(match[1]));
  return locs;
}

function routeToLocalFile(url, baseUrl) {
  const pathname = new URL(url).pathname;
  const relative = pathname.endsWith('/') ? pathname.slice(1) + 'index.html' : pathname.slice(1);
  return path.join(ROOT, relative);
}

function collectSitemapRoutes({ local, baseUrl, timeoutMs }) {
  const sitemapUrl = `${baseUrl}/sitemap.xml`;
  const readXml = async (loc) => {
    if (local) return fs.readFileSync(routeToLocalFile(loc, baseUrl), 'utf8');
    const response = await fetch(loc, { signal: AbortSignal.timeout(timeoutMs), headers: { 'User-Agent': 'GardenHorizonsCrawlMonitor/1.0' } });
    if (!response.ok) throw new Error(`sitemap fetch failed ${response.status}: ${loc}`);
    return response.text();
  };
  return readXml(sitemapUrl).then(async (indexXml) => {
    const isIndex = /<sitemapindex/i.test(indexXml);
    const childLocs = isIndex ? extractLocs(indexXml) : [sitemapUrl];
    const routes = [];
    for (const child of childLocs) {
      const xml = child === sitemapUrl ? indexXml : await readXml(child);
      for (const loc of extractLocs(xml)) {
        if (loc.endsWith('.xml')) continue;
        if (!loc.startsWith(baseUrl)) continue;
        routes.push(loc);
      }
    }
    return [...new Set(routes)].sort();
  });
}

function extractTagText(html, tag) {
  const match = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(html);
  if (!match) return null;
  const text = decodeEntities(match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  return text || null;
}

function extractMainText(html) {
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  const source = mainMatch ? mainMatch[1] : html.replace(/<head\b[\s\S]*?<\/head>/i, '');
  const cleaned = source
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(cleaned).replace(/\s+/g, ' ').trim();
}

function analyzePage({ url, status, html, robotsGroups, baseUrl }) {
  const pathname = new URL(url).pathname;
  const canonicalMatch = /<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(html);
  const canonical = canonicalMatch ? decodeEntities(canonicalMatch[1]) : null;
  const robotsMeta = /<meta\s+[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i.exec(html);
  const metaNoindex = robotsMeta ? /noindex/i.test(robotsMeta[1]) : false;
  const title = extractTagText(html, 'title');
  const h1 = extractTagText(html, 'h1');
  const hasDirectAnswer = /id=["']direct-answer["']/i.test(html) || /class=["'][^"']*\bdirect-answer\b[^"']*["']/i.test(html);
  const isAnswerPage = hasDirectAnswer || /class=["'][^"']*\banswer-section\b[^"']*["']/i.test(html);
  const mainText = extractMainText(html);
  const minChars = KEY_PAGES_MIN_CHARS[pathname] || (isAnswerPage ? ANSWER_PAGE_MIN_CHARS : MIN_MAIN_CHARS);
  const mainContentVisible = mainText.length >= minChars;
  const robotsAllowed = isAllowed(robotsGroups, 'OAI-SearchBot', pathname);
  const canonicalOk = canonical === url || canonical === `${url}/` || canonical === url.replace(/\/$/, '');
  const indexable = status !== null && status >= 200 && status < 300 && !metaNoindex && canonicalOk;

  const errors = [];
  if (status === null) errors.push('request failed');
  else if (status >= 500) errors.push(`HTTP ${status} (5xx)`);
  else if (status < 200 || status >= 300) errors.push(`HTTP ${status}`);
  if (!robotsAllowed) errors.push('robots disallows OAI-SearchBot');
  if (!canonical) errors.push('missing canonical');
  else if (!canonicalOk) errors.push(`canonical mismatch (${canonical})`);
  if (metaNoindex) errors.push('meta robots noindex');
  if (!title) errors.push('missing title');
  if (!h1) errors.push('missing H1');
  if (isAnswerPage && !hasDirectAnswer) errors.push('missing Direct Answer');
  if (!mainContentVisible) errors.push(`main content too short (${mainText.length} chars)`);

  return {
    url,
    http_status: status,
    robots_allowed: robotsAllowed,
    canonical: canonical || 'missing',
    indexable,
    title: title || 'missing',
    h1: h1 || 'missing',
    direct_answer: hasDirectAnswer ? 'yes' : isAnswerPage ? 'no' : 'n/a',
    answer_page: isAnswerPage,
    main_content_visible: mainContentVisible,
    main_content_chars: mainText.length,
    last_checked: new Date().toISOString(),
    error: errors.join('; ')
  };
}

async function fetchPage(url, timeoutMs) {
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'GardenHorizonsCrawlMonitor/1.0 (+https://gardenhorizons.org/)' }
  });
  const html = await response.text();
  return { status: response.status, html };
}

function renderMarkdown(report) {
  const lines = [
    `# Garden Horizons Crawl Monitor — ${report.date}`,
    '',
    `- Mode: ${report.mode}`,
    `- Base URL: ${report.base_url}`,
    `- OAI-SearchBot allowed by robots.txt: ${report.robots.oai_searchbot_allowed ? 'yes' : 'no'}`,
    `- Sitemap declared: ${report.robots.sitemap || 'missing'}`,
    `- Pages checked: ${report.summary.total}`,
    `- Passed: ${report.summary.ok}`,
    `- Failed: ${report.summary.failed}`,
    '',
    '| URL | HTTP Status | Robots Allowed | Canonical | Indexable | Direct Answer | Main Content Visible | Last Checked | Error |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'
  ];
  for (const page of report.pages) {
    const cells = [
      page.url,
      page.http_status == null ? 'error' : String(page.http_status),
      page.robots_allowed ? 'yes' : 'no',
      page.canonical,
      page.indexable ? 'yes' : 'no',
      page.direct_answer,
      page.main_content_visible ? 'yes' : 'no',
      page.last_checked,
      page.error || ''
    ].map((c) => String(c).replace(/\|/g, '\\|'));
    lines.push(`| ${cells.join(' | ')} |`);
  }
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const local = options.local === true;
  const baseUrl = String(options.base || BASE_URL).replace(/\/$/, '');
  const timeoutMs = options.timeout ? Number(options.timeout) : DEFAULT_TIMEOUT_MS;
  const outDir = path.resolve(ROOT, options.out ? String(options.out) : 'reports');
  const date = options.date ? String(options.date) : new Date().toISOString().slice(0, 10);

  let robotsText;
  if (local) {
    robotsText = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  } else {
    const response = await fetch(`${baseUrl}/robots.txt`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`robots.txt fetch failed: HTTP ${response.status}`);
    robotsText = await response.text();
  }
  const robotsGroups = parseRobots(robotsText);
  const sitemapLine = /^\s*Sitemap\s*:\s*(.+)$/im.exec(robotsText);
  const routes = await collectSitemapRoutes({ local, baseUrl, timeoutMs });

  const pages = [];
  for (const url of routes) {
    let status = null;
    let html = '';
    try {
      if (local) {
        const file = routeToLocalFile(url, baseUrl);
        if (fs.existsSync(file)) {
          status = 200;
          html = fs.readFileSync(file, 'utf8');
        } else {
          status = 404;
        }
      } else {
        const fetched = await fetchPage(url, timeoutMs);
        status = fetched.status;
        html = fetched.html;
      }
    } catch (error) {
      status = null;
      html = '';
    }
    const result = analyzePage({ url, status, html, robotsGroups, baseUrl });
    if (status === null) result.error = 'request failed';
    pages.push(result);
  }

  const failed = pages.filter((p) => p.error);
  const report = {
    date,
    mode: local ? 'local' : 'remote',
    base_url: baseUrl,
    generated_at: new Date().toISOString(),
    robots: {
      oai_searchbot_allowed: isAllowed(robotsGroups, 'OAI-SearchBot', '/'),
      wildcard_allowed: isAllowed(robotsGroups, '*', '/'),
      sitemap: sitemapLine ? sitemapLine[1].trim() : null
    },
    summary: { total: pages.length, ok: pages.length - failed.length, failed: failed.length },
    pages
  };

  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, `crawl-monitor-${date}.json`);
  const mdPath = path.join(outDir, `crawl-monitor-${date}.md`);
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n');
  fs.writeFileSync(mdPath, renderMarkdown(report));

  console.log(`Checked ${pages.length} URL(s): ${report.summary.ok} passed, ${failed.length} failed.`);
  for (const page of failed) console.log(`  FAIL ${page.url}: ${page.error}`);
  console.log(`Report: ${path.relative(ROOT, mdPath)} / ${path.relative(ROOT, jsonPath)}`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error('Crawl monitor failed:', error.message);
  process.exit(1);
});
