import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { safeInternalPath } from './notificationDestinations.js';

/**
 * A push notification clicked while the site is open: the service worker focuses this tab and
 * asks it to navigate (public/sw.js), so the SPA changes route without a reload or a new tab.
 */
export function useServiceWorkerNavigation() {
  const navigate = useNavigate();
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return undefined;
    const onMessage = (event) => {
      if (event.origin && event.origin !== window.location.origin) return;
      const path = event.data?.type === 'dqa:navigate' ? safeInternalPath(event.data.path) : null;
      if (path) navigate(path);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate]);
}
