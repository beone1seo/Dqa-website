import { useCallback } from 'react';

import { pagesApi } from '../../api/pages/index.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

/**
 * Published content pages, cached for the visit like the catalogue: refetched when stale, when the
 * tab becomes visible again and right after an admin publishes, so Dashboard changes appear
 * without a reload. No fallback text: errors show a retry.
 *
 *  - the list of pages (keys, addresses, titles, menu flags) drives routing and links,
 *  - each page's content is loaded by its stable key,
 *  - the legal documents (versions + titles + addresses) drive the registration consent.
 */

/** Stable address of a page by its key: /pages/<key> redirects to its current slug (see routes). */
export const PAGE_KEY_BASE = '/pages';
export const pageKeyPath = (key) => `${PAGE_KEY_BASE}/${encodeURIComponent(key)}`;

const pagesListResource = createResource(() => pagesApi.list());
const pageResources = new Map();
const legalResource = createResource(() => pagesApi.legal());

function pageResource(key) {
  if (!pageResources.has(key)) pageResources.set(key, createResource(() => pagesApi.get(key)));
  return pageResources.get(key);
}

/** An empty resource (no page key yet). */
const idleResource = createResource(() => Promise.resolve(null));

/** Every published page, in the admin's order. */
export const usePagesList = () => useResource(pagesListResource);

/** @param {string | null | undefined} key */
export const useContentPage = (key) => useResource(key ? pageResource(key) : idleResource);

/**
 * Current address of each page by key. Until the list is loaded (or for a page that is not
 * published), the stable /pages/<key> address is used: it redirects once the address is known.
 */
export function usePageHref() {
  const { data } = usePagesList();
  return useCallback((key) => data?.find((page) => page.key === key)?.path ?? pageKeyPath(key), [data]);
}

/** Legal documents in force: { versions, documents }. */
export const useLegalInfo = () => useResource(legalResource);

/** Versions of the legal documents in force ({ terms, privacy }), sent with a registration. */
export function useLegalVersions() {
  const resource = useResource(legalResource);
  return { ...resource, data: resource.data?.versions ?? null };
}
export const reloadLegalVersions = () => legalResource.load(true);

/** Called by the Dashboard after publishing, discarding, creating, deleting or moving a page. */
export function invalidateContentPage(key) {
  if (key) pageResources.get(key)?.invalidate();
  pagesListResource.invalidate();
  legalResource.invalidate();
}
