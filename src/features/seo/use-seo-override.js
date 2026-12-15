import { useContext, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { SeoContext } from './seo-context.js';

/**
 * A page's own metadata (from its content). `title`, `description`, `image` are the page's
 * values; `metaTitle` and `explicit*` are values set for this specific item (a service's or an
 * article's own SEO: explicitDescription, explicitKeywords, explicitOgTitle, explicitOgDescription,
 * explicitImage, explicitCanonical; `ogType: 'article'` for an article),
 * which always win; `metaTitle` is used exactly as written (no site name added). Pass null
 * while the content is loading.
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
