'use strict';

const { renderDocument, webPageJsonLd, faqJsonLd, escapeHtml, BASE_URL } = require('./html');
const {
  uiText,
  localePath,
  localizedHref
} = require('./i18n');
const {
  directAnswerHtml,
  keyFactsTable,
  dataTable,
  faqSection,
  statusBadge,
  section,
  relatedPages
} = require('./components');
const { statusLabel, sourceMap, sourceTypeLabel, formatDate, sortChangelog } = require('./data');

function loc(locale, en, ph, vn) {
  if (locale === 'ph') return ph;
  if (locale === 'vn') return vn;
  return en;
}

function outputForRoute(route) {
  return route === '/' ? 'index.html' : route.replace(/^\//, '') + 'index.html';
}

function pageJsonLd(route, title, description, locale, extra = []) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(route, title, description, locale),
      ...extra
    ]
  };
}

function legacyVerification(ctx, locale, options = {}) {
  const {
    sourceIds = ['legacy-site-content'],
    testMethod,
    evidence,
    knownExceptions,
    dataStatus = 'Community Reported'
  } = options;
  const map = sourceMap(ctx.data);
  const sources = sourceIds
    .filter((id) => map[id])
    .map((id) => {
      const source = map[id];
      const name = source.url
        ? `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.name)}</a>`
        : escapeHtml(source.name);
      return `${name} <span class="source-type">(${escapeHtml(sourceTypeLabel(source.type))})</span>`;
    })
    .join('<br>') || escapeHtml(uiText('notRecorded', locale));
  const defaultMethod = loc(
    locale,
    'No in-game test method has been recorded for this page yet. Values and statuses are inherited from community-reported legacy content.',
    'Wala pang naitalang in-game na paraan ng pagsubok para sa pahinang ito. Ang mga value at status ay mula sa community-reported na lumang content.',
    'Chưa có phương pháp kiểm thử trong game nào được ghi nhận cho trang này. Các giá trị và trạng thái kế thừa từ nội dung cũ do cộng đồng báo cáo.'
  );
  const defaultEvidence = loc(
    locale,
    'No in-game test evidence recorded yet. See the verification records for scheduled tests.',
    'Wala pang naitalang ebidensya ng in-game test. Tingnan ang verification records para sa nakatakdang pagsubok.',
    'Chưa có bằng chứng kiểm thử trong game nào được ghi nhận. Xem hồ sơ xác minh để biết các bài kiểm thử đã lên lịch.'
  );
  const defaultExceptions = loc(
    locale,
    'None documented yet beyond the notes on individual entries.',
    'Wala pang naitalang pagbubukod maliban sa mga tala sa bawat entry.',
    'Chưa ghi nhận ngoại lệ nào ngoài ghi chú trên từng mục.'
  );
  const rows = [
    [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))],
    [uiText('lastVerified', locale), escapeHtml(ctx.data.meta.last_verification ? formatDate(ctx.data.meta.last_verification) : uiText('notRecorded', locale))],
    [uiText('testMethod', locale), escapeHtml(testMethod || defaultMethod)],
    [uiText('sourceType', locale), sources],
    [uiText('evidence', locale), escapeHtml(evidence || defaultEvidence)],
    [uiText('knownExceptions', locale), escapeHtml(knownExceptions || defaultExceptions)],
    [uiText('dataStatus', locale), escapeHtml(dataStatus)]
  ];
  return section('verification', escapeHtml(uiText('sourcesVerification', locale)), keyFactsTable(rows));
}

function legacyRelated(ctx, locale, links) {
  const localized = links
    .map((link) => ({
      href: localizedHref(link.href, locale),
      title: loc(locale, link.en.title, link.ph.title, link.vn.title),
      description: loc(locale, link.en.description, link.ph.description, link.vn.description)
    }))
    .filter((link) => ctx.routes.has(link.href));
  return relatedPages(ctx, localized, escapeHtml(uiText('related', locale)));
}

function activeCodes(ctx) {
  return ctx.data.codes.filter((entry) => entry.status === 'active');
}

function expiredCodes(ctx) {
  return ctx.data.codes.filter((entry) => entry.status === 'expired');
}

function plantName(ctx, id) {
  const plant = ctx.data.plants.find((item) => item.id === id);
  return plant ? plant.name : id;
}

function weatherSummary(ctx) {
  const mutationMap = Object.fromEntries(ctx.data.mutations.map((m) => [m.id, m]));
  return ctx.data.weather
    .filter((w) => (w.mutations || []).length > 0)
    .map((w) => {
      const names = w.mutations.map((id) => {
        const mutation = mutationMap[id];
        return mutation ? `${mutation.name} ${mutation.multiplier}×` : id;
      }).join(', ');
      return `${w.name} -> ${names}`;
    })
    .join('; ');
}

const HOME_FOOTER_EXTRA = `            <div style="display: flex; gap: 20px; justify-content: center; align-items: center; margin: 30px 0; flex-wrap: wrap;">
                <a href="https://showmebest.ai" target="_blank" rel="noopener"><img src="https://showmebest.ai/badge/feature-badge-white.webp" alt="Featured on ShowMeBestAI" width="220" height="60"></a>
                <a href="https://goodaitools.com" target="_blank" rel="noopener"><img src="https://goodaitools.com/assets/images/badge.png" alt="Good AI Tools" width="200" height="54"></a>
                <a href="https://twelve.tools" target="_blank" rel="noopener"><img src="https://twelve.tools/badge0-white.svg" alt="Featured on Twelve Tools" width="200" height="54"></a>
                <a href="https://deeplaunch.io" target="_blank" rel="noopener"><img src="https://deeplaunch.io/badge/badge_light.svg" alt="Featured on DeepLaunch.io" width="200" height="54"></a>
                <a href="https://aidirs.org/item/gardenhorizons" target="_blank" rel="noopener noreferrer"><img src="https://aidirs.org/badges/badge-listed-dark.svg" alt="Listed on AIDirs" width="200" height="54"></a>
                <a href="https://turbo0.com/item/garden-horizons" target="_blank" rel="noopener noreferrer"><img src="https://img.turbo0.com/badge-listed-light.svg" alt="Listed on Turbo0" style="height: 54px; width: auto;"></a>
                <a href="https://www.toolpilot.ai/" target="_blank" rel="noopener noreferrer"><img src="/toolpilot.png" alt="Featured on ToolPilot" style="height: 54px; width: auto;"></a>
            </div>
            <p style="text-align: center; margin-top: 20px;">
                <a href="https://www.seewhatnewai.com" target="_blank" rel="noopener noreferrer" style="color: var(--clr-green-main); text-decoration: none; font-weight: 500;">Listed on SeeWhatNewAI</a>
            </p>
            <p style="text-align: center; margin: 8px 0;">
                <a href="https://bridgerwestern.cc/" target="_blank" rel="noopener" style="color: var(--clr-green-main); text-decoration: none;">Bridger Western</a>
                <span style="margin: 0 8px; color: #888;">|</span>
                <a href="https://fantasyteamanalyzer.com/" target="_blank" rel="noopener" style="color: var(--clr-green-main); text-decoration: none;">Fantasy Team Analyzer</a>
            </p>`;

