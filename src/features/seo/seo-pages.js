/**
 * The website's pages for SEO, by stable key and route pattern. This is the only place that lists
 * them: the Dashboard ("إدارة SEO") shows these pages, and a page without saved settings uses the
 * defaults below. Settings saved in the Dashboard (GET /api/seo/pages) override the defaults.
 *
 * Adding a page to the website = adding one entry here (no backend change). The Dashboard can also
 * add a custom page by key + route pattern for pages added later.
 *
 * Patterns: "/" and "/services" match exactly; ":name" matches one segment; a trailing "/*"
 * matches everything below ("/services/*" = every service and sub-service page).
 */

export const SITE_NAME = 'دقة للحلول المالية والمراجعة';

const SITE_DESCRIPTION =
  'مكتب دقة للمحاسبة والمراجعة والاستشارات المالية والضريبية والقانونية: تأسيس الشركات، الإقرارات الضريبية، القوائم المالية ومتابعة الالتزامات.';

export const SEO_GROUPS = [
  { id: 'main', label: 'الصفحات الرئيسية' },
  { id: 'services', label: 'الخدمات' },
  { id: 'legal', label: 'الصفحات القانونية' },
  { id: 'account', label: 'الحساب' },
  { id: 'custom', label: 'صفحات مضافة' },
];

/** robots: pages that should not appear in search results default to noindex. */
export const SEO_PAGES = [
  { key: 'home', path: '/', group: 'main', label: 'الرئيسية', defaults: { title: SITE_NAME, description: SITE_DESCRIPTION } },
  // Content managed in "إدارة الصفحات": the page's own title / summary are used when no SEO value is set.
  { key: 'about', path: '/about', group: 'main', label: 'من نحن', defaults: { title: 'من نحن', description: SITE_DESCRIPTION } },
  {
    key: 'services',
    path: '/services',
    group: 'services',
    label: 'جميع الخدمات',
    defaults: { title: 'جميع الخدمات', description: 'تعرّف على كل خدمات دقة المحاسبية والضريبية والقانونية واختر الخدمة المناسبة لشركتك.' },
  },
  {
    key: 'service-detail',
    path: '/services/*',
    group: 'services',
    label: 'صفحات الخدمات والخدمات الفرعية',
    note: 'تنطبق على كل صفحات الخدمات. عنوان ووصف كل خدمة يأتيان من إدارة الخدمات، وهذه القيم تُستخدم لما لا تحدده الخدمة.',
    defaults: { title: 'خدماتنا', description: SITE_DESCRIPTION },
  },
  {
    key: 'health-check',
    path: '/health-check',
    group: 'services',
    label: 'الفحص السريع',
    defaults: { title: 'الفحص السريع', description: 'جاوب على أسئلة بسيطة وسيرشح لك نظام دقة الخدمة والإجراء المناسب لشركتك.' },
  },
  { key: 'terms', path: '/terms', group: 'legal', label: 'الشروط والأحكام', defaults: { title: 'الشروط والأحكام', description: 'شروط وأحكام استخدام موقع وتطبيق دقة.' } },
  { key: 'privacy', path: '/privacy', group: 'legal', label: 'سياسة الخصوصية', defaults: { title: 'سياسة الخصوصية', description: 'كيف تجمع دقة بياناتك وتستخدمها وتحميها.' } },
  { key: 'login', path: '/login', group: 'account', label: 'تسجيل الدخول', defaults: { title: 'تسجيل الدخول', description: SITE_DESCRIPTION, robotsIndex: false } },
  { key: 'register', path: '/register', group: 'account', label: 'إنشاء حساب', defaults: { title: 'إنشاء حساب', description: SITE_DESCRIPTION, robotsIndex: false } },
  {
    key: 'forgot-password',
    path: '/forgot-password',
    group: 'account',
    label: 'نسيت كلمة المرور',
    defaults: { title: 'نسيت كلمة المرور', description: SITE_DESCRIPTION, robotsIndex: false, robotsFollow: false },
  },
  {
    key: 'notifications',
    path: '/notifications',
    group: 'account',
    label: 'الإشعارات',
    defaults: { title: 'الإشعارات', description: SITE_DESCRIPTION, robotsIndex: false, robotsFollow: false },
  },
];

/** Routes never managed by SEO (Dashboard, one-time flows). */
export const isSeoExcluded = (pathname) =>
  pathname === '/admin' ||
  pathname.startsWith('/admin/') ||
  ['/verify-email', '/verify-reset-otp', '/reset-password', '/reset-success'].includes(pathname);

/** Matching score of a route pattern (higher = more specific), or -1 when it does not match. */
export function matchScore(pattern, pathname) {
  const clean = (value) => value.replace(/\/+$/, '') || '/';
  const path = clean(pathname);
  if (pattern === '/') return path === '/' ? 1000 : -1;
  const wildcard = pattern.endsWith('/*');
  const parts = clean(wildcard ? pattern.slice(0, -2) : pattern).split('/').filter(Boolean);
  const segments = path.split('/').filter(Boolean);
  if (wildcard ? segments.length <= parts.length : segments.length !== parts.length) return -1;
  let score = 0;
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    if (part.startsWith(':')) score += 1;
    else if (part === decodeURIComponent(segments[index] ?? '').toLowerCase()) score += 10;
    else return -1;
  }
  return score * 10 + (wildcard ? 0 : 5);
}

/** True for patterns that cover many URLs (their page content is more specific than the record). */
export const isDynamicPattern = (pattern) => pattern.includes('*') || pattern.includes(':');
