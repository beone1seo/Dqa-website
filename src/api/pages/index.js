import { api } from '../client.js';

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

/** Header and extra sections of the fixed website pages ("إدارة الصفحات"). */
export const sitePagesApi = {
  /** @param {string} key home | services | health-check | pricing | articles | contact | calculator-tax | financial-advisor | financial-references */
  get: (key) => api.get(`/site-pages/${encodeURIComponent(key)}`).then((payload) => payload.page),
};

export const redirectsApi = {
  /** @param {string} path @returns {Promise<string | null>} */
  resolve: (path) =>
    api
      .get('/redirects/resolve', { params: { path } })
      .then((payload) => (typeof payload?.path === 'string' ? payload.path : null))
      .catch(() => null),
};
