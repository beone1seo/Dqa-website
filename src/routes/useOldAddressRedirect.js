import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { redirectsApi } from '../api/pages/index.js';

/**
 * Old addresses (bookmarks, shared links, older notifications) of services, pages and articles whose slug
 * changed: when `enabled` (the address matched nothing current), asks the backend where it leads
 * now and replaces the address (no extra history entry). The backend answers with a live address
 * only, computed from the item's id, so this can never loop; at most one lookup per address.
 *
 * @param {boolean} enabled
 * @returns {'idle' | 'checking' | 'none'} 'none' = nothing lives there any more
 */
export function useOldAddressRedirect(enabled) {
  const location = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState({ path: null, status: 'idle' });
  const path = location.pathname;

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    redirectsApi.resolve(path).then((target) => {
      if (cancelled) return;
      if (target && target !== path) navigate(`${target}${location.search}${location.hash}`, { replace: true, state: location.state });
      else setResult({ path, status: 'none' });
    });
    return () => {
      cancelled = true;
    };
    // location.search / hash / state are carried over as they are when the answer arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, path, navigate]);

  if (!enabled) return 'idle';
  return result.path === path ? result.status : 'checking';
}
