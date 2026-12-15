import { api } from '../client.js';

export const articlesApi = {
  /** @returns {Promise<{ articles: object[], pagination: { page: number, limit: number, total: number, pages: number } }>} */
  list: (page = 1) => api.get('/articles', { params: { page } }),
  /** @returns {Promise<{ article: object }>} 404 (ARTICLE_NOT_FOUND) for drafts and unknown addresses. */
  get: (slug) => api.get(`/articles/${encodeURIComponent(slug)}`),
};