function renderHome(ctx, locale, route) {
  const title = loc(
    locale,
    'Garden Horizons | Crop Calculator, Mutations & Game Data',
    'Garden Horizons | Calculator, Mutations at Data ng Laro',
    'Garden Horizons | Máy Tính, Đột Biến & Dữ Liệu Trò Chơi'
  );
  const metaDescription = loc(
    locale,
    'Independent Garden Horizons fan resource with a crop value calculator, mutation database, weather mappings, seed costs, codes, and clearly labeled verification status.',
    'Independiyenteng fan resource para sa Garden Horizons: calculator ng halaga ng crop, database ng mutations, weather mappings, seed costs, codes, at malinaw na label ng verification status.',
    'Tài nguyên fan độc lập cho Garden Horizons: máy tính giá trị cây, cơ sở dữ liệu đột biến, ánh xạ thời tiết, giá hạt giống, mã code và trạng thái xác minh được ghi rõ.'
  );
  const active = activeCodes(ctx);
  const activeCount = active.length;
  const growthSummary = ctx.data.growthStages.map((s) => `${s.name} ${s.value_multiplier}×`).join(', ');
  const weatherText = weatherSummary(ctx);
  const carrot = ctx.data.plants.find((p) => p.id === 'carrot');
  const banana = ctx.data.plants.find((p) => p.id === 'banana');
  const plum = ctx.data.plants.find((p) => p.id === 'plum');
  const heroBadge = loc(locale, 'Independent Fan Resource', 'Independiyenteng Fan Resource', 'Tài Nguyên Fan Độc Lập');
  const heroIntro = loc(
    locale,
    'Garden Horizons is a Roblox farming experience where you plant crops, track weather-driven mutations, and harvest at peak ripeness. GardenHorizons.org is an independent fan resource that explains the crop value calculator, mutation data, and verification status in one place.',
    'Ang Garden Horizons ay isang Roblox farming experience kung saan nagtatanim ka ng crops, sinusubaybayan ang weather-driven mutations, at nag-aani sa pinakamataas na ripeness. Ang GardenHorizons.org ay independiyenteng fan resource na nagpapaliwanag ng calculator, mutation data, at verification status sa isang lugar.',
    'Garden Horizons là trò chơi nông trại trên Roblox nơi bạn trồng cây, theo dõi đột biến do thời tiết và thu hoạch ở độ chín cao nhất. GardenHorizons.org là tài nguyên fan độc lập giải thích máy tính giá trị cây, dữ liệu đột biến và trạng thái xác minh trong một nơi.'
  );
  const directAnswer = [
    loc(
      locale,
      `Garden Horizons is a Roblox farming game built around planting seeds, timing harvests across ripeness stages, and chasing weather-based mutations. GardenHorizons.org is an independent fan resource that explains the crop value calculator, mutation multipliers, weather mappings, seed costs, codes, and stock cycles in one place. All numeric values currently come from community-reported legacy data and are labeled Community Reported until an in-game test is recorded. Check the verification status before relying on a value.`,
      `Ang Garden Horizons ay isang Roblox farming game na nakatuon sa pagtatanim, tamang oras ng pag-ani sa mga ripeness stage, at paghabol sa weather-based mutations. Ang GardenHorizons.org ay independiyenteng fan resource na nagpapaliwanag ng calculator, mutation multipliers, weather mappings, seed costs, codes, at stock cycles. Lahat ng numeric values ay mula sa community-reported na legacy data at may label na Community Reported hanggang may naitalang in-game test. Tingnan ang verification status bago umasa sa isang value.`,
      `Garden Horizons là trò chơi nông trại trên Roblox xoay quanh việc trồng hạt, canh thời điểm thu hoạch qua các giai đoạn chín và theo đuổi đột biến do thời tiết. GardenHorizons.org là tài nguyên fan độc lập giải thích máy tính giá trị cây, hệ số đột biến, ánh xạ thời tiết, giá hạt giống, mã code và chu kỳ cửa hàng. Mọi giá trị số hiện lấy từ dữ liệu cũ do cộng đồng báo cáo và được gắn nhãn Community Reported cho đến khi có kiểm thử trong game. Hãy xem trạng thái xác minh trước khi dựa vào một giá trị.`
    )
  ];
  const keyFacts = `<div class="container">${keyFactsTable([
    [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))],
    [uiText('dataStatus', locale), escapeHtml(ctx.data.meta.data_status)],
    [loc(locale, 'Active Codes Listed', 'Nakatalang Aktibong Code', 'Mã Code Đang Hoạt Động'), `${activeCount} (${escapeHtml(statusLabel('community_reported'))})`],
    [loc(locale, 'Plants Documented', 'Nakatalang Halaman', 'Cây Được Ghi Nhận'), String(ctx.data.plants.length)],
    [loc(locale, 'Mutations Documented', 'Nakatalang Mutations', 'Đột Biến Được Ghi Nhận'), String(ctx.data.mutations.length)],
    [uiText('lastVerified', locale), escapeHtml(ctx.data.meta.last_verification ? formatDate(ctx.data.meta.last_verification) : uiText('notRecorded', locale))]
  ])}</div>`;

  const mainHtml = `<main>
    <section id="hero" class="hero-section">
      <div class="container">
        <div class="hero-content">
          <div class="hero-text">
            <span class="badge">${escapeHtml(heroBadge)}</span>
            <h1><span class="text-green">Garden</span> <span class="text-orange">Horizons</span></h1>
            <p>${escapeHtml(heroIntro)}</p>
            <div class="hero-actions">
              <a href="https://www.roblox.com/games/130594398886540/Garden-Horizons" target="_blank" rel="noopener" class="btn btn-primary btn-large">${escapeHtml(loc(locale, 'Join Garden Horizons', 'Sumali sa Garden Horizons', 'Chơi Garden Horizons'))}</a>
              <a href="${localizedHref('/calculator/', locale)}" class="btn btn-secondary btn-large">${escapeHtml(loc(locale, 'Open Calculator', 'Buksan ang Calculator', 'Mở Máy Tính'))}</a>
            </div>
          </div>
          <div class="hero-image">
            <img src="/hero.webp" alt="Garden Horizons gameplay with crops, weather events and mutations" width="600" height="400" loading="eager">
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="mythical-banner-section">
      <div class="container">
        <div class="mythical-banner">
          <div class="banner-content">
            <span class="banner-badge">${escapeHtml(statusLabel('community_reported'))}</span>
            <h2 class="banner-title">
              <span>${escapeHtml(loc(locale, 'The Mythical Update', 'Ang Mythical Update', 'Bản Cập Nhật Mythical'))}</span>
              <a href="${localizedHref('/updates/', locale)}" class="mythical-title-link"><span>${escapeHtml(uiText('related', locale).split(' ')[0] === 'Mga' ? 'Detalye' : loc(locale, 'Details', 'Detalye', 'Chi Tiết'))}</span><span>→</span></a>
            </h2>
            <p class="banner-description">${escapeHtml(loc(locale,
              'The legacy Updates page reported this update on March 14, 2026. Event details are community-reported and not independently verified.',
              'Iniulat ng lumang Updates page ang update na ito noong Marso 14, 2026. Community-reported ang mga detalye at hindi independiyenteng beripikado.',
              'Trang Updates cũ báo cáo bản cập nhật này vào ngày 14 tháng 3 năm 2026. Chi tiết do cộng đồng báo cáo và chưa được xác minh độc lập.'))}</p>
            <div class="banner-actions">
              <a href="${localizedHref('/updates/', locale)}" class="btn btn-primary">${escapeHtml(loc(locale, 'Read Updates', 'Basahin ang Updates', 'Xem Cập Nhật'))}</a>
              <a href="${localizedHref('/codes/', locale)}" class="btn btn-secondary">${escapeHtml(loc(locale, 'View Codes', 'Tingnan ang Codes', 'Xem Mã Code'))}</a>
            </div>
          </div>
          <div class="banner-visual">
            <img src="/update.png" alt="The Mythical Update reported banner for Garden Horizons" width="400" height="300" class="banner-image" loading="lazy">
          </div>
        </div>
      </div>
    </section>

    <section class="quick-nav-section">
      <div class="container">
        <div class="quick-nav-grid">
          <a href="${localizedHref('/calculator/', locale)}" class="quick-nav-card calculator-card"><div class="quick-nav-icon" aria-hidden="true">💰</div><h3>${escapeHtml(loc(locale, 'Calculator', 'Calculator', 'Máy Tính'))}</h3><p>${escapeHtml(loc(locale, 'Value & profit', 'Halaga at kita', 'Giá trị & lợi nhuận'))}</p><span class="quick-nav-badge">${escapeHtml(loc(locale, 'Popular', 'Sikat', 'Phổ Biến'))}</span></a>
          <a href="${localizedHref('/stock/', locale)}" class="quick-nav-card stock-card"><div class="quick-nav-icon" aria-hidden="true">📊</div><h3>${escapeHtml(loc(locale, 'Live Stock', 'Live Stock', 'Kho Hàng'))}</h3><p>${escapeHtml(loc(locale, 'Stream & restock cycle', 'Stream at restock cycle', 'Luồng & chu kỳ nhập hàng'))}</p><span class="quick-nav-badge">${escapeHtml(loc(locale, '5-min cycle', '5-min cycle', 'Chu kỳ 5 phút'))}</span></a>
          <a href="${localizedHref('/codes/', locale)}" class="quick-nav-card codes-card"><div class="quick-nav-icon" aria-hidden="true">🎁</div><h3>${escapeHtml(loc(locale, 'Codes', 'Mga Code', 'Mã Code'))}</h3><p>${escapeHtml(loc(locale, 'Free rewards', 'Libreng gantimpala', 'Phần thưởng miễn phí'))}</p><span class="quick-nav-badge">${activeCount} ${escapeHtml(loc(locale, 'Active', 'Aktibo', 'Hoạt Động'))}</span></a>
          <a href="${localizedHref('/adminabuse/', locale)}" class="quick-nav-card event-card"><div class="quick-nav-icon" aria-hidden="true">⚡</div><h3>Admin Abuse</h3><p>${escapeHtml(loc(locale, 'Event status', 'Status ng event', 'Trạng thái sự kiện'))}</p><span class="quick-nav-badge">${escapeHtml(loc(locale, 'Date TBA', 'Petsa TBA', 'Ngày TBA'))}</span></a>
          <a href="${localizedHref('/mutations/', locale)}" class="quick-nav-card mutations-card"><div class="quick-nav-icon" aria-hidden="true">🧬</div><h3>Mutations</h3><p>${escapeHtml(loc(locale, 'Crop variants', 'Mga variant ng crop', 'Biến thể cây trồng'))}</p></a>
          <a href="${localizedHref('/secrets/', locale)}" class="quick-nav-card secrets-card"><div class="quick-nav-icon" aria-hidden="true">🔍</div><h3>${escapeHtml(loc(locale, 'Secrets', 'Mga Lihim', 'Bí Mật'))}</h3><p>${escapeHtml(loc(locale, 'Hidden content', 'Nakatagong content', 'Nội dung ẩn'))}</p></a>
        </div>
      </div>
    </section>

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFacts}
      </div>
    </section>

    <section id="features" class="features-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'Features about Garden Horizons', 'Mga Feature ng Garden Horizons', 'Tính Năng Của Garden Horizons'))}</h2>
          <p>${escapeHtml(loc(locale, 'A living farming world where timing, weather, and mutations shape every harvest.', 'Isang buhay na farming world kung saan ang timing, panahon, at mutations ang humuhubog sa bawat ani.', 'Thế giới nông trại sống động nơi thời điểm, thời tiết và đột biến định hình mỗi vụ thu hoạch.'))}</p>
        </div>
        <div class="features-grid">
          <div class="feature-card shop-card">
            <div class="card-icon">⏱️</div>
            <h3>${escapeHtml(loc(locale, 'The 5-Minute Rush', 'Ang 5-Minute Rush', 'Nhịp 5 Phút'))}</h3>
            <p>${escapeHtml(loc(locale,
              'Community reports describe a fast shop cycle with 5-minute restocks at Bill\'s Seed Shop and Molly\'s Gear Shop. These timers are a visual aid, not an official game clock.',
              'Ayon sa community reports, mabilis ang shop cycle na may 5-minutong restock sa Bill\'s Seed Shop at Molly\'s Gear Shop. Ang mga timer na ito ay visual aid lamang, hindi opisyal na game clock.',
              'Báo cáo cộng đồng mô tả chu kỳ cửa hàng nhanh với 5 phút nhập hàng tại Bill\'s Seed Shop và Molly\'s Gear Shop. Các bộ đếm này chỉ là hỗ trợ hình ảnh, không phải đồng hồ chính thức của game.'))}</p>
            <div class="shop-status">
              <div class="shop-item"><div><strong>🌱 Bill's Seed Shop</strong></div><div class="timer-badge" id="seed-timer">05:00</div></div>
              <div class="shop-item"><div><strong>🔧 Molly's Gear Shop</strong></div><div class="timer-badge text-orange" id="gear-timer">05:00</div></div>
            </div>
          </div>
          <div class="feature-card">
            <div class="card-icon">🌫️</div>
            <h3>${escapeHtml(loc(locale, 'Dynamic Weather', 'Dynamic na Panahon', 'Thời Tiết Động'))}</h3>
            <p>${escapeHtml(loc(locale, 'Community-reported weather mappings: ', 'Community-reported na weather mappings: ', 'Ánh xạ thời tiết do cộng đồng báo cáo: '))}${escapeHtml(weatherText)}. ${escapeHtml(loc(locale, 'All multipliers are Community Reported.', 'Lahat ng multipliers ay Community Reported.', 'Tất cả hệ số đều là Community Reported.'))}</p>
          </div>
          <div class="feature-card">
            <div class="card-icon">📖</div>
            <h3>${escapeHtml(loc(locale, 'Flora Diary & Progression', 'Flora Diary at Progression', 'Nhật Ký Hệ Thực Vật & Tiến Trình'))}</h3>
            <p>${escapeHtml(loc(locale,
              'Community pages describe a Flora Diary, quests, and leaderboards. Check the official Roblox listing for the current feature set; this site focuses on verifiable data and clearly labeled estimates.',
              'Inilalarawan ng community pages ang Flora Diary, quests, at leaderboards. Tingnan ang opisyal na Roblox listing para sa kasalukuyang features; nakatutok ang site na ito sa data na may label at malinaw na estimates.',
              'Các trang cộng đồng mô tả Nhật ký hệ thực vật, nhiệm vụ và bảng xếp hạng. Hãy xem trang Roblox chính thức để biết bộ tính năng hiện tại; trang này tập trung vào dữ liệu có nhãn và ước tính rõ ràng.'))}</p>
          </div>
        </div>
      </div>
    </section>

    <section id="what-is" class="what-is-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'What is Garden Horizons?', 'Ano ang Garden Horizons?', 'Garden Horizons là gì?'))}</h2>
          <p>${escapeHtml(loc(locale, 'A Roblox farming adventure where every harvest decision matters.', 'Isang Roblox farming adventure kung saan mahalaga ang bawat desisyon sa pag-ani.', 'Một cuộc phiêu lưu nông trại trên Roblox nơi mỗi quyết định thu hoạch đều quan trọng.'))}</p>
        </div>
        <div class="what-is-content">
          <p>${escapeHtml(loc(locale,
            `Garden Horizons is a Roblox farming experience where you choose a plot, plant seeds, and grow crops through ripeness stages. The legacy calculations list these stages as ${growthSummary}, all Community Reported and not independently verified in-game.`,
            `Ang Garden Horizons ay isang Roblox farming experience kung saan pumipili ka ng plot, nagtatanim, at nagpapalaki ng crops sa mga ripeness stage. Nakatala sa legacy calculations ang mga stage na ${growthSummary}, lahat Community Reported at hindi pa independiyenteng beripikado in-game.`,
            `Garden Horizons là trải nghiệm nông trại trên Roblox nơi bạn chọn mảnh đất, gieo hạt và trồng cây qua các giai đoạn chín. Các tính toán cũ ghi các giai đoạn là ${growthSummary}, tất cả đều Community Reported và chưa được xác minh độc lập trong game.`))}</p>
          <p>${escapeHtml(loc(locale,
            `Weather is tied to mutations in the unified dataset: ${weatherText}. Every mutation multiplier is currently Community Reported, so treat calculator results as estimates until tests are recorded.`,
            `Nakakonekta ang panahon sa mutations sa unified dataset: ${weatherText}. Lahat ng mutation multipliers ay kasalukuyang Community Reported, kaya ituring na estimate ang calculator results hanggang may naitalang pagsubok.`,
            `Thời tiết gắn với đột biến trong bộ dữ liệu thống nhất: ${weatherText}. Mọi hệ số đột biến hiện là Community Reported, vì vậy hãy coi kết quả máy tính là ước tính cho đến khi có kiểm thử được ghi nhận.`))}</p>
          <p>${escapeHtml(loc(locale,
            'The game page and community reports also mention a Flora Diary, quests, and leaderboards. This fan site does not claim those features as independently verified; it records the data and links to sources.',
            'Binabanggit din ng game page at community reports ang Flora Diary, quests, at leaderboards. Hindi inaangkin ng fan site na ito na independiyenteng beripikado ang mga feature na iyon; itinatala nito ang data at mga source.',
            'Trang game và báo cáo cộng đồng cũng nhắc đến Nhật ký hệ thực vật, nhiệm vụ và bảng xếp hạng. Trang fan này không tuyên bố các tính năng đó đã được xác minh độc lập; trang chỉ ghi dữ liệu và liên kết nguồn.'))}</p>
        </div>
      </div>
    </section>

    <section id="how-to" class="how-to-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'How to Play Garden Horizons', 'Paano Maglaro ng Garden Horizons', 'Cách Chơi Garden Horizons'))}</h2>
          <p>${escapeHtml(loc(locale, 'Three steps to start farming, with seed costs labeled as reported values.', 'Tatlong hakbang para magsimulang magtanim, na may seed costs na may label na reported values.', 'Ba bước để bắt đầu trồng trọt, với giá hạt giống được ghi là giá trị báo cáo.'))}</p>
        </div>
        <div class="steps-container">
          <div class="step-card">
            <div class="step-number">1</div>
            <h3>${escapeHtml(loc(locale, 'Choose & Plant', 'Pumili at Magtanim', 'Chọn & Trồng'))}</h3>
            <p>${escapeHtml(loc(locale,
              `Choose a plot and buy starter seeds. The legacy data lists ${carrot ? carrot.name : 'Carrot'} seed cost at ${carrot ? carrot.seed_cost : 20} Shillings (Community Reported).`,
              `Pumili ng plot at bumili ng starter seeds. Nakatala sa legacy data ang ${carrot ? carrot.name : 'Carrot'} seed cost na ${carrot ? carrot.seed_cost : 20} Shillings (Community Reported).`,
              `Chọn mảnh đất và mua hạt giống khởi đầu. Dữ liệu cũ ghi giá hạt ${carrot ? carrot.name : 'Carrot'} là ${carrot ? carrot.seed_cost : 20} Shillings (Community Reported).`))}</p>
          </div>
          <div class="step-card">
            <div class="step-number">2</div>
            <h3>${escapeHtml(loc(locale, 'Tend & Ripen', 'Alagaan at Pahinugin', 'Chăm Sóc & Ủ Chín'))}</h3>
            <p>${escapeHtml(loc(locale,
              'Water crops and watch the ripeness stages. The legacy calculator applies 2× for Ripened and 3× for Lush; both multipliers are Community Reported.',
              'Diligan ang crops at panoorin ang ripeness stages. Naglalapat ang legacy calculator ng 2× sa Ripened at 3× sa Lush; parehong Community Reported ang multipliers.',
              'Tưới cây và theo dõi các giai đoạn chín. Máy tính cũ áp dụng 2× cho Ripened và 3× cho Lush; cả hai hệ số đều là Community Reported.'))}</p>
          </div>
          <div class="step-card">
            <div class="step-number">3</div>
            <h3>${escapeHtml(loc(locale, 'Harvest & Expand', 'Mag-ani at Palawakin', 'Thu Hoạch & Mở Rộng'))}</h3>
            <p>${escapeHtml(loc(locale,
              `Harvest at peak ripeness, sell, and reinvest. Reported seed costs include ${banana ? banana.name : 'Banana'} ${banana ? banana.seed_cost : 30000} and ${plum ? plum.name : 'Plum'} ${plum ? plum.seed_cost : 60000} Shillings. Use the calculator to compare estimated profit.`,
              `Mag-ani sa pinakamataas na ripeness, magbenta, at mag-reinvest. Kasama sa reported seed costs ang ${banana ? banana.name : 'Banana'} ${banana ? banana.seed_cost : 30000} at ${plum ? plum.name : 'Plum'} ${plum ? plum.seed_cost : 60000} Shillings. Gamitin ang calculator para ihambing ang estimated profit.`,
              `Thu hoạch khi chín tối đa, bán và tái đầu tư. Giá hạt được báo cáo gồm ${banana ? banana.name : 'Banana'} ${banana ? banana.seed_cost : 30000} và ${plum ? plum.name : 'Plum'} ${plum ? plum.seed_cost : 60000} Shillings. Dùng máy tính để so sánh lợi nhuận ước tính.`))}</p>
          </div>
        </div>
      </div>
    </section>

    <section id="why" class="why-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'Why Garden Horizons?', 'Bakit Garden Horizons?', 'Vì Sao Garden Horizons?'))}</h2>
          <p>${escapeHtml(loc(locale, 'Strategy, timing, and a mutation system that keeps farms varied.', 'Strategy, timing, at mutation system na nagpapabago sa bawat farm.', 'Chiến thuật, thời điểm và hệ thống đột biến khiến mỗi trang trại khác biệt.'))}</p>
        </div>
        <div class="why-grid">
          <div class="why-card"><div class="why-icon">⚡</div><h3>${escapeHtml(loc(locale, 'Fast-Paced Economy', 'Mabilis na Economy', 'Kinh Tế Nhanh'))}</h3><p>${escapeHtml(loc(locale, 'Community reports describe 5-minute shop cycles and limited stock. Check the current stock in-game or on the embedded stream.', 'Ayon sa community reports, 5-minuto ang shop cycles at limitado ang stock. Tingnan ang kasalukuyang stock in-game o sa embedded stream.', 'Báo cáo cộng đồng mô tả chu kỳ cửa hàng 5 phút và hàng có hạn. Hãy kiểm tra hàng hiện tại trong game hoặc trên luồng nhúng.'))}</p></div>
          <div class="why-card"><div class="why-icon">📈</div><h3>${escapeHtml(loc(locale, 'Ripeness Strategy', 'Strategy sa Ripeness', 'Chiến Lược Độ Chín'))}</h3><p>${escapeHtml(loc(locale, 'Each ripeness stage changes estimated value. Decide whether to harvest early or wait for the Lush multiplier.', 'Nagbabago ang estimated value sa bawat ripeness stage. Magpasya kung mag-aani agad o maghihintay sa Lush multiplier.', 'Mỗi giai đoạn chín thay đổi giá trị ước tính. Hãy quyết định thu hoạch sớm hay chờ hệ số Lush.'))}</p></div>
          <div class="why-card"><div class="why-icon">🎓</div><h3>${escapeHtml(loc(locale, 'Flora Diary', 'Flora Diary', 'Nhật Ký Hệ Thực Vật'))}</h3><p>${escapeHtml(loc(locale, 'Community pages mention botanical facts and diary entries. Use the official game page for the current in-game text.', 'Binabanggit ng community pages ang botanical facts at diary entries. Gamitin ang opisyal na game page para sa kasalukuyang in-game text.', 'Các trang cộng đồng nhắc đến kiến thức thực vật và mục nhật ký. Hãy dùng trang game chính thức cho nội dung trong game hiện tại.'))}</p></div>
          <div class="why-card"><div class="why-icon">🎲</div><h3>Mutation System</h3><p>${escapeHtml(loc(locale,
            `Weather triggers documented mutations such as ${weatherText}. These mappings are Community Reported and may change with updates.`,
            `Nagti-trigger ang weather ng mga dokumentadong mutation tulad ng ${weatherText}. Community Reported ang mga mapping na ito at maaaring magbago sa updates.`,
            `Thời tiết kích hoạt các đột biến được ghi nhận như ${weatherText}. Các ánh xạ này là Community Reported và có thể thay đổi theo bản cập nhật.`))}</p></div>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'How often do shops restock?', 'Gaano kadalas nagre-restock ang shops?', 'Bao lâu cửa hàng nhập hàng?'),
    a: `<p>${escapeHtml(loc(locale, 'Community reports say Bill\'s Seed Shop and Molly\'s Gear Shop restock every 5 minutes. This site does not have an official live feed; check in-game or the stream page.', 'Ayon sa community reports, nagre-restock ang Bill\'s Seed Shop at Molly\'s Gear Shop tuwing 5 minuto. Walang opisyal na live feed ang site na ito; tingnan in-game o sa stock page.', 'Báo cáo cộng đồng nói Bill\'s Seed Shop và Molly\'s Gear Shop nhập hàng mỗi 5 phút. Trang này không có nguồn trực tiếp chính thức; hãy kiểm tra trong game hoặc trang kho hàng.'))}</p>`
  },
  {
    q: loc(locale, 'What do weather events do?', 'Ano ang ginagawa ng weather events?', 'Sự kiện thời tiết có tác dụng gì?'),
    a: `<p>${escapeHtml(loc(locale, 'The legacy mapping is: ', 'Ang legacy mapping ay: ', 'Ánh xạ cũ là: '))}${escapeHtml(weatherText)}. ${escapeHtml(loc(locale, 'These are Community Reported, not in-game verified.', 'Ang mga ito ay Community Reported, hindi in-game verified.', 'Đây là Community Reported, chưa được xác minh trong game.'))}</p>`
  },
  {
    q: loc(locale, 'What is the Lush ripeness stage?', 'Ano ang Lush ripeness stage?', 'Giai đoạn chín Lush là gì?'),
    a: `<p>${escapeHtml(loc(locale,
      'In the legacy calculator, Lush is the highest ripeness stage at 3× selling value. That multiplier is Community Reported; check the verification page for test status.',
      'Sa legacy calculator, ang Lush ay pinakamataas na ripeness stage na may 3× selling value. Community Reported ang multiplier na iyon; tingnan ang verification page para sa test status.',
      'Trong máy tính cũ, Lush là giai đoạn chín cao nhất với giá bán 3×. Hệ số đó là Community Reported; xem trang xác minh để biết trạng thái kiểm thử.'))}</p>`
  },
  {
    q: loc(locale, 'Is Garden Horizons free to play?', 'Libre ba ang Garden Horizons?', 'Garden Horizons có miễn phí không?'),
    a: `<p>${escapeHtml(loc(locale,
      'The official Roblox listing is free to join. Optional in-game purchases may exist; check the official listing for current details.',
      'Libreng sumali ang opisyal na Roblox listing. Maaaring may optional na in-game purchases; tingnan ang opisyal na listing para sa kasalukuyang detalye.',
      'Trang Roblox chính thức cho phép tham gia miễn phí. Có thể có giao dịch mua tùy chọn trong game; hãy xem trang chính thức để biết chi tiết hiện tại.'))}</p>`
  },
  {
    q: loc(locale, 'Are the numbers on this site verified?', 'Beripikado ba ang mga numero sa site na ito?', 'Các con số trên trang này đã được xác minh chưa?'),
    a: `<p>${escapeHtml(loc(locale,
      'Not yet. Current numeric values are Community Reported and no in-game test has been recorded. See the verification page for the test queue.',
      'Hindi pa. Ang kasalukuyang numeric values ay Community Reported at wala pang naitalang in-game test. Tingnan ang verification page para sa test queue.',
      'Chưa. Các giá trị số hiện tại là Community Reported và chưa có kiểm thử trong game nào được ghi nhận. Xem trang xác minh để biết hàng đợi kiểm thử.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyVerification(ctx, locale, {
  sourceIds: ['fandom-wiki', 'legacy-site-content'],
  knownExceptions: loc(
    locale,
    'The legacy page repeated unverified claims (such as official status, live update dates, and player counts). Those claims were removed; this page now presents only labeled legacy data and links.',
    'Inuulit ng lumang page ang mga hindi beripikadong claim (tulad ng official status, live update dates, at player counts). Tinanggal ang mga claim na iyon; ipinapakita na lang ng page na ito ang may label na legacy data at mga link.',
    'Trang cũ lặp lại các tuyên bố chưa xác minh (như trạng thái chính thức, ngày cập nhật trực tiếp và số người chơi). Các tuyên bố đó đã được gỡ bỏ; trang này hiện chỉ trình bày dữ liệu cũ có nhãn và liên kết.'
  )
})}
${legacyRelated(ctx, locale, [
  { href: '/calculator/', en: { title: 'Crop Value Calculator', description: 'Estimate crop values with ripeness and mutation multipliers' }, ph: { title: 'Calculator ng Halaga', description: 'Tantyahin ang halaga ng crop gamit ang ripeness at mutation multipliers' }, vn: { title: 'Máy Tính Giá Trị Cây', description: 'Ước tính giá trị cây với hệ số độ chín và đột biến' } },
  { href: '/mutations/', en: { title: 'Mutation Database', description: `All ${ctx.data.mutations.length} community-reported mutations and combinations` }, ph: { title: 'Database ng Mutations', description: `Lahat ng ${ctx.data.mutations.length} community-reported mutations at combinations` }, vn: { title: 'Cơ Sở Dữ Liệu Đột Biến', description: `Toàn bộ ${ctx.data.mutations.length} đột biến và tổ hợp do cộng đồng báo cáo` } },
  { href: '/plants/', en: { title: 'Plant Database', description: 'Searchable crop values, costs, and growth stages' }, ph: { title: 'Database ng Halaman', description: 'Maaaring hanaping crop values, costs, at growth stages' }, vn: { title: 'Cơ Sở Dữ Liệu Cây', description: 'Tra cứu giá trị, chi phí và giai đoạn sinh trưởng' } },
  { href: '/data/verification/', en: { title: 'Verification Status', description: 'What is verified, community reported, or still pending' }, ph: { title: 'Status ng Beripikasyon', description: 'Ano ang verified, community reported, o pending pa' }, vn: { title: 'Trạng Thái Xác Minh', description: 'Nội dung nào đã xác minh, cộng đồng báo cáo hoặc còn chờ' } }
])}
  </main>`;

  const visibleFaq = [
    { q: loc(locale, 'How often do shops restock?', 'Gaano kadalas nagre-restock ang shops?', 'Bao lâu cửa hàng nhập hàng?'), a: loc(locale, 'Community reports say Bill\'s Seed Shop and Molly\'s Gear Shop restock every 5 minutes. This site does not have an official live feed.', 'Ayon sa community reports, nagre-restock ang Bill\'s Seed Shop at Molly\'s Gear Shop tuwing 5 minuto. Walang opisyal na live feed ang site na ito.', 'Báo cáo cộng đồng nói các cửa hàng nhập hàng mỗi 5 phút. Trang này không có nguồn trực tiếp chính thức.') },
    { q: loc(locale, 'What do weather events do?', 'Ano ang ginagawa ng weather events?', 'Sự kiện thời tiết có tác dụng gì?'), a: `${loc(locale, 'The legacy mapping is: ', 'Ang legacy mapping ay: ', 'Ánh xạ cũ là: ')}${weatherText}. ${loc(locale, 'These are Community Reported.', 'Ang mga ito ay Community Reported.', 'Đây là Community Reported.')}` },
    { q: loc(locale, 'What is the Lush ripeness stage?', 'Ano ang Lush ripeness stage?', 'Giai đoạn chín Lush là gì?'), a: loc(locale, 'In the legacy calculator, Lush is the highest ripeness stage at 3× selling value. That multiplier is Community Reported.', 'Sa legacy calculator, ang Lush ay pinakamataas na ripeness stage na may 3× selling value. Community Reported ang multiplier na iyon.', 'Trong máy tính cũ, Lush là giai đoạn chín cao nhất với giá bán 3×. Hệ số đó là Community Reported.') },
    { q: loc(locale, 'Is Garden Horizons free to play?', 'Libre ba ang Garden Horizons?', 'Garden Horizons có miễn phí không?'), a: loc(locale, 'The official Roblox listing is free to join. Optional in-game purchases may exist.', 'Libreng sumali ang opisyal na Roblox listing. Maaaring may optional na in-game purchases.', 'Trang Roblox chính thức cho phép tham gia miễn phí. Có thể có giao dịch mua tùy chọn.') }
  ];
  const finalJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(route, title, metaDescription, locale),
      faqJsonLd(visibleFaq),
      {
        '@type': 'WebSite',
        '@id': `${BASE_URL}/#website`,
        url: `${BASE_URL}/`,
        name: 'GardenHorizons.org',
        inLanguage: locale === 'ph' ? 'tl' : locale === 'vn' ? 'vi' : 'en'
      }
    ]
  };

  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: finalJsonLd,
    mainHtml,
    locale,
    footerExtra: locale === 'en' ? HOME_FOOTER_EXTRA : ''
  });
}

