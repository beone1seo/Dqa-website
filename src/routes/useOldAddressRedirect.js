import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { redirectsApi } from '../api/pages/index.js';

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
