import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { safeInternalPath } from './notificationDestinations.js';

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