function renderCodes(ctx, locale, route) {
  const title = loc(locale, 'Active Codes | Garden Horizons', 'Mga Aktibong Code | Garden Horizons', 'Mã Code Đang Hoạt Động | Garden Horizons');
  const metaDescription = loc(
    locale,
    'Garden Horizons code status from the legacy archive: active codes are Community Reported and not re-verified in-game; expired codes are kept for reference.',
    'Status ng mga code sa Garden Horizons mula sa legacy archive: ang aktibong code ay Community Reported at hindi pa re-verified in-game; nakalista ang expired codes para sa reference.',
    'Trạng thái mã code Garden Horizons từ kho lưu trữ cũ: mã đang hoạt động là Community Reported và chưa được xác minh lại trong game; mã hết hạn được giữ để tham khảo.'
  );
  const active = activeCodes(ctx);
  const expired = expiredCodes(ctx);
  const activeNames = active.map((entry) => entry.code).join(', ') || loc(locale, 'none listed', 'wala sa listahan', 'không có');
  const conflicting = ctx.data.codes.filter((entry) => entry.verification_status === 'conflicting').map((entry) => entry.code);
  const copyLabel = loc(locale, 'Copy', 'Kopyahin', 'Sao Chép');
  const copiedLabel = loc(locale, 'Copied!', 'Nakopya!', 'Đã sao chép!');
  const failedLabel = loc(locale, 'Failed', 'Nabigo', 'Thất bại');

  const directAnswer = [
    loc(
      locale,
      `The Codes page currently lists ${active.length} active code (${activeNames}), carried over from the legacy page as Community Reported. It has not been re-verified in-game and may already be expired. Expired codes remain listed as an archive, and ${conflicting.length ? `the reward for code ${conflicting.join(', ')} is marked ${statusLabel('conflicting')}` : 'no reward conflicts are currently recorded'}. Codes are case-sensitive and redeemed inside Garden Horizons; check the game before relying on any code.`,
      `Nakalista sa Codes page ang ${active.length} aktibong code (${activeNames}), mula sa lumang page bilang Community Reported. Hindi pa ito re-verified in-game at maaaring expired na. Nananatiling nakalista ang expired codes bilang archive, at ${conflicting.length ? `ang reward ng code ${conflicting.join(', ')} ay may label na ${statusLabel('conflicting')}` : 'walang reward conflict na nakatala'}. Case-sensitive ang codes at nire-redeem sa loob ng Garden Horizons; tingnan ang laro bago umasa sa anumang code.`,
      `Trang Codes hiện liệt kê ${active.length} mã đang hoạt động (${activeNames}), kế thừa từ trang cũ dưới nhãn Community Reported. Mã chưa được xác minh lại trong game và có thể đã hết hạn. Mã hết hạn vẫn được lưu để tham khảo, và ${conflicting.length ? `phần thưởng của mã ${conflicting.join(', ')} được gắn nhãn ${statusLabel('conflicting')}` : 'hiện không có xung đột phần thưởng nào được ghi nhận'}. Mã phân biệt chữ hoa chữ thường và được nhập trong Garden Horizons; hãy kiểm tra trong game trước khi dựa vào bất kỳ mã nào.`
    )
  ];

  const activeCards = active.map((entry) => `
        <div class="active-code-card" id="code-${escapeHtml(entry.id)}">
          <div class="code-card-header">
            <h3 class="code-name">${escapeHtml(entry.code)}</h3>
            <button class="copy-button" type="button" data-copy-code="${escapeHtml(entry.code)}" data-copy-label="${escapeHtml(copyLabel)}" data-copied-label="${escapeHtml(copiedLabel)}" data-failed-label="${escapeHtml(failedLabel)}">${escapeHtml(copyLabel)}</button>
          </div>
          <div class="code-card-body">
            <div class="reward-display"><span class="reward-icon">🎁</span><span class="reward-amount">${escapeHtml(entry.reward)}</span></div>
            ${entry.description ? `<p class="code-card-description">${escapeHtml(entry.description)}</p>` : ''}
            <div class="code-card-footer">
              ${entry.added_date ? `<span class="added-date">${escapeHtml(loc(locale, 'Added', 'Idinagdag', 'Thêm'))} ${escapeHtml(entry.added_date)}</span>` : ''}
              ${statusBadge(entry.verification_status)}
            </div>
            ${(entry.notes || []).map((note) => `<p class="code-card-note">${escapeHtml(note)}</p>`).join('')}
          </div>
        </div>`).join('');

  const expiredCards = expired.map((entry) => `
        <div class="expired-code-card" id="code-${escapeHtml(entry.id)}">
          <div class="code-card-header">
            <h3 class="code-name">${escapeHtml(entry.code)}</h3>
            <span class="expired-badge">${escapeHtml(loc(locale, 'Expired', 'Expired', 'Hết hạn'))}</span>
          </div>
          <div class="code-card-body">
            <div class="reward-display"><span class="reward-icon">🎁</span><span class="reward-amount">${escapeHtml(entry.reward)}</span></div>
            ${entry.description ? `<p class="code-card-description">${escapeHtml(entry.description)}</p>` : ''}
            <div class="code-card-footer">
              ${entry.expired_date || entry.expired_label ? `<span class="added-date">${escapeHtml(loc(locale, 'Expired', 'Nag-expire', 'Hết hạn'))} ${escapeHtml(entry.expired_date || entry.expired_label)}</span>` : ''}
              ${statusBadge(entry.verification_status)}
            </div>
            ${(entry.notes || []).map((note) => `<p class="code-card-note">${escapeHtml(note)}</p>`).join('')}
          </div>
        </div>`).join('');

  const mainHtml = `<main>
    <section id="hero" class="hero-section" style="min-height: 50vh; padding-top: 100px; padding-bottom: 40px;">
      <div class="container">
        <div class="hero-content" style="grid-template-columns: 1fr; text-align: center; padding: 32px 24px;">
          <div class="hero-text" style="text-align: center;">
            <span class="badge">${escapeHtml(loc(locale, 'Community Reported', 'Community Reported', 'Community Reported'))}</span>
            <h1>Garden Horizons <span class="text-orange">Codes</span></h1>
            <p style="font-size: 1.1rem; margin-bottom: 24px;">${escapeHtml(loc(locale,
              'Code status carried over from the legacy archive with verification labels. Active status is not re-verified in-game.',
              'Status ng code mula sa lumang archive na may verification labels. Hindi pa re-verified in-game ang active status.',
              'Trạng thái mã kế thừa từ kho lưu trữ cũ kèm nhãn xác minh. Trạng thái hoạt động chưa được xác minh lại trong game.'))}</p>
            <div class="hero-actions"><a href="https://www.roblox.com/games/130594398886540/Garden-Horizons" target="_blank" rel="noopener" class="btn btn-primary btn-large">${escapeHtml(loc(locale, 'Play Garden Horizons', 'Maglaro ng Garden Horizons', 'Chơi Garden Horizons'))}</a></div>
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Active Codes', 'Aktibong Code', 'Mã Đang Hoạt Động'), String(active.length)],
          [loc(locale, 'Expired Codes', 'Expired Code', 'Mã Hết Hạn'), String(expired.length)],
          [loc(locale, 'Last Checked In-Game', 'Huling Sinuri In-Game', 'Lần Kiểm Tra Trong Game'), escapeHtml(uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')],
          [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))]
        ])}
      </div>
    </section>

    <section id="active-codes" class="features-section" style="padding: 60px 0;">
      <div class="container">
        <div class="section-header" style="margin-bottom: 48px;">
          <h2>${escapeHtml(loc(locale, 'Active Garden Horizons Codes', 'Mga Aktibong Code ng Garden Horizons', 'Mã Code Garden Horizons Đang Hoạt Động'))}</h2>
          <p>${escapeHtml(loc(locale, 'Carried over as Community Reported; status may be outdated.', 'Mula sa lumang page bilang Community Reported; maaaring luma na ang status.', 'Kế thừa dưới nhãn Community Reported; trạng thái có thể đã cũ.'))}</p>
        </div>
        <div class="active-codes-grid">${activeCards}</div>
      </div>
    </section>

    <section id="expired-codes" class="features-section" style="padding: 60px 0; background: rgba(0, 0, 0, 0.2);">
      <div class="container">
        <div class="section-header" style="margin-bottom: 48px;">
          <h2>${escapeHtml(loc(locale, 'Expired Garden Horizons Codes', 'Mga Expired na Code ng Garden Horizons', 'Mã Code Garden Horizons Đã Hết Hạn'))}</h2>
          <p>${escapeHtml(loc(locale, 'Kept as an archive of legacy reports. New codes are added only when a source is recorded.', 'Itinatago bilang archive ng mga lumang report. Dinadagdag lamang ang bagong code kapag may naitalang source.', 'Được giữ làm kho lưu trữ báo cáo cũ. Mã mới chỉ được thêm khi có nguồn được ghi nhận.'))}</p>
        </div>
        <div class="expired-codes-grid">${expiredCards}</div>
      </div>
    </section>

    <section id="what-is" class="what-is-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'What are Garden Horizons Codes?', 'Ano ang mga Code ng Garden Horizons?', 'Mã Code Garden Horizons là gì?'))}</h2></div>
        <div class="what-is-content">
          <p>${escapeHtml(loc(locale,
            'Codes are redeemable strings that may grant Shillings, seeds, or items. They are case-sensitive and entered in the game\'s Codes menu. The legacy page said new codes appear during updates and events; this site does not claim a fixed release schedule.',
            'Ang codes ay mga redeemable string na maaaring magbigay ng Shillings, seeds, o items. Case-sensitive ang mga ito at ipinapasok sa Codes menu ng laro. Sinabi ng lumang page na may bagong codes sa updates at events; hindi inaangkin ng site na ito ang fixed release schedule.',
            'Mã code là chuỗi có thể đổi lấy Shillings, hạt giống hoặc vật phẩm. Mã phân biệt chữ hoa chữ thường và được nhập trong menu Codes của game. Trang cũ nói mã mới xuất hiện trong cập nhật và sự kiện; trang này không khẳng định lịch phát hành cố định.'))}</p>
          <p>${escapeHtml(loc(locale,
            'Expired codes stay on this page for reference because old guides often still list them. The reward for 358 is marked Conflicting because two legacy pages gave different amounts.',
            'Nananatili sa page na ito ang expired codes para sa reference dahil madalas pa rin silang nakalista sa lumang guides. Ang reward ng 358 ay may label na Conflicting dahil magkaiba ang amount sa dalawang lumang page.',
            'Mã hết hạn vẫn ở lại trang này để tham khảo vì các hướng dẫn cũ thường vẫn liệt kê chúng. Phần thưởng của 358 được gắn nhãn Conflicting do hai trang cũ ghi số lượng khác nhau.'))}</p>
        </div>
      </div>
    </section>

    <section class="how-to-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'How to Redeem Codes', 'Paano Mag-redeem ng Codes', 'Cách Đổi Mã Code'))}</h2></div>
        <div class="steps-container">
          <div class="step-card"><div class="step-number">1</div><h3>${escapeHtml(loc(locale, 'Open the Game', 'Buksan ang Laro', 'Mở Trò Chơi'))}</h3><p>${escapeHtml(loc(locale, 'Launch Garden Horizons on Roblox and wait until your garden loads.', 'Buksan ang Garden Horizons sa Roblox at hintayin mag-load ang garden.', 'Khởi chạy Garden Horizons trên Roblox và chờ khu vườn tải xong.'))}</p></div>
          <div class="step-card"><div class="step-number">2</div><h3>${escapeHtml(loc(locale, 'Open Codes', 'Buksan ang Codes', 'Mở Codes'))}</h3><p>${escapeHtml(loc(locale, 'Open the Codes menu and type the code exactly as shown, in uppercase.', 'Buksan ang Codes menu at i-type nang eksakto ang code, sa uppercase.', 'Mở menu Codes và nhập mã đúng như hiển thị, bằng chữ in hoa.'))}</p></div>
          <div class="step-card"><div class="step-number">3</div><h3>${escapeHtml(loc(locale, 'Claim or Check', 'I-claim o I-check', 'Nhận hoặc Kiểm Tra'))}</h3><p>${escapeHtml(loc(locale, 'If a code fails, it may have expired; check whether the reward appears before assuming it worked.', 'Kung bumagsak ang code, maaaring expired na ito; tingnan kung lumitaw ang reward bago ipagpalagay na gumana.', 'Nếu mã không thành công, có thể mã đã hết hạn; hãy kiểm tra xem phần thưởng có xuất hiện không trước khi cho rằng mã hoạt động.'))}</p></div>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'Are these codes verified?', 'Beripikado ba ang mga code na ito?', 'Các mã này đã được xác minh chưa?'),
    a: `<p>${escapeHtml(loc(locale, 'No. The status comes from the legacy Codes page and is labeled Community Reported. No recent in-game check is recorded.', 'Hindi. Mula sa lumang Codes page ang status at may label na Community Reported. Walang naitalang kamakailang in-game check.', 'Chưa. Trạng thái lấy từ trang Codes cũ và được gắn nhãn Community Reported. Chưa có lần kiểm tra trong game gần đây nào được ghi nhận.'))}</p>`
  },
  {
    q: loc(locale, 'Why is code 358 marked Conflicting?', 'Bakit may label na Conflicting ang code 358?', 'Vì sao mã 358 bị gắn nhãn Conflicting?'),
    a: `<p>${escapeHtml(loc(locale, 'The legacy Secrets page said 2,000 Shillings while the legacy Codes page said 10,000 Shillings. The conflict is preserved instead of choosing one value silently.', 'Sinabi ng lumang Secrets page na 2,000 Shillings samantalang 10,000 Shillings naman sa lumang Codes page. Pinapanatili ang conflict sa halip na tahimik na pumili ng isang value.', 'Trang Secrets cũ ghi 2.000 Shillings trong khi trang Codes cũ ghi 10.000 Shillings. Xung đột được giữ lại thay vì âm thầm chọn một giá trị.'))}</p>`
  },
  {
    q: loc(locale, 'Do Garden Horizons codes expire?', 'Nag-expire ba ang mga code ng Garden Horizons?', 'Mã Garden Horizons có hết hạn không?'),
    a: `<p>${escapeHtml(loc(locale, 'Yes. Every code other than MONSTER on this page is already listed as expired, and even MONSTER may have expired since the legacy page was written.', 'Oo. Lahat ng code maliban sa MONSTER sa page na ito ay nakalista nang expired, at maging ang MONSTER ay maaaring expired na mula nang isulat ang lumang page.', 'Có. Mọi mã ngoài MONSTER trên trang này đều đã được liệt kê là hết hạn, và ngay cả MONSTER cũng có thể đã hết hạn kể từ khi trang cũ được viết.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyVerification(ctx, locale, {
  sourceIds: ['legacy-site-content'],
  knownExceptions: loc(locale,
    'The legacy page claimed a daily testing routine and listed CONSOLE, 358, and ADMIN as active in its SEO text while its own code cards marked them expired. Those stale claims were removed.',
    'Inaangkin ng lumang page na araw-araw sinusubok ang mga code at nakalista ang CONSOLE, 358, at ADMIN bilang active sa SEO text nito kahit expired na ang mga ito sa sarili nitong code cards. Tinanggal ang mga lumang claim na iyon.',
    'Trang cũ tuyên bố mã được "kiểm thử hàng ngày" và liệt kê CONSOLE, 358, ADMIN là đang hoạt động trong phần SEO dù thẻ mã của chính nó ghi đã hết hạn. Các tuyên bố cũ đó đã được gỡ bỏ.')
})}
${legacyRelated(ctx, locale, [
  { href: '/secrets/', en: { title: 'Secrets & Easter Eggs', description: 'Community-reported hidden areas and the code 358 mystery' }, ph: { title: 'Mga Lihim at Easter Eggs', description: 'Community-reported na nakatagong lugar at ang misteryo ng code 358' }, vn: { title: 'Bí Mật & Easter Egg', description: 'Khu vực ẩn do cộng đồng báo cáo và bí ẩn mã 358' } },
  { href: '/updates/', en: { title: 'Updates & Roadmap', description: 'Reported update timeline and unconfirmed roadmap' }, ph: { title: 'Updates at Roadmap', description: 'Reported timeline ng update at hindi kumpirmadong roadmap' }, vn: { title: 'Cập Nhật & Lộ Trình', description: 'Dòng thời gian được báo cáo và lộ trình chưa xác nhận' } },
  { href: '/data/verification/', en: { title: 'Verification Status', description: 'How Community Reported differs from Verified' }, ph: { title: 'Status ng Beripikasyon', description: 'Pagkakaiba ng Community Reported at Verified' }, vn: { title: 'Trạng Thái Xác Minh', description: 'Khác biệt giữa Community Reported và Verified' } },
  { href: '/feedback/', en: { title: 'Report a Code Change', description: 'Send a correction with evidence for review' }, ph: { title: 'Mag-report ng Code Change', description: 'Magpadala ng correction na may ebidensya para sa review' }, vn: { title: 'Báo Cáo Thay Đổi Mã', description: 'Gửi chỉnh sửa kèm bằng chứng để xem xét' } }
])}
  </main>`;

  const faqForSchema = [
    { q: loc(locale, 'Are these codes verified?', 'Beripikado ba ang mga code na ito?', 'Các mã này đã được xác minh chưa?'), a: loc(locale, 'No. The status comes from the legacy Codes page and is labeled Community Reported.', 'Hindi. Mula sa lumang Codes page ang status at may label na Community Reported.', 'Chưa. Trạng thái lấy từ trang Codes cũ và được gắn nhãn Community Reported.') },
    { q: loc(locale, 'Why is code 358 marked Conflicting?', 'Bakit may label na Conflicting ang code 358?', 'Vì sao mã 358 bị gắn nhãn Conflicting?'), a: loc(locale, 'The legacy Secrets page said 2,000 Shillings while the legacy Codes page said 10,000 Shillings.', 'Sinabi ng lumang Secrets page na 2,000 Shillings samantalang 10,000 Shillings sa lumang Codes page.', 'Trang Secrets cũ ghi 2.000 Shillings trong khi trang Codes cũ ghi 10.000 Shillings.') }
  ];
  const jsonLd = pageJsonLd(route, title, metaDescription, locale, [
    faqJsonLd(faqForSchema),
    {
      '@type': 'ItemList',
      name: title,
      itemListElement: active.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.code,
        description: entry.reward
      }))
    }
  ]);

  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd,
    mainHtml,
    locale,
    scripts: ['/assets/copy-code.js']
  });
}

function renderUpdates(ctx, locale, route) {
  const title = loc(locale, 'Updates & Roadmap | Garden Horizons', 'Updates at Roadmap | Garden Horizons', 'Cập Nhật & Lộ Trình | Garden Horizons');
  const metaDescription = loc(
    locale,
    'Garden Horizons update timeline and roadmap with honest labels: reported legacy updates, unconfirmed roadmap items, latest data changelog, and verification notes.',
    'Timeline ng updates at roadmap ng Garden Horizons na may tapat na label: reported legacy updates, hindi kumpirmadong roadmap, pinakabagong data changelog, at verification notes.',
    'Dòng thời gian cập nhật và lộ trình Garden Horizons với nhãn trung thực: cập nhật cũ được báo cáo, mục lộ trình chưa xác nhận, nhật ký thay đổi dữ liệu mới nhất và ghi chú xác minh.'
  );
  const latestChangelog = sortChangelog(ctx.data.dataChangeLog)[0];
  const directAnswer = [
    loc(
      locale,
      `The Updates page tracks Garden Horizons update information and site data changes. The reported Mythical Update dated March 14, 2026, the CONSOLE code release, and the launch-week player count come from the legacy community-reported page and are not independently verified. No game version has been recorded in the unified dataset yet. Roadmap items are community-reported speculation, not developer commitments; see the Data Changelog for recorded site changes.`,
      `Sinusubaybayan ng Updates page ang impormasyon tungkol sa updates ng Garden Horizons at mga pagbabago sa data ng site. Ang reported Mythical Update na may petsang Marso 14, 2026, ang CONSOLE code release, at ang launch-week player count ay mula sa lumang community-reported na page at hindi independiyenteng beripikado. Wala pang game version na naitala sa unified dataset. Ang roadmap items ay community-reported na haka-haka, hindi commitment ng developer; tingnan ang Data Changelog para sa naitalang pagbabago sa site.`,
      `Trang Updates theo dõi thông tin cập nhật Garden Horizons và các thay đổi dữ liệu của trang. Bản cập nhật Mythical được báo cáo ngày 14 tháng 3 năm 2026, lần phát hành mã CONSOLE và số người chơi tuần ra mắt lấy từ trang cũ do cộng đồng báo cáo và chưa được xác minh độc lập. Chưa có phiên bản game nào được ghi nhận trong bộ dữ liệu thống nhất. Các mục lộ trình là suy đoán do cộng đồng báo cáo, không phải cam kết của nhà phát triển; xem Lịch Sử Thay Đổi Dữ Liệu để biết thay đổi của trang.`
    )
  ];
  const timeline = [
    {
      date: '2026-03-14', icon: '🐙',
      title: loc(locale, 'Mythical Update (reported)', 'Mythical Update (reported)', 'Bản Cập Nhật Mythical (được báo cáo)'),
      desc: loc(locale,
        'The legacy Updates page described a Kraken event, IGMA agents, new plants, and new rewards. The page also called it "upcoming" on the same date, so the release status is ambiguous. Treat these details as Community Reported and unverified.',
        'Inilarawan ng lumang Updates page ang Kraken event, IGMA agents, bagong plants, at bagong rewards. Tinawag din itong "upcoming" sa parehong petsa, kaya hindi malinaw ang release status. Ituring na Community Reported at hindi beripikado ang mga detalye.',
        'Trang Updates cũ mô tả sự kiện Kraken, đặc vụ IGMA, cây mới và phần thưởng mới. Trang cũng gọi đây là "sắp tới" cùng ngày, nên trạng thái phát hành không rõ ràng. Hãy coi các chi tiết này là Community Reported và chưa xác minh.')
    },
    {
      date: '2026-03-07', icon: '✅',
      title: loc(locale, 'CONSOLE code release (reported)', 'CONSOLE code release (reported)', 'Phát hành mã CONSOLE (được báo cáo)'),
      desc: loc(locale,
        'The legacy page said CONSOLE went live on March 7, 2026 with 2× Royal Seed Pack and 2,500 Shillings. The current Codes archive lists CONSOLE as expired, so the code is no longer presented as active.',
        'Sinabi ng lumang page na naging live ang CONSOLE noong Marso 7, 2026 na may 2× Royal Seed Pack at 2,500 Shillings. Nakalista na ang CONSOLE bilang expired sa kasalukuyang Codes archive, kaya hindi na ito ipinapakita bilang active.',
        'Trang cũ nói CONSOLE ra mắt ngày 7 tháng 3 năm 2026 với 2× Royal Seed Pack và 2.500 Shillings. Kho Codes hiện tại ghi CONSOLE đã hết hạn, nên mã này không còn được trình bày là đang hoạt động.')
    },
    {
      date: '2026-02', icon: '🚀',
      title: loc(locale, 'Launch week (reported)', 'Launch week (reported)', 'Tuần ra mắt (được báo cáo)'),
      desc: loc(locale,
        'The legacy page claimed a six-figure day-one player count. That figure is community-reported and has no source attached, so it is not repeated as a verified fact.',
        'Inaangkin ng lumang page na anim na numerong player count noong unang araw. Community-reported ang bilang na iyon at walang source, kaya hindi ito inuulit bilang beripikadong fact.',
        'Trang cũ tuyên bố hơn 200.000 người chơi trong ngày đầu. Con số này do cộng đồng báo cáo và không có nguồn đính kèm, nên không được lặp lại như sự thật đã xác minh.')
    }
  ];
  const timelineHtml = timeline.map((entry) => `
        <div class="lore-item">
          <div class="lore-icon">${entry.icon}</div>
          <div class="lore-content">
            <h3>${escapeHtml(entry.title)}</h3>
            <p><strong>${escapeHtml(loc(locale, 'Date:', 'Petsa:', 'Ngày:'))}</strong> ${escapeHtml(entry.date)} | ${statusBadge('community_reported')}</p>
            <p>${escapeHtml(entry.desc)}</p>
          </div>
        </div>`).join('');

  const roadmap = [
    { quarter: 'Q2', color: '#8b5cf6', title: loc(locale, 'Ocean Expansion', 'Ocean Expansion', 'Mở Rộng Đại Dương'), desc: loc(locale, 'Reported speculation about ocean areas, underwater plants, and a boat merchant. Not confirmed by developers.', 'Reported na haka-haka tungkol sa ocean areas, underwater plants, at boat merchant. Hindi kumpirmado ng developers.', 'Suy đoán được báo cáo về khu vực đại dương, cây dưới nước và thương nhân thuyền. Chưa được nhà phát triển xác nhận.') },
    { quarter: 'Q2', color: '#8b5cf6', title: loc(locale, 'Mythical Seed Line', 'Mythical Seed Line', 'Dòng Hạt Mythical'), desc: loc(locale, 'Reported speculation about a Mythical rarity above Legendary. Not confirmed by developers.', 'Reported na haka-haka tungkol sa Mythical rarity sa itaas ng Legendary. Hindi kumpirmado ng developers.', 'Suy đoán được báo cáo về độ hiếm Mythical trên Legendary. Chưa được nhà phát triển xác nhận.') },
    { quarter: 'Q3', color: '#06b6d4', title: loc(locale, 'Cooperative Events', 'Cooperative Events', 'Sự Kiện Hợp Tác'), desc: loc(locale, 'Reported speculation about server-wide challenges and community goals. Not confirmed.', 'Reported na haka-haka tungkol sa server-wide challenges at community goals. Hindi kumpirmado.', 'Suy đoán được báo cáo về thử thách toàn máy chủ và mục tiêu cộng đồng. Chưa xác nhận.') },
    { quarter: 'Q3', color: '#06b6d4', title: loc(locale, 'Trading System', 'Trading System', 'Hệ Thống Giao Dịch'), desc: loc(locale, 'Reported speculation about player-to-player trading. Not confirmed.', 'Reported na haka-haka tungkol sa player-to-player trading. Hindi kumpirmado.', 'Suy đoán được báo cáo về giao dịch giữa người chơi. Chưa xác nhận.') },
    { quarter: 'Q4', color: '#f59e0b', title: loc(locale, 'Seasonal Events', 'Seasonal Events', 'Sự Kiện Theo Mùa'), desc: loc(locale, 'Reported speculation about holiday events and limited-time content. Not confirmed.', 'Reported na haka-haka tungkol sa holiday events at limited-time content. Hindi kumpirmado.', 'Suy đoán được báo cáo về sự kiện lễ hội và nội dung giới hạn. Chưa xác nhận.') },
    { quarter: 'Q4', color: '#f59e0b', title: loc(locale, 'Advanced Automation', 'Advanced Automation', 'Tự Động Hóa Nâng Cao'), desc: loc(locale, 'Reported speculation about auto-harvesters and smart irrigation. Not confirmed.', 'Reported na haka-haka tungkol sa auto-harvesters at smart irrigation. Hindi kumpirmado.', 'Suy đoán được báo cáo về máy thu hoạch tự động và tưới thông minh. Chưa xác nhận.') }
  ];
  const roadmapHtml = roadmap.map((item) => `
        <div class="expect-card" style="border-left: 4px solid ${item.color};">
          <div class="expect-number" style="background: ${item.color};">${item.quarter}</div>
          <div>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.desc)}</p>
          </div>
        </div>`).join('');

  const requests = [
    { icon: '🏠', title: loc(locale, 'Farm Customization', 'Customization ng Farm', 'Tùy Biến Trang Trại'), desc: loc(locale, 'Cosmetic items, fences, paths, and buildings to personalize a farm.', 'Cosmetic items, fences, paths, at buildings para i-personalize ang farm.', 'Vật phẩm trang trí, hàng rào, lối đi và công trình để cá nhân hóa trang trại.'), status: loc(locale, 'Under consideration (community)', 'Isinasaalang-alang (community)', 'Đang cân nhắc (cộng đồng)') },
    { icon: '👥', title: loc(locale, 'Co-op Farming', 'Co-op Farming', 'Trồng Trọt Hợp Tác'), desc: loc(locale, 'Invite friends to share plots and work on larger projects.', 'Mag-imbita ng friends para magbahagi ng plots at magtrabaho sa mas malalaking projects.', 'Mời bạn bè chia sẻ mảnh đất và cùng làm dự án lớn hơn.'), status: loc(locale, 'Requested (community)', 'Hiniling (community)', 'Được yêu cầu (cộng đồng)') },
    { icon: '🐄', title: loc(locale, 'Animals & Livestock', 'Mga Hayop at Livestock', 'Động Vật & Chăn Nuôi'), desc: loc(locale, 'Chickens, cows, and animal products beyond crops.', 'Chickens, cows, at animal products bukod sa crops.', 'Gà, bò và sản phẩm động vật ngoài cây trồng.'), status: loc(locale, 'Long-term request (community)', 'Long-term na kahilingan (community)', 'Yêu cầu dài hạn (cộng đồng)') },
    { icon: '📱', title: loc(locale, 'Mobile Optimization', 'Mobile Optimization', 'Tối Ưu Di Động'), desc: loc(locale, 'Better touch controls and mobile-friendly UI.', 'Mas mahusay na touch controls at mobile-friendly UI.', 'Điều khiển cảm ứng tốt hơn và giao diện thân thiện di động.'), status: loc(locale, 'Requested (community)', 'Hiniling (community)', 'Được yêu cầu (cộng đồng)') }
  ];
  const requestsHtml = requests.map((item) => `
        <div class="theory-card">
          <div class="theory-header"><span class="theory-icon">${item.icon}</span><h3>${escapeHtml(item.title)}</h3></div>
          <p>${escapeHtml(item.desc)}</p>
          <div style="margin-top: 12px; padding: 8px 12px; background: rgba(132, 192, 97, 0.15); border-radius: 8px; font-size: 0.875rem; color: var(--clr-green-main);">${escapeHtml(item.status)}</div>
        </div>`).join('');

  const changelogItems = sortChangelog(ctx.data.dataChangeLog)
    .slice(0, 3)
    .map((entry) => `<li><strong>${escapeHtml(entry.date)}</strong> — ${escapeHtml(entry.title)}. ${escapeHtml(entry.summary)}</li>`)
    .join('\n            ');

  const mainHtml = `<main>
    <section id="hero" class="hero-section" style="min-height: 50vh; padding-top: 100px; padding-bottom: 40px;">
      <div class="container">
        <div class="hero-content" style="grid-template-columns: 1fr; text-align: center; padding: 32px 24px;">
          <div class="hero-text" style="text-align: center;">
            <span class="badge">${escapeHtml(loc(locale, 'Community Reported Timeline', 'Community Reported na Timeline', 'Dòng Thời Gian Community Reported'))}</span>
            <h1><span class="text-green">Updates</span> &amp; <span class="text-orange">Roadmap</span></h1>
            <p style="font-size: 1.1rem; margin-bottom: 24px;">${escapeHtml(loc(locale, 'Reported update timeline, unconfirmed roadmap items, and recorded site data changes.', 'Reported update timeline, hindi kumpirmadong roadmap items, at naitalang pagbabago sa data ng site.', 'Dòng thời gian cập nhật được báo cáo, mục lộ trình chưa xác nhận và thay đổi dữ liệu trang đã ghi nhận.'))}</p>
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))],
          [loc(locale, 'Latest Data Change', 'Pinakabagong Data Change', 'Thay Đổi Dữ Liệu Mới Nhất'), escapeHtml(latestChangelog ? `${latestChangelog.date} — ${latestChangelog.title}` : uiText('notRecorded', locale))],
          [loc(locale, 'Roadmap Status', 'Status ng Roadmap', 'Trạng Thái Lộ Trình'), escapeHtml(loc(locale, 'Unconfirmed / community-reported', 'Hindi kumpirmado / community-reported', 'Chưa xác nhận / cộng đồng báo cáo'))],
          [uiText('lastVerified', locale), escapeHtml(ctx.data.meta.last_verification ? formatDate(ctx.data.meta.last_verification) : uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section id="reported-updates" class="features-section" style="padding: 60px 0;">
      <div class="container">
        <div class="mythical-alert">
          <img src="/update.png" alt="Reported Mythical Update banner" class="mythical-image" loading="lazy">
          <div class="mythical-content">
            <h2 class="mythical-title">${escapeHtml(loc(locale, 'The Mythical Update (Reported)', 'Ang Mythical Update (Reported)', 'Bản Cập Nhật Mythical (Được Báo Cáo)'))}</h2>
            <p class="mythical-subtitle">${escapeHtml(loc(locale, 'Legacy community report dated March 14, 2026; details are not independently verified.', 'Legacy community report na may petsang Marso 14, 2026; hindi independiyenteng beripikado ang detalye.', 'Báo cáo cộng đồng cũ ngày 14 tháng 3 năm 2026; chi tiết chưa được xác minh độc lập.'))}</p>
            <div class="mythical-features">
              <div class="mythical-feature"><span class="feature-icon">📅</span><span>March 14, 2026</span></div>
              <div class="mythical-feature"><span class="feature-icon">🐙</span><span>Kraken Event</span></div>
              <div class="mythical-feature"><span class="feature-icon">🚁</span><span>IGMA Agents</span></div>
              <div class="mythical-feature"><span class="feature-icon">🎁</span><span>New Rewards</span></div>
            </div>
            <div style="margin-top: 20px;">
              <a href="${localizedHref('/adminabuse/', locale)}" class="btn btn-primary">${escapeHtml(loc(locale, 'Admin Abuse Status', 'Status ng Admin Abuse', 'Trạng Thái Admin Abuse'))}</a>
              <a href="${localizedHref('/codes/', locale)}" class="btn btn-secondary">${escapeHtml(loc(locale, 'View Codes', 'Tingnan ang Codes', 'Xem Mã Code'))}</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0; background: rgba(0, 0, 0, 0.2);">
      <div class="container">
        <div class="section-header" style="margin-bottom: 48px;">
          <h2>${escapeHtml(loc(locale, 'Update Timeline', 'Timeline ng Update', 'Dòng Thời Gian Cập Nhật'))}</h2>
          <p>${escapeHtml(loc(locale, 'Legacy reports with explicit Community Reported labels.', 'Mga lumang report na may malinaw na Community Reported labels.', 'Báo cáo cũ với nhãn Community Reported rõ ràng.'))}</p>
        </div>
        <div class="lore-timeline">${timelineHtml}</div>
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0;">
      <div class="container">
        <div class="section-header" style="margin-bottom: 48px;">
          <h2>${escapeHtml(loc(locale, 'Roadmap (Unconfirmed)', 'Roadmap (Hindi Kumpirmado)', 'Lộ Trình (Chưa Xác Nhận)'))}</h2>
          <p>${escapeHtml(loc(locale, 'Community-reported speculation from the legacy page, not developer commitments.', 'Community-reported na haka-haka mula sa lumang page, hindi commitment ng developer.', 'Suy đoán do cộng đồng báo cáo từ trang cũ, không phải cam kết của nhà phát triển.'))}</p>
        </div>
        <div class="expect-grid">${roadmapHtml}</div>
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0; background: rgba(0, 0, 0, 0.2);">
      <div class="container">
        <div class="section-header" style="margin-bottom: 48px;">
          <h2>${escapeHtml(loc(locale, 'Community Requests', 'Mga Kahilingan ng Community', 'Yêu Cầu Cộng Đồng'))}</h2>
          <p>${escapeHtml(loc(locale, 'Ideas listed on the legacy page; none is confirmed as a developer plan.', 'Mga ideyang nakalista sa lumang page; wala pang kumpirmado bilang plan ng developer.', 'Ý tưởng từ trang cũ; chưa có mục nào được xác nhận là kế hoạch của nhà phát triển.'))}</p>
        </div>
        <div class="theories-grid">${requestsHtml}</div>
      </div>
    </section>

    <section id="data-changelog" class="features-section" style="padding: 60px 0;">
      <div class="container">
        <div class="section-header" style="margin-bottom: 24px;">
          <h2>${escapeHtml(uiText('dataChangelog', locale))}</h2>
          <p>${escapeHtml(loc(locale, 'Recorded changes to this site\'s unified dataset.', 'Mga naitalang pagbabago sa unified dataset ng site na ito.', 'Các thay đổi được ghi nhận cho bộ dữ liệu thống nhất của trang này.'))}</p>
        </div>
        <ul class="changelog-list">
            ${changelogItems}
        </ul>
        <p><a href="/data/changelog/">${escapeHtml(loc(locale, 'View the full Data Changelog →', 'Tingnan ang buong Data Changelog →', 'Xem toàn bộ Lịch Sử Thay Đổi Dữ Liệu →'))}</a></p>
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0; background: rgba(0, 0, 0, 0.2);">
      <div class="container">
        <div class="what-is-content">
          <h3 style="color: #fff; font-size: 1.5rem; margin-bottom: 24px; text-align: center;">${escapeHtml(loc(locale, 'About This Page', 'Tungkol sa Page na Ito', 'Về Trang Này'))}</h3>
          <p>${escapeHtml(loc(locale,
            'GardenHorizons.org is an independent fan site, not the game developer. The legacy Updates page was written in the voice of the developers and repeated unverified claims; those claims were removed or relabeled.',
            'Ang GardenHorizons.org ay independiyenteng fan site, hindi ang game developer. Ang lumang Updates page ay isinulat sa boses ng developers at inuulit ang mga hindi beripikadong claim; tinanggal o nilagyan ng bagong label ang mga iyon.',
            'GardenHorizons.org là trang fan độc lập, không phải nhà phát triển game. Trang Updates cũ được viết bằng giọng nhà phát triển và lặp lại các tuyên bố chưa xác minh; các tuyên bố đó đã được gỡ bỏ hoặc gắn nhãn lại.'))}</p>
          <p style="text-align: center; margin-top: 32px;">
            <a href="${localizedHref('/feedback/', locale)}" class="btn btn-primary">${escapeHtml(loc(locale, 'Submit a Correction', 'Magpasa ng Correction', 'Gửi Chỉnh Sửa'))}</a>
            <a href="${localizedHref('/adminabuse/', locale)}" class="btn btn-secondary" style="margin-left: 12px;">${escapeHtml(loc(locale, 'Admin Abuse Status', 'Status ng Admin Abuse', 'Trạng Thái Admin Abuse'))}</a>
          </p>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'Is the Mythical Update confirmed?', 'Kumpirmado ba ang Mythical Update?', 'Bản cập nhật Mythical có được xác nhận không?'),
    a: `<p>${escapeHtml(loc(locale, 'No. The details come from the legacy community-reported page and have not been independently verified in-game or against an official announcement.', 'Hindi. Mula sa lumang community-reported page ang mga detalye at hindi pa independiyenteng beripikado in-game o sa opisyal na anunsyo.', 'Chưa. Chi tiết lấy từ trang cũ do cộng đồng báo cáo và chưa được xác minh độc lập trong game hoặc từ thông báo chính thức.'))}</p>`
  },
  {
    q: loc(locale, 'Are the roadmap items official?', 'Opisyal ba ang mga roadmap item?', 'Các mục lộ trình có chính thức không?'),
    a: `<p>${escapeHtml(loc(locale, 'No. They are speculation from the legacy page and are labeled unconfirmed. Treat them as community discussion only.', 'Hindi. Haka-haka ang mga ito mula sa lumang page at may label na hindi kumpirmado. Ituring na community discussion lamang.', 'Chưa. Chúng là suy đoán từ trang cũ và được gắn nhãn chưa xác nhận. Hãy coi đây chỉ là thảo luận cộng đồng.'))}</p>`
  },
  {
    q: loc(locale, 'Where can I see verified changes?', 'Saan makikita ang mga beripikadong pagbabago?', 'Xem thay đổi đã xác minh ở đâu?'),
    a: `<p>${escapeHtml(loc(locale, 'See the Data Changelog and Verification Status pages. Site data changes are logged there, while in-game tests remain pending.', 'Tingnan ang Data Changelog at Verification Status pages. Nakatala doon ang mga pagbabago sa data ng site, habang pending pa ang mga in-game test.', 'Xem các trang Lịch Sử Thay Đổi Dữ Liệu và Trạng Thái Xác Minh. Thay đổi dữ liệu của trang được ghi ở đó, còn kiểm thử trong game vẫn đang chờ.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyVerification(ctx, locale, {
  sourceIds: ['legacy-site-content'],
  knownExceptions: loc(locale,
    'The legacy Updates page had contradictory dates (calling March 14 both upcoming and released) and stated player counts without a source. This generated page records those reports instead of presenting them as facts.',
    'May magkasalungat na petsa ang lumang Updates page (tinawag ang Marso 14 na upcoming at released) at nagsabi ng player counts na walang source. Itinatala ng generated page na ito ang mga report sa halip na ipakita ang mga ito bilang fact.',
    'Trang Updates cũ có ngày mâu thuẫn (gọi ngày 14 tháng 3 vừa là sắp tới vừa đã phát hành) và nêu số người chơi không có nguồn. Trang được tạo này ghi lại các báo cáo thay vì trình bày chúng như sự thật.')
})}
${legacyRelated(ctx, locale, [
  { href: '/adminabuse/', en: { title: 'Admin Abuse Status', description: 'Next event date, timezone table, and what is confirmed' }, ph: { title: 'Status ng Admin Abuse', description: 'Susunod na petsa ng event, timezone table, at kung ano ang kumpirmado' }, vn: { title: 'Trạng Thái Admin Abuse', description: 'Ngày sự kiện tiếp theo, bảng múi giờ và nội dung đã xác nhận' } },
  { href: '/codes/', en: { title: 'Codes Archive', description: 'Active and expired codes with verification labels' }, ph: { title: 'Archive ng Codes', description: 'Aktibo at expired na code na may verification labels' }, vn: { title: 'Kho Mã Code', description: 'Mã đang hoạt động và hết hạn kèm nhãn xác minh' } },
  { href: '/data/changelog/', en: { title: 'Data Changelog', description: 'Logged changes to the unified dataset' }, ph: { title: 'Changelog ng Data', description: 'Mga naitalang pagbabago sa unified dataset' }, vn: { title: 'Lịch Sử Thay Đổi Dữ Liệu', description: 'Các thay đổi được ghi cho bộ dữ liệu thống nhất' } },
  { href: '/feedback/', en: { title: 'Report an Update', description: 'Share a date, source, or correction for review' }, ph: { title: 'Mag-report ng Update', description: 'Ibahagi ang petsa, source, o correction para sa review' }, vn: { title: 'Báo Cáo Cập Nhật', description: 'Chia sẻ ngày, nguồn hoặc chỉnh sửa để xem xét' } }
])}
  </main>`;

  const faqForSchema = [
    { q: loc(locale, 'Is the Mythical Update confirmed?', 'Kumpirmado ba ang Mythical Update?', 'Bản cập nhật Mythical có được xác nhận không?'), a: loc(locale, 'No. The details come from the legacy community-reported page and have not been independently verified.', 'Hindi. Mula sa lumang community-reported page ang mga detalye at hindi pa independiyenteng beripikado.', 'Chưa. Chi tiết lấy từ trang cũ do cộng đồng báo cáo và chưa được xác minh độc lập.') },
    { q: loc(locale, 'Are the roadmap items official?', 'Opisyal ba ang mga roadmap item?', 'Các mục lộ trình có chính thức không?'), a: loc(locale, 'No. They are speculation from the legacy page and are labeled unconfirmed.', 'Hindi. Haka-haka ang mga ito mula sa lumang page at may label na hindi kumpirmado.', 'Chưa. Chúng là suy đoán từ trang cũ và được gắn nhãn chưa xác nhận.') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqForSchema)]),
    mainHtml,
    locale
  });
}

