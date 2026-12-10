import { pagesApi } from '../../api/pages/index.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

/**
 * Published content pages (من نحن, سياسة الخصوصية, الشروط والأحكام), cached for the visit like the
 * catalogue: refetched when stale, when the tab becomes visible again and right after an admin
 * publishes, so Dashboard changes appear without a reload. No fallback text: errors show a retry.
 */
export const CONTENT_PAGE_KEYS = /** @type {const} */ (['about', 'privacy', 'terms']);

const pageResources = Object.fromEntries(CONTENT_PAGE_KEYS.map((key) => [key, createResource(() => pagesApi.get(key))]));
const legalVersionsResource = createResource(() => pagesApi.legalVersions());

/** @param {'about' | 'privacy' | 'terms'} key */
export const useContentPage = (key) => useResource(pageResources[key]);

/** Versions of the legal documents in force ({ terms, privacy }), sent with a registration. */
export const useLegalVersions = () => useResource(legalVersionsResource);
export const reloadLegalVersions = () => legalVersionsResource.load(true);

/** Called by the Dashboard after publishing or discarding. */
export function invalidateContentPage(key) {
  pageResources[key]?.invalidate();
  legalVersionsResource.invalidate();
}
