import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { useAuth } from '../../context/auth/auth-context.js';

/**
 * The signed-in administrator's Dashboard access ("إدارة المسؤولين والصلاحيات"), loaded once per
 * account from GET /api/admin/access/me and shared by the sidebar, the route guards and the pages.
 *
 * This only decides what is shown: the backend authorizes every Dashboard request again, so a
 * stale value can never grant anything (a refused request answers 403 "غير مصرح لك بالوصول").
 *
 * state.status: 'idle' | 'loading' | 'ready' | 'denied' | 'error'
 */
let state = { status: 'idle', userId: null, access: null, error: null };
let inFlight = null;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
const set = (next) => {
  state = next;
  emit();
};

function load(userId, force = false) {
  if (!userId) return Promise.resolve();
  if (!force && state.userId === userId && (state.status === 'ready' || state.status === 'denied')) return Promise.resolve();
  if (inFlight && state.userId === userId) return inFlight;
  if (state.userId !== userId || state.status !== 'ready') set({ status: 'loading', userId, access: null, error: null });
  inFlight = adminApi
    .myAccess()
    .then((access) => {
      if (state.userId === userId) set({ status: 'ready', userId, access, error: null });
    })
    .catch((error) => {
      if (state.userId !== userId) return;
      // 403: not (or no longer) an active administrator.
      set({ status: error?.status === 403 ? 'denied' : 'error', userId, access: null, error });
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** Reloads the access (after the administrator's own access may have changed). */
export function refreshAdminAccess() {
  return load(state.userId, true);
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;

/**
 * @returns {{ status: string, error: unknown, access: { isOwner: boolean, role: string | null, permissions: Record<string, string[]>, catalog: { pages: { key: string, label: string, actions: string[] }[], actions: { key: string, label: string }[] } } | null, can: (page: string, action?: string) => boolean, retry: () => void }}
 */
export function useAdminAccess() {
  const { status: authStatus, user } = useAuth();
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const userId = authStatus === 'authenticated' && user?.role === 'admin' ? user.id : null;

  useEffect(() => {
    if (userId) void load(userId);
  }, [userId]);

  const mine = userId && current.userId === userId ? current : { status: userId ? 'loading' : 'denied', access: null, error: null };
  const can = useCallback(
    (page, action = 'view') => Boolean(mine.status === 'ready' && (mine.access?.isOwner || mine.access?.permissions?.[page]?.includes(action))),
    [mine.status, mine.access],
  );
  const retry = useCallback(() => void load(userId, true), [userId]);
  return { status: mine.status, access: mine.access, error: mine.error, can, retry };
}