function renderStock(ctx, locale, route) {
  const title = loc(locale, 'Live Stock | Garden Horizons', 'Live Stock | Garden Horizons', 'Kho Hàng | Garden Horizons');
  const metaDescription = loc(
    locale,
    'Garden Horizons shop stock explained honestly: reported 5-minute restock cycle, embedded YouTube stream, no automated Discord or in-game feed, and weather mutation table.',
    'Tapat na paliwanag ng stock ng shops sa Garden Horizons: reported na 5-minutong restock cycle, embedded na YouTube stream, walang automated na Discord o in-game feed, at weather mutation table.',
    'Giải thích trung thực về hàng trong cửa hàng Garden Horizons: chu kỳ nhập hàng 5 phút được báo cáo, luồng YouTube nhúng, không có nguồn tự động từ Discord hay trong game, và bảng đột biến thời tiết.'
  );
  const mutationMap = Object.fromEntries(ctx.data.mutations.map((m) => [m.id, m]));
  const weatherRows = ctx.data.weather.map((w) => {
    const mutations = (w.mutations || []).map((id) => mutationMap[id]).filter(Boolean);
    return [
      `${w.emoji || ''} ${w.name}`.trim(),
      mutations.length ? mutations.map((m) => `${m.emoji || ''} ${m.name}`.trim()).join(', ') : '—',
      mutations.length ? mutations.map((m) => `${m.multiplier}×`).join(', ') : '—',
      { html: statusBadge(w.verification_status) }
    ];
  });
  const directAnswer = [
    loc(
      locale,
      `Garden Horizons shop stock is not available as a live public feed on this site. Bill's Seed Shop and Molly's Gear Shop are reported to restock every 5 minutes, and the embedded YouTube stream below may show current stock when it is live. This page does not pull inventory from Discord or the game. Use the stream, open the game, or check the weather mutation table to plan a restock visit; restock timing is Community Reported.`,
      `Hindi available ang live public feed ng shop stock ng Garden Horizons sa site na ito. Ayon sa community reports, nagre-restock ang Bill's Seed Shop at Molly's Gear Shop tuwing 5 minuto, at maaaring ipakita ng embedded YouTube stream sa ibaba ang kasalukuyang stock kapag live. Hindi kumukuha ang page na ito ng inventory mula sa Discord o sa laro. Gamitin ang stream, buksan ang laro, o tingnan ang weather mutation table; Community Reported ang restock timing.`,
      `Hàng trong cửa hàng Garden Horizons không có nguồn trực tiếp công khai trên trang này. Bill's Seed Shop và Molly's Gear Shop được báo cáo nhập hàng mỗi 5 phút, và luồng YouTube nhúng bên dưới có thể hiển thị hàng hiện tại khi đang phát trực tiếp. Trang này không lấy dữ liệu từ Discord hay từ game. Hãy dùng luồng, mở game hoặc xem bảng đột biến thời tiết; thời gian nhập hàng là Community Reported.`
    )
  ];
  const mainHtml = `<main>
    <section class="stock-hero-section">
      <div class="container">
        <div class="section-header">
          <span class="badge">${escapeHtml(loc(locale, 'Community Reported Cycle', 'Community Reported na Cycle', 'Chu Kỳ Community Reported'))}</span>
          <h1>Garden Horizons <span class="text-green">Live Stock</span></h1>
          <p>${escapeHtml(loc(locale, 'A community-reported restock schedule, an embedded stream, and weather planning data. This is not an official live inventory feed.', 'Community-reported na restock schedule, embedded stream, at weather planning data. Hindi ito opisyal na live inventory feed.', 'Lịch nhập hàng do cộng đồng báo cáo, luồng nhúng và dữ liệu lập kế hoạch thời tiết. Đây không phải nguồn hàng trực tiếp chính thức.'))}</p>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Reported Restock Cycle', 'Reported na Restock Cycle', 'Chu Kỳ Nhập Hàng Được Báo Cáo'), escapeHtml(loc(locale, 'Every 5 minutes (Community Reported)', 'Tuwing 5 minuto (Community Reported)', 'Mỗi 5 phút (Community Reported)'))],
          [loc(locale, 'Automated Live Feed', 'Automated Live Feed', 'Nguồn Trực Tiếp Tự Động'), escapeHtml(loc(locale, 'No', 'Wala', 'Không'))],
          [loc(locale, 'Stream', 'Stream', 'Luồng'), escapeHtml(loc(locale, 'Embedded YouTube stream (third-party)', 'Embedded YouTube stream (third-party)', 'Luồng YouTube nhúng (bên thứ ba)'))],
          [uiText('lastVerified', locale), escapeHtml(ctx.data.meta.last_verification ? formatDate(ctx.data.meta.last_verification) : uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section class="live-stream-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'Live Stream', 'Live Stream', 'Luồng Trực Tiếp'))}</h2>
          <p>${escapeHtml(loc(locale, 'Third-party YouTube embed; it may be offline or show older footage.', 'Third-party na YouTube embed; maaaring offline o lumang footage ang ipakita.', 'Luồng YouTube bên thứ ba; có thể ngoại tuyến hoặc hiển thị cảnh cũ.'))}</p>
        </div>
        <div class="stream-container">
          <iframe src="https://www.youtube.com/embed/vx6sRp7sr2g?autoplay=1&mute=1" title="Garden Horizons Live Stock Stream" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
        </div>
      </div>
    </section>

    <section class="stock-features-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'How the Stock Cycle Works', 'Paano Gumagana ang Stock Cycle', 'Chu Kỳ Hàng Hoạt Động Thế Nào'))}</h2>
          <p>${escapeHtml(loc(locale, 'What this page can and cannot tell you.', 'Ano ang kaya at hindi kaya sabihin ng page na ito.', 'Trang này có thể và không thể cho bạn biết điều gì.'))}</p>
        </div>
        <div class="features-grid">
          <div class="feature-card"><div class="card-icon">⏱️</div><h3>${escapeHtml(loc(locale, '5-Minute Shop Cycle', '5-Minutong Shop Cycle', 'Chu Kỳ Cửa Hàng 5 Phút'))}</h3><p>${escapeHtml(loc(locale, 'Community reports say both shops restock every 5 minutes. The exact reset time is not recorded here, so check in-game or watch the stream.', 'Ayon sa community reports, nagre-restock ang dalawang shop tuwing 5 minuto. Hindi nakatala dito ang eksaktong reset time, kaya mag-check in-game o manood ng stream.', 'Báo cáo cộng đồng nói cả hai cửa hàng nhập hàng mỗi 5 phút. Thời điểm đặt lại chính xác không được ghi ở đây, hãy kiểm tra trong game hoặc xem luồng.'))}</p></div>
          <div class="feature-card"><div class="card-icon">📺</div><h3>${escapeHtml(loc(locale, 'Embedded Stream, Not an API', 'Embedded Stream, Hindi API', 'Luồng Nhúng, Không Phải API'))}</h3><p>${escapeHtml(loc(locale, 'The YouTube player is a third-party embed. This site does not read game memory, Discord messages, or a private stock API.', 'Ang YouTube player ay third-party embed. Hindi binabasa ng site na ito ang game memory, Discord messages, o private stock API.', 'Trình phát YouTube là nội dung nhúng bên thứ ba. Trang này không đọc bộ nhớ game, tin nhắn Discord hay API hàng riêng.'))}</p></div>
          <div class="feature-card"><div class="card-icon">🌤️</div><h3>${escapeHtml(loc(locale, 'Plan With Weather Data', 'Magplano Gamit ang Weather Data', 'Lập Kế Hoạch Với Dữ Liệu Thời Tiết'))}</h3><p>${escapeHtml(loc(locale, 'Use the weather table below to see which mutations are mapped to each weather. All mappings are Community Reported.', 'Gamitin ang weather table sa ibaba para makita kung aling mutations ang naka-map sa bawat panahon. Lahat ng mappings ay Community Reported.', 'Dùng bảng thời tiết bên dưới để xem đột biến nào được ánh xạ với từng thời tiết. Mọi ánh xạ đều là Community Reported.'))}</p></div>
        </div>
      </div>
    </section>

    <section id="weather-mutations" class="answer-section">
      <div class="container">
        <div class="section-header">
          <h2>${escapeHtml(loc(locale, 'Weather & Mutation Mapping', 'Pag-map ng Panahon at Mutation', 'Ánh Xạ Thời Tiết & Đột Biến'))}</h2>
          <p>${escapeHtml(loc(locale, 'From the unified dataset; all rows are Community Reported until tested.', 'Mula sa unified dataset; lahat ng row ay Community Reported hanggang masubukan.', 'Từ bộ dữ liệu thống nhất; mọi hàng là Community Reported cho đến khi được kiểm thử.'))}</p>
        </div>
        ${dataTable({
          caption: loc(locale, 'Weather mutation mappings', 'Mga weather mutation mapping', 'Ánh xạ đột biến thời tiết'),
          columns: [loc(locale, 'Weather', 'Panahon', 'Thời Tiết'), loc(locale, 'Mutation', 'Mutation', 'Đột Biến'), loc(locale, 'Multiplier', 'Multiplier', 'Hệ Số'), loc(locale, 'Status', 'Status', 'Trạng Thái')],
          rows: weatherRows
        })}
        <p><a href="/weather/">${escapeHtml(loc(locale, 'Open the full Weather Database →', 'Buksan ang buong Weather Database →', 'Mở Cơ Sở Dữ Liệu Thời Tiết đầy đủ →'))}</a> ${escapeHtml(loc(locale, 'or', 'o', 'hoặc'))} <a href="${localizedHref('/calculator/', locale)}">${escapeHtml(loc(locale, 'use the Calculator →', 'gamitin ang Calculator →', 'dùng Máy Tính →'))}</a></p>
      </div>
    </section>

    <section class="stock-how-to-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'How to Check Stock', 'Paano Tingnan ang Stock', 'Cách Kiểm Tra Hàng'))}</h2></div>
        <div class="steps-container">
          <div class="step-card"><div class="step-number">1</div><h3>${escapeHtml(loc(locale, 'Open the Stream', 'Buksan ang Stream', 'Mở Luồng'))}</h3><p>${escapeHtml(loc(locale, 'Watch the embedded player, if it is live, to see what a streamer currently has in the shop.', 'Panoorin ang embedded player, kung live, para makita kung ano ang nasa shop ng streamer.', 'Xem trình phát nhúng, nếu đang trực tiếp, để thấy streamer hiện có gì trong cửa hàng.'))}</p></div>
          <div class="step-card"><div class="step-number">2</div><h3>${escapeHtml(loc(locale, 'Verify In-Game', 'I-verify In-Game', 'Xác Minh Trong Game'))}</h3><p>${escapeHtml(loc(locale, 'Open Garden Horizons and check Bill\'s Seed Shop or Molly\'s Gear Shop directly. Stock is the authoritative source.', 'Buksan ang Garden Horizons at tingnan nang direkta ang Bill\'s Seed Shop o Molly\'s Gear Shop. Ang laro ang authoritative source.', 'Mở Garden Horizons và kiểm tra trực tiếp Bill\'s Seed Shop hoặc Molly\'s Gear Shop. Hàng trong game là nguồn chính xác.'))}</p></div>
          <div class="step-card"><div class="step-number">3</div><h3>${escapeHtml(loc(locale, 'Plan the Mutation', 'Planuhin ang Mutation', 'Lên Kế Hoạch Đột Biến'))}</h3><p>${escapeHtml(loc(locale, 'Check the weather mapping and calculator before buying seeds for a mutation plan.', 'Tingnan ang weather mapping at calculator bago bumili ng seeds para sa mutation plan.', 'Kiểm tra ánh xạ thời tiết và máy tính trước khi mua hạt cho kế hoạch đột biến.'))}</p></div>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'Is this stock page live?', 'Live ba ang stock page na ito?', 'Trang kho hàng này có trực tiếp không?'),
    a: `<p>${escapeHtml(loc(locale, 'No. The page embeds a third-party YouTube stream that may or may not be live. There is no automated inventory feed on this site.', 'Hindi. May embedded third-party YouTube stream ang page na maaaring live o hindi. Walang automated inventory feed ang site na ito.', 'Không. Trang nhúng luồng YouTube bên thứ ba có thể đang hoặc không đang trực tiếp. Trang này không có nguồn hàng tự động.'))}</p>`
  },
  {
    q: loc(locale, 'How often do shops restock?', 'Gaano kadalas nagre-restock ang shops?', 'Bao lâu cửa hàng nhập hàng?'),
    a: `<p>${escapeHtml(loc(locale, 'Community reports say every 5 minutes. That timing is Community Reported and has not been tested in-game on this site.', 'Ayon sa community reports, tuwing 5 minuto. Community Reported ang timing na iyon at hindi pa nasusubok in-game sa site na ito.', 'Báo cáo cộng đồng nói mỗi 5 phút. Thời gian đó là Community Reported và chưa được kiểm thử trong game trên trang này.'))}</p>`
  },
  {
    q: loc(locale, 'Where can I see what weather does?', 'Saan makikita ang epekto ng panahon?', 'Xem tác dụng của thời tiết ở đâu?'),
    a: `<p>${escapeHtml(loc(locale, 'See the weather mapping table above and the Weather Database. All mappings are currently Community Reported.', 'Tingnan ang weather mapping table sa itaas at ang Weather Database. Lahat ng mappings ay kasalukuyang Community Reported.', 'Xem bảng ánh xạ thời tiết ở trên và Cơ Sở Dữ Liệu Thời Tiết. Mọi ánh xạ hiện là Community Reported.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyVerification(ctx, locale, {
  sourceIds: ['legacy-site-content', 'fandom-wiki'],
  knownExceptions: loc(locale,
    'The legacy page claimed a real-time feed pulled from Discord and a hidden auto-updating tracker. No such feed exists in this repository, so that claim and the hidden placeholders were removed.',
    'Inaangkin ng lumang page na may real-time feed mula sa Discord at nakatagong tracker na automatic na nag-uupdate. Walang ganoong feed sa repository na ito, kaya tinanggal ang claim at ang mga nakatagong placeholder.',
    'Trang cũ tuyên bố hàng được lấy trực tiếp từ Discord theo thời gian thực và có trình theo dõi ẩn tự động cập nhật. Không có nguồn như vậy trong kho mã này, nên tuyên bố đó và các chỗ giữ chỗ ẩn đã được gỡ bỏ.')
})}
${legacyRelated(ctx, locale, [
  { href: '/weather/', en: { title: 'Weather Database', description: 'All weathers and their community-reported mutations' }, ph: { title: 'Database ng Panahon', description: 'Lahat ng panahon at community-reported na mutations' }, vn: { title: 'Cơ Sở Dữ Liệu Thời Tiết', description: 'Mọi thời tiết và đột biến do cộng đồng báo cáo' } },
  { href: '/seeds/', en: { title: 'Seed Database', description: 'Seed costs and market plant values' }, ph: { title: 'Database ng Buto', description: 'Seed costs at market plant values' }, vn: { title: 'Cơ Sở Dữ Liệu Hạt Giống', description: 'Giá hạt giống và giá trị cây trên thị trường' } },
  { href: '/calculator/', en: { title: 'Crop Value Calculator', description: 'Estimate value before a restock purchase' }, ph: { title: 'Calculator ng Halaga', description: 'Tantyahin ang halaga bago bumili sa restock' }, vn: { title: 'Máy Tính Giá Trị Cây', description: 'Ước tính giá trị trước khi mua trong đợt nhập hàng' } },
  { href: '/mutations/', en: { title: 'Mutation Database', description: 'Multipliers, triggers, and stacking notes' }, ph: { title: 'Database ng Mutations', description: 'Multipliers, triggers, at stacking notes' }, vn: { title: 'Cơ Sở Dữ Liệu Đột Biến', description: 'Hệ số, điều kiện kích hoạt và ghi chú xếp chồng' } }
])}
  </main>`;

  const faqForSchema = [
    { q: loc(locale, 'Is this stock page live?', 'Live ba ang stock page na ito?', 'Trang kho hàng này có trực tiếp không?'), a: loc(locale, 'No. The page embeds a third-party YouTube stream; there is no automated inventory feed.', 'Hindi. May embedded third-party YouTube stream ang page; walang automated inventory feed.', 'Không. Trang nhúng luồng YouTube bên thứ ba; không có nguồn hàng tự động.') },
    { q: loc(locale, 'How often do shops restock?', 'Gaano kadalas nagre-restock ang shops?', 'Bao lâu cửa hàng nhập hàng?'), a: loc(locale, 'Community reports say every 5 minutes; that timing is not tested in-game here.', 'Ayon sa community reports, tuwing 5 minuto; hindi pa ito nasusubok in-game dito.', 'Báo cáo cộng đồng nói mỗi 5 phút; thời gian đó chưa được kiểm thử trong game tại đây.') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqForSchema)]),
    mainHtml,
    locale
  });
}

function secretEntries(locale) {
  const en = [
    { icon: '⛲', title: 'Fountain Launch Glitch', difficulty: 'easy', difficultyLabel: 'Easy to Find', desc: 'Jump onto the center of the fountain at spawn and watch yourself fly into the air. This is one of the most commonly reported secrets in Garden Horizons.', location: 'Center fountain at the spawn area', steps: ['Go to the fountain in the center of spawn', 'Jump onto the center platform', 'You may be launched into the air', 'Some players press jump again as they land to stay airborne'], note: 'Glitches like this can be patched at any time.' },
    { icon: '🌹', title: 'The Mysterious Cave', difficulty: 'medium', difficultyLabel: 'Medium', desc: 'A blocked cave entrance on Plot 3 that community reports say once contained a secret rose. The rose is reported to have been removed in later updates.', location: 'Left side of Plot 3', steps: ['Go to Plot 3', 'Walk to the left side of the plot', 'Find the cave with a blocked entrance', 'Community reports mention using the /e dance2 emote and shift lock near the corner'], note: 'The exact clipping method may be patched; no in-game test is recorded.' },
    { icon: '📡', title: 'IGMA Trans-Receiver Device', difficulty: 'hard', difficultyLabel: 'Hard to Find', desc: 'A reported device on the hill behind the seed shop that displays morse code. Community reports translate it as "THEY ARE COMING".', location: 'Top of the hill behind the Seed Shop, near the Plot 3 entrance area', steps: ['Go to the spawn area', 'Head behind the Seed Shop and Cell Shop', 'Find the Plot 3 entrance', 'Climb the hill to the top', 'Look for the IGMA device'], note: 'The morse translation is community-reported; the device text is reported as "5 BANAN... FIELD TRANS RECEIVER".' },
    { icon: '🧪', title: 'Hidden Laboratory', difficulty: 'medium', difficultyLabel: 'Medium', desc: 'A hidden room reported behind the Cell Shop with a glowing potion flask and question mark symbols. Its purpose is unexplained.', location: 'Behind the Cell Shop, near the Plot 1 path', steps: ['Go to the Cell Shop', 'Walk down the path toward Plot 1', 'Find the wall community reports can be clipped through', 'Walk into the wall to enter', 'Look for the glowing flask and question marks'], note: 'Clip locations can change after updates.' },
    { icon: '🪑', title: 'Secret Relaxation Spot', difficulty: 'medium', difficultyLabel: 'Medium', desc: 'A reported hidden bench in a cave behind the Cell Shop, described as a quiet hangout away from the farming areas.', location: 'Cave behind the Cell Shop, same hill area as the IGMA device', steps: ['Go toward the IGMA device area', 'Walk behind the Cell Shop', 'Look for a small crack in the ground', 'Jump into the crack', 'Look for the bench'], note: 'The bench and crack are community-reported and not verified in-game here.' },
    { icon: '🔍', title: 'Mysterious Magnifying Glasses', difficulty: 'hard', difficultyLabel: 'Very Hard', desc: 'Transparent magnifying glasses (some players call them keys) reported in more than one secret area. Their purpose is unknown.', location: 'Reported inside the secret lab cave and near the fountain', steps: ['Check the corners of the hidden lab cave', 'Look closely near the fountain', 'The objects are transparent and easy to miss'], note: 'Theories include keys, future quest items, or decorative easter eggs.' },
    { icon: '🎁', title: 'Hidden Discord Code', difficulty: 'easy', difficultyLabel: 'Easy Reward', code: '358', reward: 'Community reports conflict: the legacy Secrets page said 2,000 Shillings while the legacy Codes page said 10,000 Shillings. The code is listed as expired on the Codes page.', desc: 'A code reported from the official Discord server as "???". Its reward amount is conflicting and it is listed as expired in the Codes archive.', location: 'Discord announcement (reported)', steps: ['Open Garden Horizons', 'Open the Codes menu', 'Enter 358 (reported expired)', 'Check the Codes archive for current status'], note: 'Marked Conflicting and Expired; do not expect the old reward to work.' },
    { icon: '🛢️', title: 'Two-Barrel Mystery Room', difficulty: 'unknown', difficultyLabel: 'Location Unknown', desc: 'A hidden room containing two barrels has been reported by players, but its exact location is not documented. No morse code or special markings were reported.', location: 'Unknown', steps: ['Location not documented yet', 'Share evidence through the feedback page if you find it'], note: 'Unverified community report.' }
  ];
  if (locale !== 'en') {
    const localized = locale === 'ph' ? [
      { icon: '📡', title: 'IGMA Trans-Receiver Device', difficulty: 'hard', difficultyLabel: 'Mahirap Hanapin', desc: 'Isang mystic na device sa tuktok ng burol sa likod ng seed shop na may morse code na ayon sa community reports ay nagsasabing "THEY ARE COMING".', location: 'Tuktok ng burol sa likod ng Seed Shop, malapit sa Plot 3 entrance', steps: ['Pumunta sa spawn area', 'Lumakad sa likod ng Seed Shop at Cell Shop', 'Hanapin ang Plot 3 entrance', 'Umakyat sa tuktok ng burol', 'Hanapin ang IGMA device'], note: 'Community-reported ang morse translation at lokasyon; hindi pa beripikado in-game.' },
      { icon: '🧪', title: 'Nakatagong Laboratory', difficulty: 'medium', difficultyLabel: 'Katamtaman', desc: 'Isang nakatagong silid sa likod ng Cell Shop na may kumikinang na potion flask at question marks. Hindi pa malinaw ang gamit nito.', location: 'Sa likod ng Cell Shop, malapit sa Plot 1 path', steps: ['Pumunta sa Cell Shop', 'Lumakad sa path papuntang Plot 1', 'Hanapin ang pader na pwedeng clip-through ayon sa reports', 'Lumakad papasok sa pader', 'Hanapin ang kumikinang na flask at question marks'], note: 'Maaaring magbago ang clip location pagkatapos ng updates.' },
      { icon: '⛲', title: 'Fountain Launch Glitch', difficulty: 'easy', difficultyLabel: 'Madaling Hanapin', desc: 'Tumalon sa gitna ng fountain sa spawn at panoorin kung paano ka itatapon sa hangin. Ito ang isa sa pinaka-common na report na secret sa Garden Horizons.', location: 'Gitna ng fountain sa spawn area', steps: ['Pumunta sa fountain sa gitna ng spawn', 'Tumalon sa center platform', 'Maaari kang itapon sa hangin', 'May mga player na pumipindot ng jump muli pag-landing'], note: 'Maaaring ma-patch ang glitch na ito anumang oras.' },
      { icon: '🎁', title: 'Nakatagong Discord Code', difficulty: 'easy', difficultyLabel: 'Easy Reward', code: '358', reward: 'May conflict sa community reports: 2,000 Shillings ayon sa lumang Secrets page, 10,000 Shillings ayon sa lumang Codes page. Nakalista itong expired sa Codes page.', desc: 'Isang code na iniulat mula sa official Discord bilang "???". May conflict ang reward at nakalista itong expired sa Codes archive.', location: 'Discord announcement (reported)', steps: ['Buksan ang Garden Horizons', 'Buksan ang Codes menu', 'Ilagay ang 358 (reported expired)', 'Tingnan ang Codes archive para sa kasalukuyang status'], note: 'May label na Conflicting at Expired; huwag asahan na gagana pa ang lumang reward.' }
    ] : [
      { icon: '📡', title: 'Thiết Bị IGMA Trans-Receiver', difficulty: 'hard', difficultyLabel: 'Khó Tìm', desc: 'Một thiết bị bí ẩn trên đỉnh đồi sau cửa hàng hạt giống, hiển thị mã morse mà báo cáo cộng đồng dịch là "THEY ARE COMING".', location: 'Đỉnh đồi sau Seed Shop, gần lối vào Plot 3', steps: ['Đến khu vực spawn', 'Đi ra sau Seed Shop và Cell Shop', 'Tìm lối vào Plot 3', 'Leo lên đỉnh đồi', 'Tìm thiết bị IGMA'], note: 'Bản dịch morse và vị trí do cộng đồng báo cáo; chưa được xác minh trong game.' },
      { icon: '🧪', title: 'Phòng Thí Nghiệm Ẩn', difficulty: 'medium', difficultyLabel: 'Trung Bình', desc: 'Một căn phòng ẩn sau Cell Shop với bình thuốc phát sáng và các dấu hỏi. Công dụng vẫn chưa rõ.', location: 'Sau Cell Shop, gần lối đi Plot 1', steps: ['Đến Cell Shop', 'Đi dọc lối đi về phía Plot 1', 'Tìm bức tường mà báo cáo cộng đồng nói có thể xuyên qua', 'Đi vào tường để vào trong', 'Tìm bình thuốc phát sáng và dấu hỏi'], note: 'Vị trí xuyên tường có thể thay đổi sau cập nhật.' },
      { icon: '⛲', title: 'Lỗi Phóng Tại Đài Phun Nước', difficulty: 'easy', difficultyLabel: 'Dễ Tìm', desc: 'Nhảy vào giữa đài phun nước ở spawn và xem bạn bị phóng lên không trung. Đây là một trong những bí mật được báo cáo phổ biến nhất trong Garden Horizons.', location: 'Giữa đài phun nước tại khu spawn', steps: ['Đến đài phun nước giữa spawn', 'Nhảy lên bệ giữa', 'Bạn có thể bị phóng lên không trung', 'Một số người chơi nhấn nhảy lần nữa khi chạm đất'], note: 'Lỗi như thế này có thể bị vá bất cứ lúc nào.' },
      { icon: '🎁', title: 'Mã Discord Ẩn', difficulty: 'easy', difficultyLabel: 'Thưởng Dễ', code: '358', reward: 'Báo cáo cộng đồng mâu thuẫn: trang Secrets cũ ghi 2.000 Shillings, trang Codes cũ ghi 10.000 Shillings. Mã được liệt kê là đã hết hạn trên trang Codes.', desc: 'Một mã được báo cáo từ Discord chính thức dưới dạng "???". Phần thưởng mâu thuẫn và mã đã hết hạn trong kho Codes.', location: 'Thông báo Discord (được báo cáo)', steps: ['Mở Garden Horizons', 'Mở menu Codes', 'Nhập 358 (được báo cáo đã hết hạn)', 'Xem kho Codes để biết trạng thái hiện tại'], note: 'Gắn nhãn Conflicting và Expired; đừng kỳ vọng phần thưởng cũ còn hoạt động.' }
    ];
    return localized;
  }
  return en;
}

function renderSecrets(ctx, locale, route) {
  const secrets = secretEntries(locale);
  const title = loc(locale, 'Secrets & Easter Eggs | Garden Horizons', 'Mga Lihim at Easter Eggs | Garden Horizons', 'Bí Mật & Easter Egg | Garden Horizons');
  const metaDescription = loc(
    locale,
    'Community-reported Garden Horizons secrets and Easter eggs with locations, steps, and clear unverified labels, including the conflicting code 358 report.',
    'Community-reported na secrets at Easter eggs ng Garden Horizons na may lokasyon, steps, at malinaw na unverified labels, kasama ang conflicting na report ng code 358.',
    'Bí mật và Easter egg Garden Horizons do cộng đồng báo cáo, kèm vị trí, các bước và nhãn chưa xác minh rõ ràng, bao gồm báo cáo mâu thuẫn về mã 358.'
  );
  const directAnswer = [
    loc(
      locale,
      `This page documents ${secrets.length} Garden Horizons secrets and Easter eggs compiled from community reports, including the spawn fountain launch, the Plot 3 cave, the IGMA trans-receiver, the hidden laboratory, a calm bench cave, magnifying glasses, code 358, and a two-barrel room. None of these has been independently verified in-game, so locations and glitch steps may change after updates. Code 358 is marked Conflicting and Expired: the legacy Secrets page said 2,000 Shillings while the Codes page said 10,000 Shillings.`,
      `Nakatala sa page na ito ang ${secrets.length} secrets at Easter eggs ng Garden Horizons mula sa community reports, kasama ang fountain launch sa spawn, Plot 3 cave, IGMA trans-receiver, nakatagong laboratory, bench sa cave, magnifying glasses, code 358, at two-barrel room. Wala pang independiyenteng in-game verification sa mga ito, kaya maaaring magbago ang lokasyon at glitch steps pagkatapos ng updates. May label na Conflicting at Expired ang code 358: 2,000 Shillings sa lumang Secrets page at 10,000 Shillings sa lumang Codes page.`,
      `Trang này ghi lại ${secrets.length} bí mật và Easter egg Garden Horizons từ báo cáo cộng đồng, gồm lỗi phóng ở đài phun nước, hang Plot 3, thiết bị IGMA, phòng thí nghiệm ẩn, ghế đá trong hang, kính lúp, mã 358 và phòng hai thùng. Chưa có mục nào được xác minh độc lập trong game, nên vị trí và cách thực hiện có thể thay đổi sau cập nhật. Mã 358 được gắn nhãn Conflicting và Expired: trang Secrets cũ ghi 2.000 Shillings còn trang Codes ghi 10.000 Shillings.`
    )
  ];
  const cardsHtml = secrets.map((secret, index) => {
    const steps = (secret.steps || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('');
    const codeBox = secret.code ? `
            <div class="code-reveal">
              <strong>${escapeHtml(loc(locale, 'Secret Code:', 'Secret Code:', 'Mã Bí Mật:'))}</strong>
              <div class="code-display">${escapeHtml(secret.code)}</div>
              <p class="code-reward">${escapeHtml(secret.reward)}</p>
            </div>` : '';
    return `
        <div class="secret-card${index === 2 && locale === 'en' ? ' featured' : ''}" id="secret-${index + 1}">
          <div class="secret-header">
            <div class="secret-icon">${secret.icon}</div>
            <div class="secret-title">
              <h3>${escapeHtml(secret.title)}</h3>
              <span class="difficulty ${secret.difficulty}">${escapeHtml(secret.difficultyLabel)}</span>
            </div>
          </div>
          <div class="secret-content">
            <p class="secret-description">${escapeHtml(secret.desc)}</p>
            <div class="secret-location"><strong>📍 ${escapeHtml(loc(locale, 'Location:', 'Lokasyon:', 'Vị trí:'))}</strong> ${escapeHtml(secret.location)}</div>
            ${codeBox}
            <div class="secret-steps"><strong>${escapeHtml(loc(locale, 'How to do it:', 'Paano gawin:', 'Cách thực hiện:'))}</strong><ol>${steps}</ol></div>
            <div class="secret-note"><strong>${escapeHtml(loc(locale, 'Note:', 'Tala:', 'Ghi chú:'))}</strong> ${escapeHtml(secret.note)}</div>
          </div>
        </div>`;
  }).join('');

  const mainHtml = `<main>
    <section class="secrets-hero-section">
      <div class="container">
        <div class="section-header">
          <span class="badge">${escapeHtml(loc(locale, 'Community Reported', 'Community Reported', 'Community Reported'))}</span>
          <h1>Garden Horizons <span class="text-green">Secrets</span> &amp; Easter Eggs</h1>
          <p>${escapeHtml(loc(locale, 'Community-reported hidden locations, devices, and messages. Not independently verified in-game.', 'Community-reported na nakatagong lokasyon, device, at mensahe. Hindi pa independiyenteng beripikado in-game.', 'Địa điểm, thiết bị và thông điệp ẩn do cộng đồng báo cáo. Chưa được xác minh độc lập trong game.'))}</p>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Secrets Documented', 'Nakatalang Secrets', 'Bí Mật Được Ghi Nhận'), String(secrets.length)],
          [loc(locale, 'Verified In-Game', 'Beripikado In-Game', 'Đã Xác Minh Trong Game'), '0'],
          [loc(locale, 'Code 358 Status', 'Status ng Code 358', 'Trạng Thái Mã 358'), `${statusBadge('conflicting')} ${statusBadge('unverified')}`],
          [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section class="secrets-main-section">
      <div class="container">
        <div class="secrets-grid">${cardsHtml}</div>
      </div>
    </section>

    <section class="secrets-tips-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'Secret Hunting Tips', 'Mga Tip sa Paghahanap ng Secrets', 'Mẹo Săn Bí Mật'))}</h2></div>
        <div class="tips-grid">
          <div class="tip-card"><div class="tip-number">1</div><p>${escapeHtml(loc(locale, 'Treat every location and glitch step as community-reported; updates can remove or move them.', 'Ituring na community-reported ang bawat lokasyon at glitch step; maaaring alisin o ilipat ang mga ito sa updates.', 'Coi mọi vị trí và bước thực hiện là do cộng đồng báo cáo; cập nhật có thể xóa hoặc di chuyển chúng.'))}</p></div>
          <div class="tip-card"><div class="tip-number">2</div><p>${escapeHtml(loc(locale, 'Check the Codes page before using a secret code; 358 is listed as expired and its reward is conflicting.', 'Tingnan ang Codes page bago gumamit ng secret code; nakalista ang 358 bilang expired at may conflict ang reward.', 'Kiểm tra trang Codes trước khi dùng mã bí mật; 358 được liệt kê là hết hạn và phần thưởng bị mâu thuẫn.'))}</p></div>
          <div class="tip-card"><div class="tip-number">3</div><p>${escapeHtml(loc(locale, 'Found a new location or a changed clue? Send the location and evidence through the feedback page.', 'Nakahanap ng bagong lokasyon o nagbago ang clue? Ipadala ang lokasyon at ebidensya sa feedback page.', 'Tìm thấy vị trí mới hoặc manh mối thay đổi? Gửi vị trí và bằng chứng qua trang phản hồi.'))}</p></div>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'Are these secrets verified?', 'Beripikado ba ang mga secret na ito?', 'Các bí mật này đã được xác minh chưa?'),
    a: `<p>${escapeHtml(loc(locale, 'No. They come from the legacy community-reported page and no in-game test is recorded. Locations and clipping methods may be outdated.', 'Hindi. Mula sa lumang community-reported page ang mga ito at walang naitalang in-game test. Maaaring luma na ang lokasyon at clipping methods.', 'Chưa. Chúng lấy từ trang cũ do cộng đồng báo cáo và chưa có kiểm thử trong game nào được ghi nhận. Vị trí và cách xuyên tường có thể đã cũ.'))}</p>`
  },
  {
    q: loc(locale, 'Does code 358 still work?', 'Gumagana pa ba ang code 358?', 'Mã 358 còn hoạt động không?'),
    a: `<p>${escapeHtml(loc(locale, 'It is listed as expired on the Codes page and its reward is conflicting (2,000 vs 10,000 Shillings). Check in-game before relying on it.', 'Nakalista itong expired sa Codes page at may conflict ang reward (2,000 vs 10,000 Shillings). Mag-check in-game bago umasa.', 'Mã được liệt kê là đã hết hạn trên trang Codes và phần thưởng bị mâu thuẫn (2.000 so với 10.000 Shillings). Hãy kiểm tra trong game trước khi dựa vào nó.'))}</p>`
  },
  {
    q: loc(locale, 'Why were some secrets removed from this page?', 'Bakit may mga secret na tinanggal sa page na ito?', 'Vì sao một số bí mật bị gỡ khỏi trang này?'),
    a: `<p>${escapeHtml(loc(locale, 'The English page keeps all eight documented reports. The Filipino and Vietnamese pages keep the four most detailed legacy translations; untranslated items are not invented.', 'Itinatago ng English page ang lahat ng walong dokumentadong report. Itinatago ng Filipino at Vietnamese pages ang apat na pinakadetalyadong lumang translation; hindi ginagawa ang mga hindi isinalin.', 'Trang tiếng Anh giữ đủ tám báo cáo. Trang tiếng Filipino và tiếng Việt giữ bốn bản dịch cũ chi tiết nhất; không tự bịa các mục chưa dịch.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyVerification(ctx, locale, {
  sourceIds: ['legacy-site-content'],
  knownExceptions: loc(locale,
    'The legacy page presented code 358 as a working 2,000 Shilling reward while the legacy Codes page listed it as expired for 10,000 Shillings. Both claims are preserved as a conflict instead of choosing one.',
    'Ipinakita ng lumang page ang code 358 bilang gumaganang 2,000 Shilling reward samantalang nakalista ito sa lumang Codes page bilang expired na may 10,000 Shillings. Pinanatili ang parehong claim bilang conflict sa halip na pumili ng isa.',
    'Trang cũ trình bày mã 358 như phần thưởng 2.000 Shillings còn hoạt động trong khi trang Codes cũ ghi đã hết hạn với 10.000 Shillings. Cả hai tuyên bố được giữ dưới dạng xung đột thay vì chọn một.')
})}
${legacyRelated(ctx, locale, [
  { href: '/codes/', en: { title: 'Codes Archive', description: 'Active and expired code records with labels' }, ph: { title: 'Archive ng Codes', description: 'Aktibo at expired na code record na may labels' }, vn: { title: 'Kho Mã Code', description: 'Bản ghi mã đang hoạt động và hết hạn kèm nhãn' } },
  { href: '/updates/', en: { title: 'Updates & Roadmap', description: 'Reported update timeline and unconfirmed roadmap' }, ph: { title: 'Updates at Roadmap', description: 'Reported timeline ng update at hindi kumpirmadong roadmap' }, vn: { title: 'Cập Nhật & Lộ Trình', description: 'Dòng thời gian cập nhật được báo cáo và lộ trình chưa xác nhận' } },
  { href: '/adminabuse/', en: { title: 'Admin Abuse Status', description: 'Event date status and reported schedule' }, ph: { title: 'Status ng Admin Abuse', description: 'Status ng petsa ng event at reported schedule' }, vn: { title: 'Trạng Thái Admin Abuse', description: 'Trạng thái ngày sự kiện và lịch được báo cáo' } },
  { href: '/feedback/', en: { title: 'Report a Secret', description: 'Send a location or correction with evidence' }, ph: { title: 'Mag-report ng Secret', description: 'Magpadala ng lokasyon o correction na may ebidensya' }, vn: { title: 'Báo Cáo Bí Mật', description: 'Gửi vị trí hoặc chỉnh sửa kèm bằng chứng' } }
])}
  </main>`;

  const faqForSchema = [
    { q: loc(locale, 'Are these secrets verified?', 'Beripikado ba ang mga secret na ito?', 'Các bí mật này đã được xác minh chưa?'), a: loc(locale, 'No. They come from the legacy community-reported page and no in-game test is recorded.', 'Hindi. Mula sa lumang community-reported page ang mga ito at walang naitalang in-game test.', 'Chưa. Chúng lấy từ trang cũ do cộng đồng báo cáo và chưa có kiểm thử trong game.') },
    { q: loc(locale, 'Does code 358 still work?', 'Gumagana pa ba ang code 358?', 'Mã 358 còn hoạt động không?'), a: loc(locale, 'It is listed as expired and its reward is conflicting (2,000 vs 10,000 Shillings).', 'Nakalista itong expired at may conflict ang reward (2,000 vs 10,000 Shillings).', 'Mã được liệt kê là đã hết hạn và phần thưởng bị mâu thuẫn (2.000 so với 10.000 Shillings).') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqForSchema)]),
    mainHtml,
    locale
  });
}

