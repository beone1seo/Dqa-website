import { api } from '../client.js';

/**
 * Managed content pages (من نحن, the legal documents and any page added from the Dashboard). The
 * website holds none of their text or addresses: it renders what the API returns (the same content
 * the mobile app shows). A page has a stable `key` and an editable `slug` (its address: /<slug>).
 */
export const pagesApi = {
  /** Every published page: [{ key, slug, path, layout, legal, system, title, summary, showInMenu, order }]. */
  list: () => api.get('/pages').then((payload) => payload.pages ?? []),
  /** @param {string} key */
  get: (key) => api.get(`/pages/${encodeURIComponent(key)}`).then((payload) => payload.page),
  /** The published page at /<slug>. @param {string} slug */
  getBySlug: (slug) => api.get(`/pages/by-slug/${encodeURIComponent(slug)}`).then((payload) => payload.page),
  /** Legal documents in force: { versions: { terms, privacy }, documents: [{ key, title, slug, path, version }] }. */
  legal: () => api.get('/pages/legal/versions').then((payload) => ({ versions: payload.versions, documents: payload.documents ?? [] })),
  /** Versions of the legal documents in force, accepted at registration: { terms, privacy }. */
  legalVersions: () => api.get('/pages/legal/versions').then((payload) => payload.versions),
};

/**
 * Old addresses (after a slug change): the current address of a service / page address that no
 * longer exists, or null when nothing lives there any more.
 */
export const redirectsApi = {
  /** @param {string} path @returns {Promise<string | null>} */
  resolve: (path) =>
    api
      .get('/redirects/resolve', { params: { path } })
      .then((payload) => (typeof payload?.path === 'string' ? payload.path : null))
      .catch(() => null),
};
