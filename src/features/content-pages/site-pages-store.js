import { useCallback } from 'react';

import { sitePagesApi } from '../../api/pages/index.js';
import { contactPath, ROUTES } from '../../routes/routeConfig.js';
import { createResource, useResource } from '../catalog/catalog-store.js';
import { usePageHref } from './content-pages-store.js';

/**
 * Header and extra sections of the fixed website pages, managed in "إدارة الصفحات"
 * (GET /api/site-pages/:key). Each page has its own resource: publishing one never touches another.
 */
const resources = new Map();

function resourceOf(key) {
  if (!resources.has(key)) resources.set(key, createResource(() => sitePagesApi.get(key)));
  return resources.get(key);
}

/** @param {'home' | 'services' | 'health-check' | 'pricing' | 'articles' | 'contact' | 'calculator-tax' | 'financial-advisor' | 'financial-references'} key */
export const useSitePage = (key) => useResource(resourceOf(key));

/** Called by the Dashboard after publishing or discarding a page. */
export function invalidateSitePage(key) {
  resources.get(key)?.invalidate();
}

/** Fixed destinations of a header button (the Dashboard offers these, or an internal address). */
const TARGET_PATHS = {
  contact: ROUTES.contact,
  consultation: contactPath({ topic: 'consultation' }),
  services: ROUTES.services,
  'home-services': '/#services',
  'health-check': ROUTES.healthCheck,
  pricing: ROUTES.pricing,
  articles: ROUTES.articles,
  'calculator-tax': ROUTES.calculatorTax,
  'financial-advisor': ROUTES.financialAdvisor,
  'financial-references': ROUTES.financialReferences,
  register: ROUTES.register,
  login: ROUTES.login,
};

/** Address of a header button: (button) => "/path" | null. */
export function useSiteLinkHref() {
  const pageHref = usePageHref();
  return useCallback(
    (button) => {
      if (!button) return null;
      if (button.target === 'custom') return typeof button.href === 'string' && /^\/(?!\/)/.test(button.href) ? button.href : null;
      if (button.target === 'about') return pageHref('about');
      return TARGET_PATHS[button.target] ?? null;
    },
    [pageHref],
  );
}