function renderAdminAbuse(ctx, locale, route) {
  const title = loc(locale, 'Admin Abuse Status | Garden Horizons', 'Status ng Admin Abuse | Garden Horizons', 'Trạng Thái Admin Abuse | Garden Horizons');
  const metaDescription = loc(
    locale,
    'Garden Horizons Admin Abuse status: next event date not announced, no live countdown, reported Saturday schedule marked Community Reported, and timezone table set to TBA.',
    'Status ng Admin Abuse sa Garden Horizons: hindi pa inaanunsyo ang susunod na petsa, walang live countdown, Community Reported ang lumang Saturday schedule, at TBA ang timezone table.',
    'Trạng thái Admin Abuse Garden Horizons: ngày sự kiện tiếp theo chưa được công bố, không có đếm ngược trực tiếp, lịch thứ Bảy cũ là Community Reported, và bảng múi giờ ghi TBA.'
  );
  const directAnswer = [
    loc(
      locale,
      `The next Garden Horizons Admin Abuse event date has not been announced on this site. The legacy page reported a Saturday event around 13:30 UTC, but that schedule is Community Reported and the March 21, 2026 event was marked cancelled. A countdown will only appear after an official announcement is recorded. Check the official game channels for the confirmed date; this page does not provide a live countdown while the date is unconfirmed.`,
      `Hindi pa inaanunsyo sa site na ito ang susunod na petsa ng Admin Abuse sa Garden Horizons. Iniulat ng lumang page ang Saturday event noong mga 13:30 UTC, pero Community Reported ang schedule na iyon at may label na cancelled ang March 21, 2026 event. Lalabas lamang ang countdown kapag may naitalang opisyal na anunsyo. Tingnan ang opisyal na channels ng laro para sa kumpirmadong petsa; walang live countdown ang page na ito habang hindi pa kumpirmado ang petsa.`,
      `Ngày sự kiện Admin Abuse tiếp theo của Garden Horizons chưa được công bố trên trang này. Trang cũ báo cáo sự kiện thứ Bảy khoảng 13:30 UTC, nhưng lịch đó là Community Reported và sự kiện ngày 21 tháng 3 năm 2026 được ghi là đã hủy. Đồng hồ đếm ngược chỉ xuất hiện sau khi có thông báo chính thức được ghi nhận. Hãy xem các kênh chính thức của game để biết ngày xác nhận; trang này không cung cấp đếm ngược trực tiếp khi ngày chưa được xác nhận.`
    )
  ];
  const timezones = [
    ['🇵🇭', 'Philippines (PHT)'],
    ['🌏', 'SE Asia (ICT)'],
    ['🇮🇳', 'India (IST)'],
    ['🇪🇺', 'Europe (CET)'],
    ['🇬🇧', 'UK (GMT)'],
    ['🇺🇸', 'US East (EST)'],
    ['🇺🇸', 'US West (PST)'],
    ['🇦🇺', 'Australia (AEDT)']
  ];
  const timezoneRows = timezones.map(([flag, region]) => [`${flag} ${region}`, 'TBA', '—']);

  const meteor = ctx.data.mutations.find((m) => m.id === 'meteoric');
  const tidal = ctx.data.mutations.find((m) => m.id === 'tidal');
  const meteorMultiplier = meteor ? `${meteor.multiplier}×` : 'Not recorded';
  const tidalMultiplier = tidal ? `${tidal.multiplier}×` : 'Not recorded';
  const mainHtml = `<main>
    <section id="hero" class="hero-section" style="min-height: 50vh; padding-top: 100px; padding-bottom: 40px;">
      <div class="container">
        <div class="hero-content" style="grid-template-columns: 1fr; text-align: center; padding: 32px 24px;">
          <div class="hero-text" style="text-align: center;">
            <span class="badge">${escapeHtml(loc(locale, 'Next Date TBA', 'Susunod na Petsa TBA', 'Ngày Tiếp Theo TBA'))}</span>
            <h1><span class="text-orange">Admin Abuse</span> ${escapeHtml(loc(locale, 'Status', 'Status', 'Trạng Thái'))}</h1>
            <p style="font-size: 1.1rem; margin-bottom: 24px;">${escapeHtml(loc(locale, 'No confirmed date yet. This page does not show a countdown until an official announcement is recorded.', 'Wala pang kumpirmadong petsa. Walang countdown sa page na ito hanggang may naitalang opisyal na anunsyo.', 'Chưa có ngày xác nhận. Trang này không hiển thị đếm ngược cho đến khi có thông báo chính thức được ghi nhận.'))}</p>
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Next Event Date', 'Susunod na Petsa ng Event', 'Ngày Sự Kiện Tiếp Theo'), escapeHtml(loc(locale, 'Not announced', 'Hindi pa inaanunsyo', 'Chưa công bố'))],
          [loc(locale, 'Countdown', 'Countdown', 'Đếm Ngược'), escapeHtml(loc(locale, 'Unavailable until confirmed', 'Hindi available hanggang kumpirmado', 'Không khả dụng cho đến khi xác nhận'))],
          [loc(locale, 'Reported Schedule', 'Reported na Schedule', 'Lịch Được Báo Cáo'), escapeHtml(loc(locale, 'Saturday ~13:30 UTC (Community Reported, unconfirmed)', 'Sabado ~13:30 UTC (Community Reported, hindi kumpirmado)', 'Thứ Bảy ~13:30 UTC (Community Reported, chưa xác nhận)'))],
          [uiText('lastVerified', locale), escapeHtml(ctx.data.meta.last_verification ? formatDate(ctx.data.meta.last_verification) : uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0;">
      <div class="container">
        <div class="countdown-container">
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 28px; padding: 12px 18px; background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 10px; font-size: 0.95rem; color: #f87171;">
            <span>⚠️</span>
            <span>${escapeHtml(loc(locale,
              'No official date is recorded. The legacy page said the March 21, 2026 event was cancelled; wait for an official announcement before planning around a date.',
              'Walang naitalang opisyal na petsa. Sinabi ng lumang page na kinansela ang March 21, 2026 event; maghintay ng opisyal na anunsyo bago magplano ng petsa.',
              'Chưa có ngày chính thức nào được ghi nhận. Trang cũ nói sự kiện ngày 21 tháng 3 năm 2026 đã bị hủy; hãy chờ thông báo chính thức trước khi lên kế hoạch theo ngày.'))}</span>
          </div>
          <div style="padding: 48px 24px; text-align: center;">
            <h2 style="font-size: 1.8rem; color: #fff; margin-bottom: 12px;">${escapeHtml(loc(locale, 'Next Admin Abuse date to be announced', 'Susunod na petsa ng Admin Abuse ay iaanunsyo pa', 'Ngày Admin Abuse tiếp theo sẽ được công bố'))}</h2>
            <p style="color: rgba(255,255,255,0.55); font-size: 1rem;">${escapeHtml(loc(locale, 'Countdown status: not available while the date is unconfirmed.', 'Countdown status: hindi available habang hindi pa kumpirmado ang petsa.', 'Trạng thái đếm ngược: không khả dụng khi ngày chưa được xác nhận.'))}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0; background: rgba(0, 0, 0, 0.2);">
      <div class="container">
        <div class="section-header" style="margin-bottom: 24px;">
          <h2>${escapeHtml(loc(locale, 'Event Schedule by Timezone', 'Schedule ng Event ayon sa Timezone', 'Lịch Sự Kiện Theo Múi Giờ'))}</h2>
          <p>${escapeHtml(loc(locale, 'All rows are TBA until a date is announced. Times would need conversion from the announced UTC time.', 'Lahat ng row ay TBA hanggang may iaanunsyong petsa. Kakailanganin ang conversion mula sa iaanunsyong UTC time.', 'Tất cả hàng là TBA cho đến khi có ngày được công bố. Thời gian sẽ cần quy đổi từ giờ UTC được công bố.'))}</p>
        </div>
        <div class="timezone-table-container">
          <table class="timezone-table">
            <thead><tr><th>${escapeHtml(loc(locale, 'Region', 'Rehiyon', 'Khu Vực'))}</th><th>${escapeHtml(loc(locale, 'Date', 'Petsa', 'Ngày'))}</th><th>${escapeHtml(loc(locale, 'Time', 'Oras', 'Giờ'))}</th></tr></thead>
            <tbody>
              ${timezoneRows.map(([region, date, time]) => `<tr><td><span class="flag">${region.split(' ')[0]}</span> <span>${escapeHtml(region.split(' ').slice(1).join(' '))}</span></td><td>${date}</td><td class="time-cell">${time}</td></tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="what-is" class="what-is-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'What is Admin Abuse?', 'Ano ang Admin Abuse?', 'Admin Abuse là gì?'))}</h2></div>
        <div class="what-is-content">
          <p>${escapeHtml(loc(locale,
            'Admin Abuse is described in community reports as a recurring server event where administrators trigger unusual weather, modifiers, or chaotic gameplay effects. The legacy page said events normally ran on Saturdays around 13:30 UTC, but no official schedule is recorded here.',
            'Inilalarawan ng community reports ang Admin Abuse bilang paulit-ulit na server event kung saan nagti-trigger ang administrators ng hindi karaniwang weather, modifiers, o magulong gameplay effects. Sinabi ng lumang page na karaniwang tuwing Sabado bandang 13:30 UTC ang events, pero walang opisyal na schedule na nakatala dito.',
            'Báo cáo cộng đồng mô tả Admin Abuse là sự kiện máy chủ định kỳ nơi quản trị viên kích hoạt thời tiết, hệ số hoặc hiệu ứng gameplay bất thường. Trang cũ nói sự kiện thường diễn ra thứ Bảy khoảng 13:30 UTC, nhưng không có lịch chính thức nào được ghi ở đây.'))}</p>
          <p>${escapeHtml(loc(locale,
            'Community reports also mention admin-applied weather such as Meteoric and Tidal. In the unified dataset those mutations are listed as Community Reported with no in-game test.',
            'Binabanggit din ng community reports ang admin-applied weather tulad ng Meteoric at Tidal. Sa unified dataset, nakalista ang mga mutation na iyon bilang Community Reported na walang in-game test.',
            'Báo cáo cộng đồng cũng nhắc đến thời tiết do quản trị viên tạo như Meteoric và Tidal. Trong bộ dữ liệu thống nhất, các đột biến đó được liệt kê là Community Reported và chưa có kiểm thử trong game.'))}</p>
        </div>
      </div>
    </section>

    <section class="features-section" style="padding: 60px 0;">
      <div class="container">
        <div class="section-header" style="margin-bottom: 48px;">
          <h2>${escapeHtml(loc(locale, 'What to Expect (Reported)', 'Ano ang Inaasahan (Reported)', 'Có Thể Chờ Đợi Gì (Được Báo Cáo)'))}</h2>
          <p>${escapeHtml(loc(locale, 'Community-reported possibilities; none is confirmed for the next event.', 'Mga posibilidad mula sa community reports; wala pang kumpirmado para sa susunod na event.', 'Các khả năng do cộng đồng báo cáo; chưa có mục nào được xác nhận cho sự kiện tiếp theo.'))}</p>
        </div>
        <div class="expect-grid">
          <div class="expect-card"><div class="expect-number">⚡</div><h3>${escapeHtml(loc(locale, 'Admin-Only Events', 'Admin-Only Events', 'Sự Kiện Chỉ Quản Trị Viên'))}</h3><p>${escapeHtml(loc(locale, `Community reports mention effects such as Meteor Shower and Tsunami. The legacy calculator lists Meteoric at ${meteorMultiplier} and Tidal at ${tidalMultiplier}, both Community Reported.`, `Binabanggit ng community reports ang effects tulad ng Meteor Shower at Tsunami. Nakalista sa legacy calculator ang Meteoric na ${meteorMultiplier} at Tidal na ${tidalMultiplier}, parehong Community Reported.`, `Báo cáo cộng đồng nhắc đến hiệu ứng như Meteor Shower và Tsunami. Máy tính cũ liệt kê Meteoric ${meteorMultiplier} và Tidal ${tidalMultiplier}, cả hai đều Community Reported.`))}</p></div>
          <div class="expect-card"><div class="expect-number">🌪️</div><h3>${escapeHtml(loc(locale, 'Weather & Mutations', 'Panahon at Mutations', 'Thời Tiết & Đột Biến'))}</h3><p>${escapeHtml(loc(locale, 'Events may trigger unusual weather and mutations. Check the Weather Database for the current community-reported mappings.', 'Maaaring mag-trigger ang events ng hindi karaniwang panahon at mutations. Tingnan ang Weather Database para sa kasalukuyang community-reported mappings.', 'Sự kiện có thể kích hoạt thời tiết và đột biến bất thường. Xem Cơ Sở Dữ Liệu Thời Tiết để biết ánh xạ cộng đồng báo cáo hiện tại.'))}</p></div>
          <div class="expect-card"><div class="expect-number">🎁</div><h3>${escapeHtml(loc(locale, 'Limited Rewards', 'Limitadong Rewards', 'Phần Thưởng Giới Hạn'))}</h3><p>${escapeHtml(loc(locale, 'The legacy page mentioned event rewards, but no specific reward list is confirmed. Do not rely on the old Kraken reward claims.', 'Binanggit ng lumang page ang event rewards, pero walang kumpirmadong partikular na listahan. Huwag umasa sa lumang Kraken reward claims.', 'Trang cũ có nhắc đến phần thưởng sự kiện, nhưng chưa có danh sách cụ thể nào được xác nhận. Đừng dựa vào các tuyên bố phần thưởng Kraken cũ.'))}</p></div>
          <div class="expect-card"><div class="expect-number">📖</div><h3>${escapeHtml(loc(locale, 'Story & Map Changes', 'Story at Pagbabago sa Map', 'Thay Đổi Cốt Truyện & Bản Đồ'))}</h3><p>${escapeHtml(loc(locale, 'Community reports discuss lore and map changes, but the exact next-event content is unknown until an announcement.', 'Tinatalakay ng community reports ang lore at pagbabago sa map, pero hindi alam ang eksaktong content ng susunod na event hanggang may anunsyo.', 'Báo cáo cộng đồng thảo luận về cốt truyện và thay đổi bản đồ, nhưng nội dung chính xác của sự kiện tiếp theo chưa rõ cho đến khi có thông báo.'))}</p></div>
        </div>
      </div>
    </section>

    <section class="how-to-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'How to Prepare', 'Paano Maghanda', 'Cách Chuẩn Bị'))}</h2></div>
        <div class="steps-container">
          <div class="step-card"><div class="step-number">1</div><h3>${escapeHtml(loc(locale, 'Watch for an Official Date', 'Mag-abang ng Opisyal na Petsa', 'Chờ Ngày Chính Thức'))}</h3><p>${escapeHtml(loc(locale, 'Check official game channels for a date. This page will update only when a date is recorded and confirmed.', 'Tingnan ang opisyal na channels ng laro para sa petsa. Mag-uupdate lang ang page na ito kapag may naitala at kumpirmadong petsa.', 'Theo dõi các kênh chính thức của game để biết ngày. Trang này chỉ cập nhật khi có ngày được ghi nhận và xác nhận.'))}</p></div>
          <div class="step-card"><div class="step-number">2</div><h3>${escapeHtml(loc(locale, 'Stock Seeds and Gear', 'Mag-imbak ng Seeds at Gear', 'Dự Trữ Hạt Giống và Trang Bị'))}</h3><p>${escapeHtml(loc(locale, 'Prepare seeds and sprinklers ahead of time; shop stock is limited and restock timing is Community Reported.', 'Maghanda ng seeds at sprinklers nang maaga; limitado ang stock at Community Reported ang restock timing.', 'Chuẩn bị hạt giống và hệ thống tưới trước; hàng trong cửa hàng có hạn và thời gian nhập hàng là Community Reported.'))}</p></div>
          <div class="step-card"><div class="step-number">3</div><h3>${escapeHtml(loc(locale, 'Check Weather and Value', 'Tingnan ang Panahon at Halaga', 'Kiểm Tra Thời Tiết và Giá Trị'))}</h3><p>${escapeHtml(loc(locale, 'Use the Weather Database and Calculator to plan crops for reported mutation conditions.', 'Gamitin ang Weather Database at Calculator para magplano ng crops para sa reported mutation conditions.', 'Dùng Cơ Sở Dữ Liệu Thời Tiết và Máy Tính để lên kế hoạch cây trồng theo điều kiện đột biến được báo cáo.'))}</p></div>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'When is the next Admin Abuse?', 'Kailan ang susunod na Admin Abuse?', 'Khi nào có Admin Abuse tiếp theo?'),
    a: `<p>${escapeHtml(loc(locale, 'No date is announced or recorded. The legacy page said the March 21, 2026 event was cancelled and the next date was TBA.', 'Walang iaanunsyo o naitalang petsa. Sinabi ng lumang page na kinansela ang March 21, 2026 event at TBA ang susunod na petsa.', 'Chưa có ngày nào được công bố hoặc ghi nhận. Trang cũ nói sự kiện ngày 21 tháng 3 năm 2026 đã bị hủy và ngày tiếp theo là TBA.'))}</p>`
  },
  {
    q: loc(locale, 'Are Admin Abuse events weekly on Saturdays?', 'Lingguhan ba tuwing Sabado ang Admin Abuse?', 'Admin Abuse có diễn ra hàng tuần vào thứ Bảy không?'),
    a: `<p>${escapeHtml(loc(locale, 'The legacy page described a Saturday schedule around 13:30 UTC, but that is Community Reported and unconfirmed. Do not treat it as a guaranteed weekly event.', 'Inilarawan ng lumang page ang Saturday schedule bandang 13:30 UTC, pero Community Reported at hindi kumpirmado iyon. Huwag ituring na garantisadong lingguhang event.', 'Trang cũ mô tả lịch thứ Bảy khoảng 13:30 UTC, nhưng đó là Community Reported và chưa xác nhận. Đừng coi đó là sự kiện hàng tuần được đảm bảo.'))}</p>`
  },
  {
    q: loc(locale, 'Why is there no countdown?', 'Bakit walang countdown?', 'Vì sao không có đếm ngược?'),
    a: `<p>${escapeHtml(loc(locale, 'A countdown needs a confirmed date. The old March 21, 2026 countdown script was removed because that event was reported cancelled.', 'Kailangan ng countdown ang kumpirmadong petsa. Tinanggal ang lumang March 21, 2026 countdown script dahil reported cancelled ang event na iyon.', 'Đồng hồ đếm ngược cần ngày được xác nhận. Tập lệnh đếm ngược cũ cho ngày 21 tháng 3 năm 2026 đã được gỡ vì sự kiện đó được báo cáo đã hủy.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyVerification(ctx, locale, {
  sourceIds: ['legacy-site-content', 'fandom-wiki'],
  knownExceptions: loc(locale,
    'The legacy page mixed a cancelled March 21, 2026 notice with a March 14, 2026 preview and an obsolete countdown script. Those stale date-specific pieces were removed; only the TBA status and reported schedule remain.',
    'Pinagsama ng lumang page ang cancelled na March 21, 2026 notice sa March 14, 2026 preview at lumang countdown script. Tinanggal ang mga lumang date-specific na bahagi; ang TBA status at reported schedule na lang ang natira.',
    'Trang cũ trộn thông báo đã hủy ngày 21 tháng 3 năm 2026 với phần xem trước ngày 14 tháng 3 năm 2026 và tập lệnh đếm ngược cũ. Các phần ngày cũ đó đã được gỡ; chỉ còn trạng thái TBA và lịch được báo cáo.')
})}
${legacyRelated(ctx, locale, [
  { href: '/updates/', en: { title: 'Updates & Roadmap', description: 'Reported updates and unconfirmed roadmap' }, ph: { title: 'Updates at Roadmap', description: 'Reported updates at hindi kumpirmadong roadmap' }, vn: { title: 'Cập Nhật & Lộ Trình', description: 'Cập nhật được báo cáo và lộ trình chưa xác nhận' } },
  { href: '/mutations/', en: { title: 'Mutation Database', description: 'Meteoric, Tidal, and all other documented multipliers' }, ph: { title: 'Database ng Mutations', description: 'Meteoric, Tidal, at lahat ng dokumentadong multiplier' }, vn: { title: 'Cơ Sở Dữ Liệu Đột Biến', description: 'Meteoric, Tidal và mọi hệ số được ghi nhận' } },
  { href: '/weather/', en: { title: 'Weather Database', description: 'Weather triggers and mutation mappings' }, ph: { title: 'Database ng Panahon', description: 'Weather triggers at mutation mappings' }, vn: { title: 'Cơ Sở Dữ Liệu Thời Tiết', description: 'Điều kiện thời tiết và ánh xạ đột biến' } },
  { href: '/feedback/', en: { title: 'Report an Event Date', description: 'Send an official date or correction with evidence' }, ph: { title: 'Mag-report ng Petsa ng Event', description: 'Magpadala ng opisyal na petsa o correction na may ebidensya' }, vn: { title: 'Báo Cáo Ngày Sự Kiện', description: 'Gửi ngày chính thức hoặc chỉnh sửa kèm bằng chứng' } }
])}
  </main>`;

  const faqForSchema = [
    { q: loc(locale, 'When is the next Admin Abuse?', 'Kailan ang susunod na Admin Abuse?', 'Khi nào có Admin Abuse tiếp theo?'), a: loc(locale, 'No date is announced or recorded; the legacy page said the next date was TBA.', 'Walang iaanunsyo o naitalang petsa; sinabi ng lumang page na TBA ang susunod na petsa.', 'Chưa có ngày nào được công bố hoặc ghi nhận; trang cũ nói ngày tiếp theo là TBA.') },
    { q: loc(locale, 'Are Admin Abuse events weekly on Saturdays?', 'Lingguhan ba tuwing Sabado ang Admin Abuse?', 'Admin Abuse có diễn ra hàng tuần vào thứ Bảy không?'), a: loc(locale, 'The legacy page described a Saturday schedule around 13:30 UTC, but that is Community Reported and unconfirmed.', 'Inilarawan ng lumang page ang Saturday schedule bandang 13:30 UTC, pero Community Reported at hindi kumpirmado iyon.', 'Trang cũ mô tả lịch thứ Bảy khoảng 13:30 UTC, nhưng đó là Community Reported và chưa xác nhận.') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqForSchema)]),
    mainHtml,
    locale
  });
}

