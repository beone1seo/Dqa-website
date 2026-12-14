import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { assetUrl } from '../catalog/catalog-utils.js';
import { isDynamicPattern, isSeoExcluded, matchScore, SITE_NAME } from './seo-pages.js';
import { useSeoSettings } from './seo-store.js';
import { SeoContentSection } from './SeoContentSection.jsx';

/**
 * Applies each website page's SEO metadata to <head>: title, description, keywords, robots,
 * canonical URL, Open Graph and Twitter tags.
 *
 * Resolution for the current route: the best-matching page of GET /api/seo/pages (built-in pages,
 * content pages at their current address, pages added in the Dashboard) -> the admin's custom
 * values of that page -> the page's original defaults (stored separately by the backend).
 * Pages with dynamic content (a service, a legal document) give their own values with
 * useSeoOverride; on dynamic routes ("/services/*") those win over the route-wide settings.
 *
 * Everything is recomputed on every navigation and every managed tag is rewritten or removed, so
 * metadata never leaks from one page to the next, and each tag exists once: a saved value replaces
 * the previous one (never appended), a cleared value falls back to the default. The Dashboard pages
 * are not managed.
 */
const SeoContext = createContext(null);
const ATTR = 'data-dqa-seo';

const clean = (value, max = 400) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** The best-matching page of the registry for a path (null when none matches). */
function resolvePage(pathname, pages) {
  let best = null;
  let bestScore = -1;
  for (const page of pages ?? []) {
    const score = matchScore(page.path, pathname);
    if (score > bestScore) {
      best = page;
      bestScore = score;
    }
  }
  return best;
}

function absoluteUrl(value, origin) {
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return `${origin}${value}`;
  return value;
}

