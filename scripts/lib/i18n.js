'use strict';

const LOCALES = {
  en: {
    code: 'en',
    prefix: '',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    flag: '🇺🇸',
    uiLabel: 'EN',
    name: 'English'
  },
  ph: {
    code: 'ph',
    prefix: '/ph',
    htmlLang: 'tl',
    hreflang: 'tl',
    ogLocale: 'fil_PH',
    flag: '🇵🇭',
    uiLabel: 'FIL',
    name: 'Filipino'
  },
  vn: {
    code: 'vn',
    prefix: '/vn',
    htmlLang: 'vi',
    hreflang: 'vi',
    ogLocale: 'vi_VN',
    flag: '🇻🇳',
    uiLabel: 'VN',
    name: 'Tiếng Việt'
  }
};

const VARIANT_ROUTES = new Set([
  '/',
  '/adminabuse/',
  '/calculator/',
  '/codes/',
  '/feedback/',
  '/mutations/',
  '/secrets/',
  '/stock/',
  '/updates/'
]);

const NAV_ITEMS = [
  { href: '/', label: { en: 'Home', ph: 'Home', vn: 'Trang Chủ' } },
  { href: '/stock/', label: { en: 'Live Stock', ph: 'Live Stock', vn: 'Kho Hàng' } },
  { href: '/calculator/', label: { en: 'Calculator', ph: 'Calculator', vn: 'Máy Tính' } },
  { href: '/codes/', label: { en: 'Codes', ph: 'Mga Code', vn: 'Mã Code' } },
  { href: '/adminabuse/', label: { en: 'Admin Abuse', ph: 'Admin Abuse', vn: 'Admin Abuse' } },
  { href: '/updates/', label: { en: 'Updates', ph: 'Updates', vn: 'Cập Nhật' } },
  { href: '/mutations/', label: { en: 'Mutations', ph: 'Mutations', vn: 'Đột Biến' } },
  { href: '/secrets/', label: { en: 'Secrets', ph: 'Mga Lihim', vn: 'Bí Mật' } },
  { href: '/feedback/', label: { en: 'Feedback', ph: 'Feedback', vn: 'Phản Hồi' } }
];

const FOOTER_GROUPS = [
  {
    heading: { en: 'Core Pages', ph: 'Mga Pangunahing Pahina', vn: 'Trang Chính' },
    links: [
      { href: '/calculator/', label: { en: 'Crop Value Calculator', ph: 'Calculator ng Halaga', vn: 'Máy Tính Giá Trị Cây' } },
      { href: '/plants/', label: { en: 'Plant Database', ph: 'Database ng Halaman', vn: 'Cơ Sở Dữ Liệu Cây' } },
      { href: '/mutations/', label: { en: 'Mutation Database', ph: 'Database ng Mutations', vn: 'Cơ Sở Dữ Liệu Đột Biến' } },
      { href: '/best-crops/', label: { en: 'Best Crops', ph: 'Pinakamahusay na Pananim', vn: 'Cây Trồng Tốt Nhất' } },
      { href: '/codes/', label: { en: 'Active Codes', ph: 'Mga Aktibong Code', vn: 'Mã Code Đang Hoạt Động' } }
    ]
  },
  {
    heading: { en: 'Guides & Rankings', ph: 'Mga Gabay at Ranggo', vn: 'Hướng Dẫn & Xếp Hạng' },
    links: [
      { href: '/best-crops-for-profit/', label: { en: 'Profit Ranking', ph: 'Ranggo ng Kita', vn: 'Xếp Hạng Lợi Nhuận' } },
      { href: '/guides/make-money-fast/', label: { en: 'Money Making Guide', ph: 'Gabay sa Pagkita', vn: 'Hướng Dẫn Kiếm Tiền' } },
      { href: '/guides/mutation-stacking/', label: { en: 'Mutation Stacking Guide', ph: 'Gabay sa Mutation Stacking', vn: 'Hướng Dẫn Stack Đột Biến' } },
      { href: '/weather/', label: { en: 'Weather Database', ph: 'Database ng Panahon', vn: 'Cơ Sở Dữ Liệu Thời Tiết' } },
      { href: '/seeds/', label: { en: 'Seed Database', ph: 'Database ng Buto', vn: 'Cơ Sở Dữ Liệu Hạt Giống' } }
    ]
  },
  {
    heading: { en: 'Data & Verification', ph: 'Data at Beripikasyon', vn: 'Dữ Liệu & Xác Minh' },
    links: [
      { href: '/data/', label: { en: 'Game Data Dataset', ph: 'Dataset ng Data ng Laro', vn: 'Bộ Dữ Liệu Trò Chơi' } },
      { href: '/data/changelog/', label: { en: 'Data Changelog', ph: 'Changelog ng Data', vn: 'Lịch Sử Thay Đổi Dữ Liệu' } },
      { href: '/data/testing/', label: { en: 'Testing Evidence', ph: 'Ebidensya ng Pagsubok', vn: 'Bằng Chứng Kiểm Thử' } },
      { href: '/data/verification/', label: { en: 'Verification Status', ph: 'Status ng Beripikasyon', vn: 'Trạng Thái Xác Minh' } },
      { href: '/data/citation-policy/', label: { en: 'Citation Policy', ph: 'Patakaran sa Pagsipi', vn: 'Chính Sách Trích Dẫn' } },
      { href: '/about/', label: { en: 'About & Policies', ph: 'Tungkol at Mga Patakaran', vn: 'Giới Thiệu & Chính Sách' } }
    ]
  }
];