function renderFeedback(ctx, locale, route) {
  const title = loc(locale, 'Feedback | Garden Horizons', 'Feedback | Garden Horizons', 'Phản Hồi | Garden Horizons');
  const metaDescription = loc(
    locale,
    'Send GardenHorizons.org feedback, bug reports, feature requests, or data corrections with evidence for review.',
    'Magpadala ng feedback, bug report, feature request, o data correction sa GardenHorizons.org na may ebidensya para sa review.',
    'Gửi phản hồi, báo lỗi, yêu cầu tính năng hoặc chỉnh sửa dữ liệu cho GardenHorizons.org kèm bằng chứng để xem xét.'
  );
  const directAnswer = [
    loc(
      locale,
      `Use the feedback form on this page to report a bug, suggest a feature, correct a data value, or share general feedback about GardenHorizons.org. For data corrections, include the page or dataset, the current value, the observed value, the game version, the date, and screenshot or video evidence so the report can be reviewed. Submitting feedback does not change the dataset automatically; corrections are reviewed against the correction policy and verification status labels.`,
      `Gamitin ang feedback form sa page na ito para mag-report ng bug, magmungkahi ng feature, magtama ng data value, o magbahagi ng general feedback tungkol sa GardenHorizons.org. Para sa data corrections, isama ang page o dataset, kasalukuyang value, naobserbahang value, game version, petsa, at screenshot o video evidence para masuri ang report. Hindi awtomatikong binabago ng feedback ang dataset; sinusuri ang corrections ayon sa correction policy at verification status labels.`,
      `Dùng biểu mẫu phản hồi trên trang này để báo lỗi, đề xuất tính năng, sửa giá trị dữ liệu hoặc chia sẻ phản hồi chung về GardenHorizons.org. Với chỉnh sửa dữ liệu, hãy gồm trang hoặc bộ dữ liệu, giá trị hiện tại, giá trị quan sát được, phiên bản game, ngày và ảnh chụp hoặc video làm bằng chứng để xem xét. Gửi phản hồi không tự động thay đổi bộ dữ liệu; các chỉnh sửa được xem xét theo chính sách chỉnh sửa và nhãn trạng thái xác minh.`
    )
  ];
  const copy = {
    emailLabel: loc(locale, 'Your Email (Optional)', 'Ang Email Mo (Opsyonal)', 'Email Của Bạn (Tùy Chọn)'),
    messageLabel: loc(locale, 'Your Message', 'Ang Mensahe Mo', 'Tin Nhắn Của Bạn'),
    messagePlaceholder: loc(locale, 'Tell us what\'s on your mind, including page, observed value, date, and evidence for data corrections...', 'Ikwento ang nasa isip mo, kasama ang page, naobserbahang value, petsa, at ebidensya para sa data corrections...', 'Cho chúng tôi biết ý kiến của bạn, gồm trang, giá trị quan sát, ngày và bằng chứng cho chỉnh sửa dữ liệu...'),
    send: loc(locale, 'Send Feedback', 'Ipadala ang Feedback', 'Gửi Phản Hồi'),
    success: loc(locale, 'Thank you! Your feedback has been sent successfully.', 'Salamat! Matagumpay na naipadala ang feedback mo.', 'Cảm ơn! Phản hồi của bạn đã được gửi thành công.')
  };
  const canShowSuccess = ctx.routes && ctx.routes.has(route);
  const nextUrl = `${BASE_URL}${route}?sent=1`;
  const script = `(function(){var form=document.getElementById('feedbackForm');var success=document.getElementById('successMessage');if(!form||!success)return;if(new URLSearchParams(window.location.search).get('sent')==='1'){success.style.display='block';form.reset();}})();`;
  const responses = [
    { icon: '🐛', title: loc(locale, 'Bug Reports', 'Bug Reports', 'Báo Lỗi'), desc: loc(locale, 'Found something broken on the site? Include the page and what you expected to see.', 'May sirang bagay sa site? Isama ang page at kung ano ang inaasahan mong makita.', 'Phát hiện lỗi trên trang? Hãy gồm trang và điều bạn mong đợi.') },
    { icon: '📊', title: loc(locale, 'Data Corrections', 'Mga Data Correction', 'Chỉnh Sửa Dữ Liệu'), desc: loc(locale, 'Include the dataset or page, current value, observed value, game version, date, and screenshot or video evidence.', 'Isama ang dataset o page, kasalukuyang value, naobserbahang value, game version, petsa, at screenshot o video evidence.', 'Gồm bộ dữ liệu hoặc trang, giá trị hiện tại, giá trị quan sát, phiên bản game, ngày và ảnh chụp hoặc video bằng chứng.') },
    { icon: '💡', title: loc(locale, 'Feature Requests', 'Mga Feature Request', 'Yêu Cầu Tính Năng'), desc: loc(locale, 'Suggest a tool, page, or dataset improvement that would help players.', 'Magmungkahi ng tool, page, o dataset improvement na makakatulong sa players.', 'Đề xuất công cụ, trang hoặc cải tiến bộ dữ liệu hữu ích cho người chơi.') },
    { icon: '💬', title: loc(locale, 'General Feedback', 'Pangkalahatang Feedback', 'Phản Hồi Chung'), desc: loc(locale, 'Share thoughts about the site\'s tools, wording, or usability.', 'Ibahagi ang saloobin tungkol sa tools, wording, o usability ng site.', 'Chia sẻ ý kiến về công cụ, cách diễn đạt hoặc trải nghiệm sử dụng của trang.') }
  ];
  const responsesHtml = responses.map((item) => `
          <div class="theory-card">
            <div class="theory-header"><span class="theory-icon">${item.icon}</span><h3>${escapeHtml(item.title)}</h3></div>
            <p>${escapeHtml(item.desc)}</p>
          </div>`).join('');

  const mainHtml = `<main>
    <section class="hero-section" style="min-height: 40vh; padding-top: 100px; padding-bottom: 20px;">
      <div class="container">
        <div class="hero-content" style="grid-template-columns: 1fr; text-align: center; padding: 0 24px;">
          <div class="hero-text" style="text-align: center;">
            <h1 style="font-size: 2.5rem; margin-bottom: 20px;">${escapeHtml(loc(locale, 'Garden Horizons Fan Site Feedback', 'Feedback sa Garden Horizons Fan Site', 'Phản Hồi Trang Fan Garden Horizons'))}</h1>
            <p style="font-size: 1.15rem; color: var(--clr-text-muted);">${escapeHtml(loc(locale, 'Report a bug, correct a data value, suggest a feature, or share feedback about this fan site.', 'Mag-report ng bug, magtama ng data value, magmungkahi ng feature, o magbahagi ng feedback tungkol sa fan site na ito.', 'Báo lỗi, sửa giá trị dữ liệu, đề xuất tính năng hoặc chia sẻ phản hồi về trang fan này.'))}</p>
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Form Handler', 'Form Handler', 'Bộ Xử Lý Biểu Mẫu'), 'Formspree'],
          [loc(locale, 'Required Field', 'Kinakailangang Field', 'Trường Bắt Buộc'), escapeHtml(loc(locale, 'Message', 'Mensahe', 'Tin nhắn'))],
          [loc(locale, 'Automatic Data Change', 'Awtomatikong Pagbabago sa Data', 'Thay Đổi Dữ Liệu Tự Động'), escapeHtml(loc(locale, 'No', 'Wala', 'Không'))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section class="answer-section" id="feedback-form">
      <div class="container">
        <div style="max-width: 700px; margin: 0 auto; background: var(--bg-glass); border: 2px solid var(--border-glass); border-radius: 20px; padding: 40px; backdrop-filter: blur(12px);">
          <form action="https://formspree.io/f/mojnzlwq" method="POST" id="feedbackForm">
            <input type="hidden" name="_subject" value="GardenHorizons.org feedback">
            <input type="hidden" name="_next" value="${escapeHtml(nextUrl)}">
            <div style="margin-bottom: 24px;">
              <label for="email" style="display: block; color: #fff; font-weight: 600; margin-bottom: 8px; font-size: 1rem;">${escapeHtml(copy.emailLabel)}</label>
              <input type="email" id="email" name="email" placeholder="your@email.com" style="width: 100%; background: rgba(0, 0, 0, 0.3); border: 2px solid var(--border-glass); border-radius: 12px; padding: 12px 16px; color: #fff; font-size: 1rem; font-family: inherit;">
            </div>
            <div style="margin-bottom: 24px;">
              <label for="message" style="display: block; color: #fff; font-weight: 600; margin-bottom: 8px; font-size: 1rem;">${escapeHtml(copy.messageLabel)} <span style="color: #ff6b6b;">*</span></label>
              <textarea id="message" name="message" required rows="8" placeholder="${escapeHtml(copy.messagePlaceholder)}" style="width: 100%; background: rgba(0, 0, 0, 0.3); border: 2px solid var(--border-glass); border-radius: 12px; padding: 12px 16px; color: #fff; font-size: 1rem; font-family: inherit; resize: vertical;"></textarea>
            </div>
            <button type="submit" style="width: 100%; background: var(--clr-green-main); color: #fff; border: none; border-radius: 12px; padding: 16px; font-size: 1.1rem; font-weight: 700; cursor: pointer; transition: all 0.3s ease; font-family: inherit;">${escapeHtml(copy.send)}</button>
            <div id="successMessage" style="display: none; margin-top: 20px; padding: 16px; background: rgba(132, 192, 97, 0.2); border: 2px solid rgba(132, 192, 97, 0.5); border-radius: 12px; color: var(--clr-green-main); text-align: center;">✅ ${escapeHtml(copy.success)}</div>
          </form>
        </div>
      </div>
    </section>

    <section class="answer-section" style="background: rgba(0, 0, 0, 0.2);">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'What can you share?', 'Ano ang maibabahagi mo?', 'Bạn có thể chia sẻ gì?'))}</h2></div>
        <div class="theories-grid">${responsesHtml}</div>
      </div>
    </section>

    <section id="correction-policy" class="what-is-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'How Data Corrections Are Reviewed', 'Paano Sinusuri ang Data Corrections', 'Cách Xem Xét Chỉnh Sửa Dữ Liệu'))}</h2></div>
        <div class="what-is-content">
          <p>${escapeHtml(loc(locale,
            'A correction report is checked against the correction policy, source policy, and verification records before any dataset value changes. Community Reported values can be replaced with Verified values only after an in-game test with evidence is recorded.',
            'Sinusuri ang correction report ayon sa correction policy, source policy, at verification records bago baguhin ang anumang value sa dataset. Mapapalitan lamang ang Community Reported values ng Verified values kapag may naitalang in-game test na may ebidensya.',
            'Báo cáo chỉnh sửa được đối chiếu với chính sách chỉnh sửa, chính sách nguồn và hồ sơ xác minh trước khi thay đổi giá trị trong bộ dữ liệu. Giá trị Community Reported chỉ có thể được thay bằng Verified sau khi có kiểm thử trong game kèm bằng chứng.'))}</p>
          <p>${escapeHtml(loc(locale, 'Read the policies:', 'Basahin ang mga patakaran:', 'Đọc các chính sách:'))} <a href="/data/citation-policy/">${escapeHtml(loc(locale, 'Citation Policy', 'Patakaran sa Pagsipi', 'Chính Sách Trích Dẫn'))}</a>, <a href="/data/verification/">${escapeHtml(loc(locale, 'Verification Status', 'Status ng Beripikasyon', 'Trạng Thái Xác Minh'))}</a>, <a href="/about/">${escapeHtml(loc(locale, 'About & Policies', 'Tungkol at Mga Patakaran', 'Giới Thiệu & Chính Sách'))}</a>.</p>
        </div>
      </div>
    </section>
${faqSection([
  {
    q: loc(locale, 'How do I report a wrong number?', 'Paano mag-report ng maling numero?', 'Làm sao báo cáo một con số sai?'),
    a: `<p>${escapeHtml(loc(locale, 'Use the form and include the page or dataset, current value, observed value, game version, date, and screenshot or video evidence.', 'Gamitin ang form at isama ang page o dataset, kasalukuyang value, naobserbahang value, game version, petsa, at screenshot o video evidence.', 'Dùng biểu mẫu và gồm trang hoặc bộ dữ liệu, giá trị hiện tại, giá trị quan sát, phiên bản game, ngày và ảnh chụp hoặc video bằng chứng.'))}</p>`
  },
  {
    q: loc(locale, 'Will my report be marked Verified automatically?', 'Awtomatikong magiging Verified ba ang report ko?', 'Báo cáo của tôi có tự động được đánh dấu Verified không?'),
    a: `<p>${escapeHtml(loc(locale, 'No. Reports are reviewed and need test evidence before a value changes to Verified. Until then it stays Community Reported or Unverified.', 'Hindi. Sinusuri ang mga report at kailangan ng test evidence bago maging Verified ang isang value. Hanggang noon, mananatili itong Community Reported o Unverified.', 'Không. Báo cáo được xem xét và cần bằng chứng kiểm thử trước khi giá trị chuyển sang Verified. Trước đó nó vẫn là Community Reported hoặc Unverified.'))}</p>`
  },
  {
    q: loc(locale, 'How quickly will I get a reply?', 'Gaano kabilis ang reply?', 'Bao lâu tôi nhận được phản hồi?'),
    a: `<p>${escapeHtml(loc(locale, 'There is no guaranteed response time. Valid corrections are recorded in the data changelog when they are applied.', 'Walang garantisadong response time. Nakatala ang mga valid correction sa data changelog kapag naisama na.', 'Không có thời gian phản hồi được đảm bảo. Các chỉnh sửa hợp lệ được ghi vào nhật ký thay đổi dữ liệu khi được áp dụng.'))}</p>`
  }
], escapeHtml(uiText('faq', locale)))}
${legacyRelated(ctx, locale, [
  { href: '/data/verification/', en: { title: 'Verification Status', description: 'Current test queue and status labels' }, ph: { title: 'Status ng Beripikasyon', description: 'Kasalukuyang test queue at status labels' }, vn: { title: 'Trạng Thái Xác Minh', description: 'Hàng đợi kiểm thử hiện tại và nhãn trạng thái' } },
  { href: '/data/citation-policy/', en: { title: 'Citation Policy', description: 'How to cite data and report errors' }, ph: { title: 'Patakaran sa Pagsipi', description: 'Paano mag-cite ng data at mag-report ng error' }, vn: { title: 'Chính Sách Trích Dẫn', description: 'Cách trích dẫn dữ liệu và báo lỗi' } },
  { href: '/about/', en: { title: 'About & Policies', description: 'Editorial, correction, and source policies' }, ph: { title: 'Tungkol at Mga Patakaran', description: 'Editorial, correction, at source policies' }, vn: { title: 'Giới Thiệu & Chính Sách', description: 'Chính sách biên tập, chỉnh sửa và nguồn' } }
])}
  </main>`;

  const faqForSchema = [
    { q: loc(locale, 'How do I report a wrong number?', 'Paano mag-report ng maling numero?', 'Làm sao báo cáo một con số sai?'), a: loc(locale, 'Use the form and include the page or dataset, current value, observed value, game version, date, and evidence.', 'Gamitin ang form at isama ang page o dataset, kasalukuyang value, naobserbahang value, game version, petsa, at ebidensya.', 'Dùng biểu mẫu và gồm trang hoặc bộ dữ liệu, giá trị hiện tại, giá trị quan sát, phiên bản game, ngày và bằng chứng.') },
    { q: loc(locale, 'Will my report be marked Verified automatically?', 'Awtomatikong magiging Verified ba ang report ko?', 'Báo cáo của tôi có tự động được đánh dấu Verified không?'), a: loc(locale, 'No. Reports are reviewed and need test evidence before a value changes to Verified.', 'Hindi. Sinusuri ang mga report at kailangan ng test evidence bago maging Verified ang isang value.', 'Không. Báo cáo được xem xét và cần bằng chứng kiểm thử trước khi giá trị chuyển sang Verified.') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqForSchema), {
      '@type': 'ContactPage',
      '@id': `${BASE_URL}${route}#contact`,
      url: `${BASE_URL}${route}`,
      name: title
    }]),
    mainHtml,
    locale,
    scripts: [{ inline: script }]
  });
}

