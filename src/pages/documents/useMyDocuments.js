import { useCallback, useEffect, useRef, useState } from 'react';

import { documentsApi } from '../../api/documents/index.js';

const PAGE_SIZE = 24;
const SEARCH_DELAY_MS = 300;

/**
 * Data of the My Documents page, straight from the backend (no local copies of records):
 *  - the summary (counts per category, bytes used, limits),
 *  - the documents of the selected category matching the search, newest first, page by page
 *    ("عرض المزيد" appends the next page),
 *  - `refresh()` reloads both after a change (upload elsewhere, delete here).
 * While refreshing, the documents already shown stay on screen (skeletons only on first load).
 */
export function useMyDocuments() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // debounced search sent to the API
  const [list, setList] = useState({ status: 'loading', items: [], page: 1, totalPages: 1, total: 0, error: null });
  const [summary, setSummary] = useState({ status: 'loading', data: null, error: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [version, setVersion] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const params = useCallback(
    (page) => ({ page, limit: PAGE_SIZE, ...(category !== 'all' && { category }), ...(query && { search: query }) }),
    [category, query],
  );

  // First page whenever the filter, the search or the version changes.
  useEffect(() => {
    const id = ++requestId.current;
    let active = true;
    const timer = window.setTimeout(() => {
      setList((s) => ({ ...s, status: s.items.length ? 'refreshing' : 'loading', error: null }));
      documentsApi
        .list(params(1))
        .then((data) => {
          if (active && id === requestId.current) {
            setList({ status: 'ready', items: data.items, page: data.page, totalPages: data.totalPages, total: data.total, error: null });
          }
        })
        .catch((error) => active && id === requestId.current && setList((s) => ({ ...s, status: 'error', error })));
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [params, version]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setSummary((s) => ({ ...s, status: s.data ? 'refreshing' : 'loading', error: null }));
      documentsApi
        .summary()
        .then((data) => active && setSummary({ status: 'ready', data, error: null }))
        .catch((error) => active && setSummary((s) => ({ ...s, status: 'error', error })));
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [version]);

  const loadMore = useCallback(async () => {
    if (loadingMore || list.page >= list.totalPages) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const data = await documentsApi.list(params(list.page + 1));
      if (id !== requestId.current) return;
      setList((s) => {
        const seen = new Set(s.items.map((doc) => doc.id));
        return { ...s, items: [...s.items, ...data.items.filter((doc) => !seen.has(doc.id))], page: data.page, totalPages: data.totalPages, total: data.total };
      });
    } catch (error) {
      if (id === requestId.current) setList((s) => ({ ...s, error }));
    } finally {
      setLoadingMore(false);
    }
  }, [list.page, list.totalPages, loadingMore, params]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  /** Removes a deleted document from the screen at once, then reloads counts and list. */
  const removeLocally = useCallback(
    (id) => {
      setList((s) => ({ ...s, items: s.items.filter((doc) => doc.id !== id), total: Math.max(0, s.total - 1) }));
      refresh();
    },
    [refresh],
  );

  return {
    category,
    setCategory,
    search,
    setSearch,
    query,
    list,
    summary,
    loadingMore,
    hasMore: list.page < list.totalPages,
    loadMore,
    refresh,
    removeLocally,
  };
}