const ENTITY_DESCRIPTION = {
  en: 'GardenHorizons.org is an independent Garden Horizons game data, calculator, and strategy resource for Roblox players.',
  ph: 'Ang GardenHorizons.org ay independiyenteng Garden Horizons game data, calculator, at strategy resource para sa mga Roblox players.',
  vn: 'GardenHorizons.org là tài nguyên dữ liệu trò chơi, máy tính và chiến lược Garden Horizons độc lập dành cho người chơi Roblox.'
};

const UI_TEXT = {
  directAnswer: { en: 'Direct Answer', ph: 'Direktang Sagot', vn: 'Câu Trả Lời Trực Tiếp' },
  keyFacts: { en: 'Key Facts', ph: 'Mahahalagang Katotohanan', vn: 'Thông Tin Chính' },
  faq: { en: 'FAQ', ph: 'Mga Madalas na Tanong', vn: 'Câu Hỏi Thường Gặp' },
  related: { en: 'Related Pages', ph: 'Mga Kaugnay na Pahina', vn: 'Trang Liên Quan' },
  sourcesVerification: { en: 'Sources & Verification', ph: 'Mga Pinagmulan at Beripikasyon', vn: 'Nguồn & Xác Minh' },
  gameVersion: { en: 'Game Version', ph: 'Bersyon ng Laro', vn: 'Phiên Bản Trò Chơi' },
  lastVerified: { en: 'Last Verified', ph: 'Huling Beripikado', vn: 'Xác Minh Gần Nhất' },
  testMethod: { en: 'Test Method', ph: 'Paraan ng Pagsubok', vn: 'Phương Pháp Kiểm Thử' },
  sourceType: { en: 'Source Type', ph: 'Uri ng Pinagmulan', vn: 'Loại Nguồn' },
  evidence: { en: 'Evidence', ph: 'Ebidensya', vn: 'Bằng Chứng' },
  knownExceptions: { en: 'Known Exceptions', ph: 'Kilalang Pagbubukod', vn: 'Ngoại Lệ Đã Biết' },
  dataStatus: { en: 'Data Status', ph: 'Status ng Data', vn: 'Trạng Thái Dữ Liệu' },
  dataChangelog: { en: 'Data Changelog', ph: 'Changelog ng Data', vn: 'Lịch Sử Thay Đổi Dữ Liệu' },
  notRecorded: { en: 'Not recorded', ph: 'Hindi naitala', vn: 'Chưa ghi nhận' },
  searchPlaceholder: { en: 'Search pages...', ph: 'Maghanap ng pahina...', vn: 'Tìm trang...' },
  navAria: { en: 'Main navigation', ph: 'Pangunahing nabigasyon', vn: 'Điều hướng chính' },
  menuAria: { en: 'Toggle menu', ph: 'Buksan/saralin ang menu', vn: 'Bật/tắt menu' },
  langAria: { en: 'Language selector', ph: 'Pumili ng wika', vn: 'Chọn ngôn ngữ' }
};

const FOOTER_TEXT = {
  en: {
    copyright: '© 2026 GardenHorizons.org. All rights reserved.',
    disclaimer: 'This is an unofficial fan site for Garden Horizons. We are not affiliated with, endorsed by, or sponsored by Roblox Corporation. "Roblox" is a registered trademark of Roblox Corporation.'
  },
  ph: {
    copyright: '© 2026 GardenHorizons.org. Lahat ng karapatan ay nakalaan.',
    disclaimer: 'Hindi opisyal na fan site ang pahinang ito para sa Garden Horizons. Hindi kami kaanib, inendorso, o sponsor ng Roblox Corporation. "Roblox" ay rehistradong trademark ng Roblox Corporation.'
  },
  vn: {
    copyright: '© 2026 GardenHorizons.org. Bảo lưu mọi quyền.',
    disclaimer: 'Đây là trang fan không chính thức cho Garden Horizons. Chúng tôi không liên kết, không được xác nhận và không được tài trợ bởi Roblox Corporation. "Roblox" là nhãn hiệu đã đăng ký của Roblox Corporation.'
  }
};

function localeInfo(locale) {
  return LOCALES[locale] || LOCALES.en;
}

function uiText(key, locale) {
  const entry = UI_TEXT[key];
  if (!entry) return key;
  return entry[locale] || entry.en;
}

function translationBaseRoute(route) {
  if (route.startsWith('/ph/')) return route.slice(3) || '/';
  if (route.startsWith('/vn/')) return route.slice(3) || '/';
  return route;
}

function hasLocaleVariants(route) {
  return VARIANT_ROUTES.has(translationBaseRoute(route));
}

function localePath(route, locale) {
  const info = localeInfo(locale);
  const base = translationBaseRoute(route);
  if (!info.prefix) return base;
  return base === '/' ? `${info.prefix}/` : `${info.prefix}${base}`;
}

function localizedHref(href, locale) {
  if (!href || !href.startsWith('/') || locale === 'en') return href;
  return VARIANT_ROUTES.has(href) ? localePath(href, locale) : href;
}

function variantRoutesFor(route) {
  const base = translationBaseRoute(route);
  if (!VARIANT_ROUTES.has(base)) return null;
  return {
    en: base,
    tl: localePath(base, 'ph'),
    vi: localePath(base, 'vn'),
    xDefault: base
  };
}

module.exports = {
  LOCALES,
  VARIANT_ROUTES,
  NAV_ITEMS,
  FOOTER_GROUPS,
  FOOTER_TEXT,
  ENTITY_DESCRIPTION,
  localeInfo,
  uiText,
  translationBaseRoute,
  hasLocaleVariants,
  localePath,
  localizedHref,
  variantRoutesFor
};
