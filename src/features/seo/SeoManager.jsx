import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { assetUrl } from '../catalog/catalog-utils.js';
import { isDynamicPattern, isSeoExcluded, matchScore, SEO_PAGES, SITE_NAME } from './seo-pages.js';
import { useSeoSettings } from './seo-store.js';

/**
 * Applies each website page's SEO metadata to <head>: title, description, keywords, robots,
 * canonical URL, Open Graph and Twitter tags.
 *
 * Resolution for the current route: the best-matching page (built-in pages of seo-pages.js and
 * pages saved in the Dashboard) -> the Dashboard settings of that page -> the page's defaults.
 * Pages with dynamic content (a service, a legal document) give their own values with
 * useSeoOverride; on dynamic routes ("/services/*") those win over the route-wide settings.
 *
 * Everything is recomputed on every navigation and every managed tag is rewritten or removed, so
 * metadata never leaks from one page to the next. The Dashboard pages are not managed.
 */
const SeoContext = createContext(null);
const ATTR = 'data-dqa-seo';

const clean = (value, max = 400) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** The page entry (built-in or saved custom page) and its saved settings for a path. */
function resolvePage(pathname, saved) {
  const savedByKey = new Map((saved ?? []).map((page) => [page.key, page]));
  const candidates = [
    ...SEO_PAGES.map((page) => ({ ...page, path: savedByKey.get(page.key)?.path ?? page.path })),
    ...(saved ?? []).filter((page) => !SEO_PAGES.some((builtIn) => builtIn.key === page.key)).map((page) => ({ key: page.key, path: page.path, defaults: {} })),
  ];
  let best = null;
  let bestScore = -1;
  for (const page of candidates) {
    const score = matchScore(page.path, pathname);
    if (score > bestScore) {
      best = page;
      bestScore = score;
    }
  }
  return best ? { page: best, settings: savedByKey.get(best.key) ?? null } : { page: null, settings: null };
}

function absoluteUrl(value, origin) {
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return `${origin}${value}`;
  return value;
}

/** Final metadata of the current page. */
function computeMeta(pathname, saved, override) {
  const origin = window.location.origin;
  const { page, settings } = resolvePage(pathname, saved);
  const s = settings ?? {};
  const d = page?.defaults ?? {};
  const o = override ?? {};
  const dynamic = page ? isDynamicPattern(page.path) : false;
  // Static pages: Dashboard settings first. Dynamic pages: the page's own content first.
  const pick = (setting, pageValue, fallback) => (dynamic ? pageValue || setting || fallback : setting || pageValue || fallback) || '';

  const title = clean(o.explicitTitle || pick(s.metaTitle, o.title, d.title) || SITE_NAME, 120);
  const description = clean(o.explicitDescription || pick(s.metaDescription, o.description, d.description), 320);
  const image = assetUrl(o.explicitImage || pick(s.ogImageUrl, o.image, ''));
  const canonical = absoluteUrl(s.canonicalUrl, origin) || `${origin}${pathname}`;
  const robotsIndex = s.robotsIndex ?? d.robotsIndex ?? true;
  const robotsFollow = s.robotsFollow ?? d.robotsFollow ?? true;
  const ogTitle = clean(s.ogTitle || title, 120);
  const ogDescription = clean(s.ogDescription || description, 320);
  const twitterImage = assetUrl(s.twitterImageUrl) || image;

  return {
    documentTitle: title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`,
    description,
    keywords: clean(s.keywords, 300),
    robots: `${robotsIndex ? 'index' : 'noindex'}, ${robotsFollow ? 'follow' : 'nofollow'}`,
    canonical,
    og: { title: ogTitle, description: ogDescription, image, url: canonical },
    twitter: {
      card: s.twitterCard || (image ? 'summary_large_image' : 'summary'),
      title: clean(s.twitterTitle || ogTitle, 120),
      description: clean(s.twitterDescription || ogDescription, 320),
      image: twitterImage,
    },
    content: { heading: s.contentHeading || '', body: s.contentBody || '' },
  };
}

/** Writes (or removes, when empty) one managed tag. */
function setTag(selector, create, value) {
  let element = document.head.querySelector(`${selector}[${ATTR}]`);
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
  setTag('meta[property="og:type"]', metaByProperty('og:type'), 'website');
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
 * values; `explicit*` are values an admin set for this specific item (a service's own SEO), which
 * always win. Pass null while the content is loading.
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
  return (
    <section className={`seo-content ${className}`.trim()} aria-label={content.heading || undefined}>
      <div className="seo-content__inner">
        {content.heading ? <h2 className="seo-content__title">{content.heading}</h2> : null}
        {content.body
          ? content.body
              .split(/\n{2,}/)
              .map((paragraph) => paragraph.trim())
              .filter(Boolean)
              .map((paragraph, index) => (
                <p key={index} className="seo-content__text">
                  {paragraph}
                </p>
              ))
          : null}
      </div>
    </section>
  );
}
