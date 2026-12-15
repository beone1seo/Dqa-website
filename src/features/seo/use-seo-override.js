import { useContext, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { SeoContext } from './seo-context.js';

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
