import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { catalogApi } from '../../api/catalog/index.js';

/**
 * In-memory cache of the public catalogue (service tree, health-check flow), shared by every page
 * of the visit. Data is refetched when older than STALE_MS, when the tab becomes visible again,
 * and right after an admin saves a change (invalidateCatalog), so dashboard edits show up without
 * a reload. There is no built-in fallback content: errors are shown with a retry.
 */
const STALE_MS = 60_000;

export function createResource(fetcher) {
  let state = { status: 'idle', data: null, error: null, fetchedAt: 0 };
  let inFlight = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((listener) => listener());
  const set = (patch) => {
    state = { ...state, ...patch };
    emit();
  };

  const load = (force = false) => {
    const fresh = state.status === 'success' && Date.now() - state.fetchedAt < STALE_MS;
    if (inFlight || (!force && fresh)) return inFlight ?? Promise.resolve();
    if (state.status !== 'success') set({ status: 'loading', error: null });
    inFlight = fetcher()
      .then((data) => set({ status: 'success', data, error: null, fetchedAt: Date.now() }))
      .catch((error) => {
        // Keep showing the last good data if there is some; otherwise surface the error.
        if (state.status === 'success') return;
        set({ status: 'error', error });
      })
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => state,
    load,
    invalidate: () => {
      state = { ...state, fetchedAt: 0 };
      if (listeners.size > 0) void load(true);
    },
  };
}

const servicesResource = createResource(() => catalogApi.services().then((payload) => payload.services ?? []));
const healthCheckResource = createResource(() => catalogApi.healthCheck());

export function useResource(resource) {
  const state = useSyncExternalStore(resource.subscribe, resource.getSnapshot, resource.getSnapshot);
  useEffect(() => {
    void resource.load();
    const onVisible = () => document.visibilityState === 'visible' && void resource.load();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [resource]);
  const retry = useCallback(() => void resource.load(true), [resource]);
  return { ...state, loading: state.status === 'idle' || state.status === 'loading', retry };
}

/** @returns {{ data: import('./types.js').ServiceNode[] | null, loading: boolean, error: unknown, retry: () => void }} */
export const useServiceTree = () => useResource(servicesResource);

/** @returns {{ data: import('./types.js').HealthCheckFlow | null, loading: boolean, error: unknown, retry: () => void }} */
export const useHealthCheckFlow = () => useResource(healthCheckResource);

/**
 * Current address of a service by its stable id, from the catalogue already loaded in this visit
 * (null when it is not loaded yet or the service is not public). Used by notification links.
 */
export function cachedServicePathById(id) {
  const tree = servicesResource.getSnapshot().data;
  if (!tree) return null;
  const walk = (nodes, prefix) => {
    for (const node of nodes) {
      const path = [...prefix, node.slug];
      if (node.id === id) return path;
      const found = walk(node.children ?? [], path);
      if (found) return found;
    }
    return null;
  };
  const path = walk(tree, []);
  return path ? `/services/${path.map(encodeURIComponent).join('/')}` : null;
}

/** Called by the Admin Dashboard after a successful change. */
export function invalidateCatalog() {
  servicesResource.invalidate();
  healthCheckResource.invalidate();
}