/** Final metadata of the current page. */
function computeMeta(pathname, pages, override) {
  const origin = window.location.origin;
  const page = resolvePage(pathname, pages);
  // Custom values (empty = not set) and the original defaults of the page.
  const s = page?.custom ?? {};
  const d = page?.defaults ?? {};
  const o = override ?? {};
  const dynamic = page ? isDynamicPattern(page.path) : false;
  // Static pages: Dashboard settings first. Dynamic pages: the page's own content first.
  const pick = (setting, pageValue, fallback) => (dynamic ? pageValue || setting || fallback : setting || pageValue || fallback) || '';

  // A Meta Title written by an admin is the whole <title>: it replaces the default, nothing is
  // added to it. Without one, a registered page uses the original default title (SITE_NAME); the
  // pages that name themselves (a service, the account pages, 404) keep "<name> | <site>".
  const ownTitle = o.explicitTitle || (dynamic || !page ? o.title : '');
  const customTitle = clean(o.metaTitle || (ownTitle ? '' : s.metaTitle), 120);
  const title = customTitle || clean(ownTitle, 120) || SITE_NAME;
  const description = clean(o.explicitDescription || pick(s.metaDescription, o.description, d.metaDescription), 320);
  const image = assetUrl(o.explicitImage || pick(s.ogImageUrl, o.image, d.ogImageUrl));
  // Canonical: the item's own (a service), the page's custom one, its default, else the page itself.
  // Dynamic patterns ("/services/*") never apply one canonical to every page below them.
  const patternCanonical = dynamic ? '' : s.canonicalUrl || d.canonicalUrl;
  const canonical = absoluteUrl(o.explicitCanonical || patternCanonical, origin) || `${origin}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;
  const robotsIndex = o.noindex ? false : (page?.custom ? s.robotsIndex : d.robotsIndex) ?? true;
  const robotsFollow = (page?.custom ? s.robotsFollow : d.robotsFollow) ?? true;
  // explicitOg* / explicitKeywords: an item's own values (an article), which win like explicitDescription.
  const ogTitle = clean(o.explicitOgTitle || s.ogTitle || d.ogTitle || title, 120);
  const ogDescription = clean(o.explicitOgDescription || s.ogDescription || d.ogDescription || description, 320);
  const twitterImage = assetUrl(s.twitterImageUrl || d.twitterImageUrl) || image;

  return {
    documentTitle: customTitle || title === SITE_NAME ? title : `${title} | ${SITE_NAME}`,
    description,
    keywords: clean(o.explicitKeywords || s.keywords || d.keywords, 300),
    ogType: o.ogType === 'article' ? 'article' : 'website',
    robots: `${robotsIndex ? 'index' : 'noindex'}, ${robotsFollow ? 'follow' : 'nofollow'}`,
    canonical,
    og: { title: ogTitle, description: ogDescription, image, url: canonical },
    twitter: {
      card: (page?.custom && s.twitterCard) || (image ? 'summary_large_image' : 'summary'),
      title: clean(s.twitterTitle || d.twitterTitle || ogTitle, 120),
      description: clean(s.twitterDescription || d.twitterDescription || ogDescription, 320),
      image: twitterImage,
    },
    content: { heading: s.contentHeading || '', body: s.contentBody || '' },
  };
}

/**
 * Writes (or removes, when empty) one managed tag. Exactly one tag per name stays in <head>: any
 * other copy (a static tag of index.html, a duplicate) is removed, so a new value always replaces
 * the previous one.
 */
function setTag(selector, create, value) {
  const all = [...document.head.querySelectorAll(selector)];
  let element = all.find((node) => node.hasAttribute(ATTR)) ?? null;
  for (const node of all) if (node !== element) node.remove();
  if (!value) {
    element?.remove();
    return;
  }
  if (!element) {
    element = create();
    element.setAttribute(ATTR, '');
    document.head.appendChild(element);
  }
  element.setAttribute(element.tagName === 'LINK' ? 'href' : 'content', value);
}

const metaByName = (name) => () => Object.assign(document.createElement('meta'), { name });
const metaByProperty = (property) => () => {
  const element = document.createElement('meta');
  element.setAttribute('property', property);
  return element;
};

function applyMeta(meta) {
  document.title = meta.documentTitle;
  setTag('meta[name="description"]', metaByName('description'), meta.description);
  setTag('meta[name="keywords"]', metaByName('keywords'), meta.keywords);
  setTag('meta[name="robots"]', metaByName('robots'), meta.robots);
  setTag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), meta.canonical);
  setTag('meta[property="og:type"]', metaByProperty('og:type'), meta.ogType);
  setTag('meta[property="og:site_name"]', metaByProperty('og:site_name'), SITE_NAME);
  setTag('meta[property="og:locale"]', metaByProperty('og:locale'), 'ar_EG');
  setTag('meta[property="og:title"]', metaByProperty('og:title'), meta.og.title);
  setTag('meta[property="og:description"]', metaByProperty('og:description'), meta.og.description);
  setTag('meta[property="og:url"]', metaByProperty('og:url'), meta.og.url);
  setTag('meta[property="og:image"]', metaByProperty('og:image'), meta.og.image);
  setTag('meta[name="twitter:card"]', metaByName('twitter:card'), meta.twitter.card);
  setTag('meta[name="twitter:title"]', metaByName('twitter:title'), meta.twitter.title);
  setTag('meta[name="twitter:description"]', metaByName('twitter:description'), meta.twitter.description);
  setTag('meta[name="twitter:image"]', metaByName('twitter:image'), meta.twitter.image);
}

function clearManagedTags() {
  document.head.querySelectorAll(`[${ATTR}]`).forEach((element) => element.remove());
}

/** Wraps the website routes: resolves and applies the current page's metadata. */
export function SeoProvider({ children }) {
  const { pathname } = useLocation();
  const { data: saved } = useSeoSettings();
  /** Values given by the page on screen, tagged with its path (ignored on any other path). */
  const [override, setOverrideState] = useState(null);
  const excluded = isSeoExcluded(pathname);

  const activeOverride = override && override.path === pathname ? override.values : null;
  const meta = useMemo(() => (excluded ? null : computeMeta(pathname, saved, activeOverride)), [excluded, pathname, saved, activeOverride]);

  useEffect(() => {
    if (meta) applyMeta(meta);
    else clearManagedTags();
  }, [meta]);

  const setOverride = useCallback((path, values) => setOverrideState(values ? { path, values } : null), []);
  const value = useMemo(() => ({ setOverride, content: meta?.content ?? null }), [setOverride, meta]);
  return <SeoContext.Provider value={value}>{children}</SeoContext.Provider>;
}

/**
 * A page's own metadata (from its content). `title`, `description`, `image` are the page's
 * values; `metaTitle` and `explicit*` are values set for this specific item (a service's or an
 * article's own SEO: explicitDescription, explicitKeywords, explicitOgTitle, explicitOgDescription,
 * explicitImage, explicitCanonical; `ogType: 'article'` for an article),
 * which always win; `metaTitle` is used exactly as written (no site name added). Pass null
 * while the content is loading.
 */
export function useSeoOverride(values) {
  const context = useContext(SeoContext);
  const { pathname } = useLocation();
  const setOverride = context?.setOverride;
  const key = values ? JSON.stringify(values) : '';
  useEffect(() => {
    if (!setOverride) return undefined;
    setOverride(pathname, key ? JSON.parse(key) : null);
    return () => setOverride(pathname, null);
  }, [setOverride, pathname, key]);
}

/** Optional SEO content of the current page (Dashboard "محتوى SEO"), shown at the end of the page. */
export function PageSeoContent({ className = '' }) {
  const context = useContext(SeoContext);
  const content = context?.content;
  if (!content || (!content.heading && !content.body)) return null;
  // Keyed by the text: another page's content always starts collapsed.
  return <SeoContentSection key={`${content.heading}|${content.body}`} heading={content.heading} body={content.body} className={className} />;
}
