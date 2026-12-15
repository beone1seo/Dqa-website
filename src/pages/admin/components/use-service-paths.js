import { useMemo } from 'react';

/** Full path ("الخدمة › الفرعية › …") of every service, from the admin flat list. */
export function useServicePaths(services) {
  return useMemo(() => {
    const byId = new Map((services ?? []).map((s) => [s.id, s]));
    const paths = new Map();
    for (const service of services ?? []) {
      const parts = [];
      let node = service;
      let guard = 0;
      while (node && guard++ < 50) {
        parts.unshift(node.title);
        node = node.parentId ? byId.get(node.parentId) : null;
      }
      paths.set(service.id, parts.join(' › '));
    }
    return paths;
  }, [services]);
}