function renderLocalizedCalculator(ctx, locale, route) {
  const title = loc(locale, 'Garden Horizons Calculator | Value at Profit', 'Garden Horizons Calculator | Halaga at Profit', 'Garden Horizons Calculator | Giá Trị & Lợi Nhuận');
  const metaDescription = loc(
    locale,
    'Filipino guide to the Garden Horizons crop value calculator: formula, data coverage, Community Reported labels, and link to the interactive English calculator.',
    'Gabay sa Filipino para sa Garden Horizons crop value calculator: formula, data coverage, Community Reported labels, at link sa interactive na English calculator.',
    'Hướng dẫn tiếng Việt cho máy tính giá trị cây Garden Horizons: công thức, phạm vi dữ liệu, nhãn Community Reported và liên kết đến máy tính tiếng Anh.'
  );
  const directAnswer = [
    loc(
      locale,
      'Ang interactive na Garden Horizons calculator ay nasa English na pahina (/calculator/). Ang estimated value ay base value × growth stage multiplier × mutation multiplier; lahat ng numeric values ay Community Reported muna hanggang may naitalang in-game test. Gamitin ang calculator bilang estimate, hindi opisyal na presyo.',
      'Ang interactive na Garden Horizons calculator ay nasa English na pahina (/calculator/). Ang estimated value ay base value × growth stage multiplier × mutation multiplier; lahat ng numeric values ay Community Reported muna hanggang may naitalang in-game test. Gamitin ang calculator bilang estimate, hindi opisyal na presyo.',
      'Máy tính Garden Horizons tương tác nằm trên trang tiếng Anh (/calculator/). Giá trị ước tính = giá trị gốc × hệ số giai đoạn chín × hệ số đột biến; mọi giá trị số hiện là Community Reported cho đến khi có kiểm thử trong game. Hãy dùng máy tính như ước tính, không phải giá chính thức.'
    )
  ];
  const mainHtml = `<main>
    <section class="hero-section answer-hero">
      <div class="container">
        <div class="hero-content answer-hero-content">
          <div class="hero-text">
            <span class="badge">${escapeHtml(loc(locale, 'Community Reported Data', 'Community Reported na Data', 'Dữ Liệu Community Reported'))}</span>
            <h1>Garden Horizons <span class="text-green">Calculator</span></h1>
            <p>${escapeHtml(loc(locale, 'Interactive tool opens on the English page. This page explains the formula and data status in Filipino.', 'Nasa English page ang interactive tool. Ipinapaliwanag ng page na ito ang formula at status ng data sa Filipino.', 'Công cụ tương tác mở trên trang tiếng Anh. Trang này giải thích công thức và trạng thái dữ liệu bằng tiếng Việt.'))}</p>
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Formula', 'Formula', 'Công Thức'), 'Base value × growth stage × mutation multiplier'],
          [loc(locale, 'Plants', 'Halaman', 'Cây'), String(ctx.data.plants.length)],
          [loc(locale, 'Mutations', 'Mutations', 'Đột Biến'), String(ctx.data.mutations.length)],
          [loc(locale, 'Verified Values', 'Beripikadong Value', 'Giá Trị Đã Xác Minh'), '0'],
          [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'Open the Calculator', 'Buksan ang Calculator', 'Mở Máy Tính'))}</h2></div>
        <p>${escapeHtml(loc(locale, 'The interactive calculator is only available in English for now.', 'Ang interactive calculator ay English lang muna sa ngayon.', 'Máy tính tương tác hiện chỉ có bằng tiếng Anh.'))}</p>
        <p style="margin-top: 16px;"><a class="btn btn-primary btn-large" href="/calculator/">${escapeHtml(loc(locale, 'Open English Calculator', 'Buksan ang English Calculator', 'Mở Máy Tính Tiếng Anh'))}</a> <a class="btn btn-secondary btn-large" href="${localizedHref('/mutations/', locale)}">${escapeHtml(loc(locale, 'View Mutations', 'Tingnan ang Mutations', 'Xem Đột Biến'))}</a></p>
      </div>
    </section>

    <section class="what-is-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'How the Estimate Works', 'Paano Gumagana ang Estimate', 'Cách Tính Ước Tính'))}</h2></div>
        <div class="what-is-content">
          <p>${escapeHtml(loc(locale,
            'The calculator uses the planted crop\'s base value, multiplies by the selected ripeness stage, and then applies one or more mutation multipliers. The legacy stacking calculation adds mutation multipliers together; that rule is marked Conflicting because community sources disagree.',
            'Ginagamit ng calculator ang base value ng crop, pinaparami sa napiling ripeness stage, at pagkatapos ay inilalapat ang isa o higit pang mutation multiplier. Pinagsasama-sama ng lumang stacking calculation ang mutation multipliers; may label na Conflicting ang rule na iyon dahil hindi magkasundo ang community sources.',
            'Máy tính dùng giá trị gốc của cây, nhân với giai đoạn chín đã chọn, rồi áp dụng một hoặc nhiều hệ số đột biến. Cách tính xếp chồng cũ cộng các hệ số đột biến với nhau; quy tắc đó bị gắn nhãn Conflicting vì các nguồn cộng đồng không đồng ý.'))}</p>
          <p>${escapeHtml(loc(locale, 'See the ', 'Tingnan ang ', 'Xem '))}<a href="/guides/mutation-stacking/">${escapeHtml(loc(locale, 'Mutation Stacking Guide', 'Gabay sa Mutation Stacking', 'Hướng Dẫn Stack Đột Biến'))}</a> ${escapeHtml(loc(locale, 'and', 'at', 'và'))} <a href="/plants/">${escapeHtml(loc(locale, 'Plant Database', 'Database ng Halaman', 'Cơ Sở Dữ Liệu Cây'))}</a>.</p>
        </div>
      </div>
    </section>
${legacyVerification(ctx, locale, {
  sourceIds: ['fandom-wiki'],
  knownExceptions: loc(locale,
    'The legacy localized page said the calculator uses official Wiki formulas. The current English calculator uses community-reported legacy values from the Fandom Wiki and is labeled Community Reported.',
    'Sinabi ng lumang localized page na gumagamit ang calculator ng official Wiki formulas. Ginagamit ng kasalukuyang English calculator ang community-reported na legacy values mula sa Fandom Wiki at may label na Community Reported.',
    'Trang bản địa hóa cũ nói máy tính dùng công thức Wiki chính thức. Máy tính tiếng Anh hiện tại dùng giá trị cũ do cộng đồng báo cáo từ Fandom Wiki và được gắn nhãn Community Reported.')
})}
${legacyRelated(ctx, locale, [
  { href: '/calculator/', en: { title: 'Interactive Calculator', description: 'Open the English calculator' }, ph: { title: 'Interactive Calculator', description: 'Buksan ang English calculator' }, vn: { title: 'Máy Tính Tương Tác', description: 'Mở máy tính tiếng Anh' } },
  { href: '/mutations/', en: { title: 'Mutation Database', description: 'Multipliers and triggers' }, ph: { title: 'Database ng Mutations', description: 'Multipliers at triggers' }, vn: { title: 'Cơ Sở Dữ Liệu Đột Biến', description: 'Hệ số và điều kiện kích hoạt' } },
  { href: '/plants/', en: { title: 'Plant Database', description: 'Base values and seed costs' }, ph: { title: 'Database ng Halaman', description: 'Base values at seed costs' }, vn: { title: 'Cơ Sở Dữ Liệu Cây', description: 'Giá trị gốc và giá hạt giống' } },
  { href: '/data/verification/', en: { title: 'Verification Status', description: 'Test queue and labels' }, ph: { title: 'Status ng Beripikasyon', description: 'Test queue at labels' }, vn: { title: 'Trạng Thái Xác Minh', description: 'Hàng đợi kiểm thử và nhãn' } }
])}
  </main>`;

  const faqItems = [
    { q: loc(locale, 'Is the calculator available in Filipino or Vietnamese?', 'Available ba ang calculator sa Filipino o Vietnamese?', 'Máy tính có sẵn bằng tiếng Filipino hoặc tiếng Việt không?'), a: loc(locale, 'Not yet. The interactive tool is on the English page; this page explains the formula locally.', 'Wala pa. Nasa English page ang interactive tool; ipinapaliwanag ng page na ito ang formula sa lokal na wika.', 'Chưa. Công cụ tương tác nằm trên trang tiếng Anh; trang này giải thích công thức bằng ngôn ngữ địa phương.') },
    { q: loc(locale, 'Are the calculator values verified?', 'Beripikado ba ang mga value sa calculator?', 'Các giá trị trong máy tính đã được xác minh chưa?'), a: loc(locale, 'No. They are Community Reported legacy values until in-game tests are recorded.', 'Hindi. Community Reported na legacy values ang mga ito hanggang may naitalang in-game test.', 'Chưa. Chúng là giá trị cũ Community Reported cho đến khi có kiểm thử trong game được ghi nhận.') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqItems)]),
    mainHtml,
    locale
  });
}

