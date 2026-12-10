/**
 * Website SEO helpers. The pages themselves (built-in pages, content pages at their current
 * address, pages added in "إدارة SEO"), their original defaults and the admins' custom values all come
 * from the backend (GET /api/seo/pages): nothing about a page is hard-coded here.
 *
 * Patterns: "/" and "/services" match exactly; ":name" matches one segment; a trailing "/*"
 * matches everything below ("/services/*" = every service and sub-service page).
 */

/** Brand name appended to page titles ("<page> | <brand>"). */
export const SITE_NAME = 'دقة للحلول المالية والمراجعة';

/** Dashboard groups of the page list (labels only). */
export const SEO_GROUPS = [
  { id: 'main', label: 'الصفحات الرئيسية' },
  { id: 'services', label: 'الخدمات' },
  { id: 'pages', label: 'صفحات المحتوى' },
  { id: 'legal', label: 'الصفحات القانونية' },
  { id: 'account', label: 'الحساب' },
  { id: 'custom', label: 'صفحات مضافة' },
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
