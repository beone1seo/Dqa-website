import { api } from '../client.js';

/**
 * Managed content pages (من نحن, سياسة الخصوصية, الشروط والأحكام), published from the Dashboard.
 * The website holds none of their text: it renders what GET /api/pages/:key returns (the same
 * content the mobile app shows).
 */
export const pagesApi = {
  /** @param {'about' | 'privacy' | 'terms'} key */
  get: (key) => api.get(`/pages/${encodeURIComponent(key)}`).then((payload) => payload.page),
  /** Versions of the legal documents in force, accepted at registration: { terms, privacy }. */
  legalVersions: () => api.get('/pages/legal/versions').then((payload) => payload.versions),
};