function renderLocalizedMutations(ctx, locale, route) {
  const title = loc(locale, 'Garden Horizons Mutations | Multipliers at Triggers', 'Garden Horizons Mutations | Multipliers at Triggers', 'Garden Horizons Mutations | Hệ Số và Điều Kiện');
  const metaDescription = loc(
    locale,
    `Data-driven Garden Horizons mutation list with all ${ctx.data.mutations.length} community-reported multipliers, weather triggers, combination rules, and stacking conflict notes.`,
    `Data-driven na listahan ng mutations sa Garden Horizons na may lahat ng ${ctx.data.mutations.length} community-reported multipliers, weather triggers, combination rules, at stacking conflict notes.`,
    `Danh sách đột biến Garden Horizons từ dữ liệu với đủ ${ctx.data.mutations.length} hệ số do cộng đồng báo cáo, điều kiện thời tiết, quy tắc kết hợp và ghi chú xung đột xếp chồng.`
  );
  const weatherMap = {};
  for (const weather of ctx.data.weather) {
    for (const id of weather.mutations || []) weatherMap[id] = weather.name;
  }
  const mutationRows = ctx.data.mutations.map((mutation) => [
    `${mutation.emoji || ''} ${mutation.name}`.trim(),
    `${mutation.multiplier}×`,
    mutation.trigger,
    weatherMap[mutation.id] || mutation.source_weather || '—',
    { html: statusBadge(mutation.verification_status) }
  ]);
  const mutationName = Object.fromEntries(ctx.data.mutations.map((m) => [m.id, m.name]));
  const comboRows = ctx.data.mutationCombinations.map((combo) => {
    const result = combo.result_mutation_id ? mutationName[combo.result_mutation_id] || combo.result_mutation_id : '—';
    const inputs = (combo.inputs || []).map((id) => mutationName[id] || id);
    const oneOf = (combo.requires_one_of || []).map((id) => mutationName[id] || id);
    const trigger = inputs.join(' + ') + (oneOf.length ? ` + (${oneOf.join(' | ')})` : '');
    const label = combo.type === 'incompatible'
      ? loc(locale, 'Incompatible', 'Hindi compatible', 'Không tương thích')
      : loc(locale, 'Combine', 'Pagsamahin', 'Kết hợp');
    return [result, label, trigger, combo.tested ? loc(locale, 'Tested', 'Nasubok', 'Đã kiểm thử') : loc(locale, 'Not tested', 'Hindi pa nasubok', 'Chưa kiểm thử'), { html: statusBadge(combo.verification_status) }];
  });
  const directAnswer = [
    loc(
      locale,
      `Nakalista sa page na ito ang ${ctx.data.mutations.length} mutations mula sa unified dataset, kasama ang ${ctx.data.mutationCombinations.length} documented combinations. Lahat ng multipliers ay kasalukuyang Community Reported at walang naitalang in-game test; ang stacking rule ay may label na Conflicting dahil hindi magkasundo ang community sources. Gamitin ang English calculator para sa estimate at tingnan ang verification page para sa test status.`,
      `Nakalista sa page na ito ang ${ctx.data.mutations.length} mutations mula sa unified dataset, kasama ang ${ctx.data.mutationCombinations.length} documented combinations. Lahat ng multipliers ay kasalukuyang Community Reported at walang naitalang in-game test; ang stacking rule ay may label na Conflicting dahil hindi magkasundo ang community sources. Gamitin ang English calculator para sa estimate at tingnan ang verification page para sa test status.`,
      `Trang này liệt kê ${ctx.data.mutations.length} đột biến từ bộ dữ liệu thống nhất, cùng ${ctx.data.mutationCombinations.length} tổ hợp được ghi nhận. Mọi hệ số hiện là Community Reported và chưa có kiểm thử trong game nào được ghi nhận; quy tắc xếp chồng bị gắn nhãn Conflicting vì các nguồn cộng đồng không đồng ý. Hãy dùng máy tính tiếng Anh để ước tính và xem trang xác minh để biết trạng thái kiểm thử.`
    )
  ];
  const mainHtml = `<main>
    <section class="hero-section answer-hero">
      <div class="container">
        <div class="hero-content answer-hero-content">
          <div class="hero-text">
            <span class="badge">${escapeHtml(loc(locale, 'Community Reported Data', 'Community Reported na Data', 'Dữ Liệu Community Reported'))}</span>
            <h1>Garden Horizons <span class="text-green">Mutations</span></h1>
            <p>${escapeHtml(loc(locale, 'All documented mutations from the unified dataset, with multipliers, triggers, and verification labels.', 'Lahat ng dokumentadong mutations mula sa unified dataset, na may multipliers, triggers, at verification labels.', 'Toàn bộ đột biến được ghi nhận từ bộ dữ liệu thống nhất, kèm hệ số, điều kiện kích hoạt và nhãn xác minh.'))}</p>
          </div>
        </div>
      </div>
    </section>
${directAnswerHtml(directAnswer, uiText('directAnswer', locale))}

    <section class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(uiText('keyFacts', locale))}</h2></div>
        ${keyFactsTable([
          [loc(locale, 'Mutations', 'Mutations', 'Đột Biến'), String(ctx.data.mutations.length)],
          [loc(locale, 'Documented Combinations', 'Dokumentadong Combinations', 'Tổ Hợp Được Ghi Nhận'), `${ctx.data.mutationCombinations.length} (${ctx.data.mutationCombinations.filter((c) => c.tested).length} tested)`],
          [loc(locale, 'Verified Multipliers', 'Beripikadong Multipliers', 'Hệ Số Đã Xác Minh'), '0'],
          [loc(locale, 'Stacking Rule', 'Stacking Rule', 'Quy Tắc Xếp Chồng'), statusBadge('conflicting')],
          [uiText('gameVersion', locale), escapeHtml(ctx.data.meta.game_version || uiText('notRecorded', locale))],
          [uiText('dataStatus', locale), statusBadge('community_reported')]
        ])}
      </div>
    </section>

    <section id="mutation-table" class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'Mutation Multipliers', 'Mga Mutation Multiplier', 'Hệ Số Đột Biến'))}</h2></div>
        ${dataTable({
          caption: loc(locale, 'All mutations in the unified dataset', 'Lahat ng mutations sa unified dataset', 'Tất cả đột biến trong bộ dữ liệu thống nhất'),
          columns: [loc(locale, 'Mutation', 'Mutation', 'Đột Biến'), loc(locale, 'Multiplier', 'Multiplier', 'Hệ Số'), loc(locale, 'Trigger', 'Trigger', 'Điều Kiện'), loc(locale, 'Weather', 'Panahon', 'Thời Tiết'), loc(locale, 'Status', 'Status', 'Trạng Thái')],
          rows: mutationRows
        })}
      </div>
    </section>

    <section id="combinations" class="answer-section">
      <div class="container">
        <div class="section-header"><h2>${escapeHtml(loc(locale, 'Combinations & Conflicts', 'Mga Combination at Conflict', 'Tổ Hợp & Xung Đột'))}</h2></div>
        ${dataTable({
          caption: loc(locale, 'Documented combination and incompatibility rules', 'Dokumentadong combination at incompatibility rules', 'Quy tắc kết hợp và không tương thích được ghi nhận'),
          columns: [loc(locale, 'Result', 'Resulta', 'Kết Quả'), loc(locale, 'Type', 'Uri', 'Loại'), loc(locale, 'Inputs', 'Inputs', 'Đầu Vào'), loc(locale, 'Tested', 'Nasubok', 'Kiểm Thử'), loc(locale, 'Status', 'Status', 'Trạng Thái')],
          rows: comboRows
        })}
        <p>${escapeHtml(loc(locale,
          'Stacking note: community sources disagree on whether multiple mutations add or multiply. The legacy calculator adds multipliers together and labels multi-mutation results as unverified estimates.',
          'Stacking note: hindi magkasundo ang community sources kung additive o multiplicative ang multiple mutations. Pinagsasama-sama ng legacy calculator ang multipliers at may label na unverified estimates ang multi-mutation results.',
          'Ghi chú xếp chồng: các nguồn cộng đồng không đồng ý về việc nhiều đột biến cộng hay nhân với nhau. Máy tính cũ cộng các hệ số và gắn nhãn ước tính chưa xác minh cho kết quả nhiều đột biến.'))}</p>
      </div>
    </section>

    <section class="answer-section">
      <div class="container">
        <p style="margin-top: 16px;"><a class="btn btn-primary btn-large" href="${localizedHref('/calculator/', locale)}">${escapeHtml(loc(locale, 'Open Calculator', 'Buksan ang Calculator', 'Mở Máy Tính'))}</a> <a class="btn btn-secondary btn-large" href="/guides/mutation-stacking/">${escapeHtml(loc(locale, 'Read Stacking Guide (English)', 'Basahin ang Stacking Guide (English)', 'Đọc Hướng Dẫn Xếp Chồng (tiếng Anh)'))}</a></p>
      </div>
    </section>
${legacyVerification(ctx, locale, {
  sourceIds: ['fandom-wiki'],
  knownExceptions: loc(locale,
    'The legacy localized Mutations page listed older values (for example Foggy 1.25× was shown as 1.25×, and Soaked 1.2× appeared in the weather table). This generated page uses the unified dataset values only.',
    'Nakalista sa lumang localized Mutations page ang lumang values. Gamit lang ng generated page na ito ang mga value mula sa unified dataset.',
    'Trang Mutations bản địa hóa cũ liệt kê giá trị cũ. Trang được tạo này chỉ dùng giá trị từ bộ dữ liệu thống nhất.')
})}
${legacyRelated(ctx, locale, [
  { href: '/calculator/', en: { title: 'Crop Value Calculator', description: 'Estimate values with mutation multipliers' }, ph: { title: 'Calculator ng Halaga', description: 'Tantyahin ang halaga gamit ang mutation multipliers' }, vn: { title: 'Máy Tính Giá Trị Cây', description: 'Ước tính giá trị với hệ số đột biến' } },
  { href: '/weather/', en: { title: 'Weather Database', description: 'Weather triggers and mappings' }, ph: { title: 'Database ng Panahon', description: 'Weather triggers at mappings' }, vn: { title: 'Cơ Sở Dữ Liệu Thời Tiết', description: 'Điều kiện và ánh xạ thời tiết' } },
  { href: '/guides/mutation-stacking/', en: { title: 'Mutation Stacking Guide', description: 'Why stacking is conflicting' }, ph: { title: 'Gabay sa Mutation Stacking', description: 'Bakit conflicting ang stacking' }, vn: { title: 'Hướng Dẫn Stack Đột Biến', description: 'Vì sao xếp chồng bị xung đột' } },
  { href: '/data/verification/', en: { title: 'Verification Status', description: 'Test queue and labels' }, ph: { title: 'Status ng Beripikasyon', description: 'Test queue at labels' }, vn: { title: 'Trạng Thái Xác Minh', description: 'Hàng đợi kiểm thử và nhãn' } }
])}
  </main>`;

  const faqItems = [
    { q: loc(locale, 'Are the mutation multipliers verified?', 'Beripikado ba ang mutation multipliers?', 'Các hệ số đột biến đã được xác minh chưa?'), a: loc(locale, 'No. Every multiplier is currently Community Reported and no in-game test is recorded.', 'Hindi. Lahat ng multiplier ay kasalukuyang Community Reported at walang naitalang in-game test.', 'Chưa. Mọi hệ số hiện là Community Reported và chưa có kiểm thử trong game nào được ghi nhận.') },
    { q: loc(locale, 'Why is the stacking rule Conflicting?', 'Bakit Conflicting ang stacking rule?', 'Vì sao quy tắc xếp chồng bị Conflicting?'), a: loc(locale, 'Community sources disagree on whether multiple mutations add or multiply. The legacy calculator uses addition and labels results as unverified estimates.', 'Hindi magkasundo ang community sources kung additive o multiplicative ang multiple mutations. Gumagamit ng addition ang legacy calculator at may label na unverified estimates ang results.', 'Các nguồn cộng đồng không đồng ý về việc nhiều đột biến cộng hay nhân. Máy tính cũ dùng phép cộng và gắn nhãn kết quả là ước tính chưa xác minh.') }
  ];
  return renderDocument(ctx, {
    route,
    title,
    metaDescription,
    jsonLd: pageJsonLd(route, title, metaDescription, locale, [faqJsonLd(faqItems)]),
    mainHtml,
    locale
  });
}

const BUILDERS = {
  home: renderHome,
  codes: renderCodes,
  updates: renderUpdates,
  stock: renderStock,
  secrets: renderSecrets,
  adminabuse: renderAdminAbuse,
  feedback: renderFeedback,
  calculator: renderLocalizedCalculator,
  mutations: renderLocalizedMutations
};

const BASE_ROUTES = {
  home: '/',
  codes: '/codes/',
  updates: '/updates/',
  stock: '/stock/',
  secrets: '/secrets/',
  adminabuse: '/adminabuse/',
  feedback: '/feedback/',
  calculator: '/calculator/',
  mutations: '/mutations/'
};

function createLegacyPage(type, locale) {
  if (!BUILDERS[type] || !BASE_ROUTES[type]) {
    throw new Error(`Unknown legacy page type: ${type}`);
  }
  if ((type === 'calculator' || type === 'mutations') && locale === 'en') {
    throw new Error(`${type} has its own English page module`);
  }
  const route = localePath(BASE_ROUTES[type], locale);
  return {
    route,
    output: outputForRoute(route),
    group: 'pages',
    render(ctx) {
      return BUILDERS[type](ctx, locale, route);
    }
  };
}

function buildEnglishLegacyPages() {
  return ['home', 'codes', 'updates', 'stock', 'secrets', 'adminabuse', 'feedback']
    .map((type) => createLegacyPage(type, 'en'));
}

function buildLocalizedLegacyPages() {
  const types = ['home', 'calculator', 'codes', 'feedback', 'mutations', 'secrets', 'stock', 'updates', 'adminabuse'];
  const pages = [];
  for (const locale of ['ph', 'vn']) {
    for (const type of types) {
      pages.push(createLegacyPage(type, locale));
    }
  }
  return pages;
}

module.exports = {
  createLegacyPage,
  buildEnglishLegacyPages,
  buildLocalizedLegacyPages
};
