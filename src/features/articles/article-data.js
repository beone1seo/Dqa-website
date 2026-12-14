import { useCallback, useEffect, useState } from 'react';

import { articlesApi } from '../../api/articles/index.js';

/**
 * Data of the public articles pages. Each page and article is kept for the visit, so going back to
 * the list (or opening an article again) shows it at once while it is refreshed in the background
 * (skeletons only on a first load). Nothing is ever invented: no data means loading, empty or error.
 */
const cache = new Map();

function useCachedRequest(key, load) {
  const [state, setState] = useState(() => ({ key, data: cache.get(key) ?? null, error: null, loading: true }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        cache.set(key, data);
        if (active) setState({ key, data, error: null, loading: false });
      })
      .catch((error) => active && setState({ key, data: cache.get(key) ?? null, error, loading: false }));
    return () => {
      active = false;
    };
    // `load` is derived from `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  // Another key than the one loaded: show its cached copy (if any) while it loads.
  const current = state.key === key ? state : { key, data: cache.get(key) ?? null, error: null, loading: true };
  return { ...current, retry };
}

/** One page of published articles. */
export const useArticleList = (page) => useCachedRequest(`list:${page}`, () => articlesApi.list(page));

/** One published article by its address (error status 404 = unknown or unpublished). */
export const useArticle = (slug) => useCachedRequest(`article:${slug}`, () => articlesApi.get(slug).then((data) => data.article));

const dateFormat = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long', timeZone: 'Africa/Cairo' });

/** "١٤ ديسمبر ٢٠٢٦" */
export const formatArticleDate = (iso) => (iso ? dateFormat.format(new Date(iso)) : '');
