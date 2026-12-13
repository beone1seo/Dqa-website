import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { isApiClientError } from '../../api/index.js';
import { notificationsApi } from '../../api/notifications/index.js';
import { useAuth } from '../auth/auth-context.js';
import { InboxContext } from './inbox-context.js';
import { startInboxStream } from './inbox-stream.js';

const PAGE_SIZE = 20;

const EMPTY = {
  status: 'idle', // idle (signed out) | loading | ready | error
  items: [],
  nextCursor: null,
  unreadCount: 0,
  loadingMore: false,
  /** Account-wide push preference from the backend (null until known / signed out). */
  pushEnabled: null,
  /** Notification that just arrived over the stream (shown as a toast). */
  arrived: null,
};

const messageOf = (error, fallback) => (isApiClientError(error) && error.kind === 'http' ? error.message : fallback);

/**
 * In-app notification inbox of the signed-in user (website).
 *
 *  - Always available, whatever the browser's push permission: it reads the backend inbox.
 *  - Every action (read, read all, delete, delete all) is performed by the backend; the state is
 *    updated from its answer, never optimistically, so it can never disagree with the server.
 *  - Real-time: changes made on another tab, browser or the mobile app arrive over the inbox stream
 *    (see inbox-stream.js) and update the list and the unread badge without a reload.
 */
export function InboxProvider({ children }) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const [state, setState] = useState(() => (signedIn ? { ...EMPTY, status: 'loading' } : EMPTY));
  /** Session the state belongs to: a change resets it during render (no stale inbox is ever shown). */
  const [stateFor, setStateFor] = useState(signedIn);
  /** Ids with an action in flight (disables their buttons). */
  const [pending, setPending] = useState(() => new Set());
  const [actionError, setActionError] = useState(null);
  const generation = useRef(0);
  if (stateFor !== signedIn) {
    setStateFor(signedIn);
    setState(signedIn ? { ...EMPTY, status: 'loading' } : EMPTY);
    setActionError(null);
  }

  const patch = useCallback((update) => setState((current) => ({ ...current, ...(typeof update === 'function' ? update(current) : update) })), []);

  /** (Re)loads the newest page; answers of an older session are dropped. */
  const loadFirstPage = useCallback(() => {
    const run = generation.current;
    return notificationsApi.list({ limit: PAGE_SIZE }).then(
      (page) => {
        if (run === generation.current) patch({ status: 'ready', items: page.items, nextCursor: page.nextCursor, unreadCount: page.unreadCount });
      },
      () => {
        if (run === generation.current) patch((current) => ({ status: current.status === 'ready' ? 'ready' : 'error' }));
      },
    );
  }, [patch]);

  // Session changes: load the inbox and open the stream when signed in; clear everything otherwise.
  useEffect(() => {
    generation.current += 1;
    if (!signedIn) return undefined;
    void loadFirstPage();
    notificationsApi
      .preferences()
      .then((preferences) => patch({ pushEnabled: preferences.pushEnabled }))
      .catch(() => {});

    let connectedOnce = false;
    const stop = startInboxStream((name, data) => {
      if (name === 'ready') {
        patch({ unreadCount: data.unreadCount, pushEnabled: data.pushEnabled });
        // Reconnected after a gap: re-sync the list (events may have been missed meanwhile).
        if (connectedOnce) void loadFirstPage();
        connectedOnce = true;
        return;
      }
      if (name !== 'inbox') return;
      switch (data.kind) {
        case 'created':
          patch((current) => ({
            unreadCount: data.unreadCount,
            arrived: data.notification,
            items: current.items.some((item) => item.id === data.notification.id) ? current.items : [data.notification, ...current.items],
          }));
          break;
        case 'read':
          patch((current) => ({
            unreadCount: data.unreadCount,
            items: current.items.map((item) => (data.ids.includes(item.id) ? { ...item, read: true } : item)),
          }));
          break;
        case 'read_all':
          patch((current) => ({ unreadCount: 0, items: current.items.map((item) => ({ ...item, read: true })) }));
          break;
        case 'deleted':
          patch((current) => ({ unreadCount: data.unreadCount, items: current.items.filter((item) => !data.ids.includes(item.id)) }));
          break;
        case 'deleted_all':
          patch({ unreadCount: 0, items: [], nextCursor: null });
          break;
        case 'preferences':
          patch({ pushEnabled: data.pushEnabled });
          break;
        default:
          break;
      }
    });

    // Back to a hidden tab after a while: make sure the badge is current even if the stream lagged.
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        notificationsApi
          .unreadCount()
          .then(({ unreadCount }) => patch({ unreadCount }))
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [signedIn, loadFirstPage, patch]);

  const withPending = useCallback(async (key, task, failure) => {
    setActionError(null);
    setPending((current) => new Set(current).add(key));
    try {
      return await task();
    } catch (error) {
      setActionError(messageOf(error, failure));
      return null;
    } finally {
      setPending((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!state.nextCursor || state.loadingMore) return;
    patch({ loadingMore: true });
    try {
      const page = await notificationsApi.list({ cursor: state.nextCursor, limit: PAGE_SIZE });
      patch((current) => {
        const known = new Set(current.items.map((item) => item.id));
        return { items: [...current.items, ...page.items.filter((item) => !known.has(item.id))], nextCursor: page.nextCursor, unreadCount: page.unreadCount };
      });
    } catch (error) {
      setActionError(messageOf(error, 'تعذر تحميل المزيد من الإشعارات'));
    } finally {
      patch({ loadingMore: false });
    }
  }, [state.nextCursor, state.loadingMore, patch]);

  const markRead = useCallback(
    (id) =>
      withPending(
        id,
        async () => {
          const result = await notificationsApi.markRead(id);
          patch((current) => ({
            unreadCount: result.unreadCount,
            items: current.items.map((item) => (item.id === id ? result.notification : item)),
          }));
          return result.notification;
        },
        'تعذر تحديد الإشعار كمقروء، حاول مرة أخرى',
      ),
    [withPending, patch],
  );

  const markAllRead = useCallback(
    () =>
      withPending(
        'all:read',
        async () => {
          await notificationsApi.markAllRead();
          patch((current) => ({ unreadCount: 0, items: current.items.map((item) => ({ ...item, read: true })) }));
          return true;
        },
        'تعذر تحديد كل الإشعارات كمقروءة، حاول مرة أخرى',
      ),
    [withPending, patch],
  );

  const remove = useCallback(
    (id) =>
      withPending(
        id,
        async () => {
          const result = await notificationsApi.deleteOne(id);
          patch((current) => ({ unreadCount: result.unreadCount, items: current.items.filter((item) => item.id !== id) }));
          return true;
        },
        'تعذر حذف الإشعار، حاول مرة أخرى',
      ),
    [withPending, patch],
  );

  const removeAll = useCallback(
    () =>
      withPending(
        'all:delete',
        async () => {
          await notificationsApi.deleteAll();
          patch({ unreadCount: 0, items: [], nextCursor: null });
          return true;
        },
        'تعذر حذف الإشعارات، حاول مرة أخرى',
      ),
    [withPending, patch],
  );

  const dismissArrived = useCallback(() => patch({ arrived: null }), [patch]);

  /** Account-wide push preference (also changes it for the mobile app). */
  const setPushPreference = useCallback(
    async (pushEnabled) => {
      const result = await notificationsApi.updatePreferences(pushEnabled);
      patch({ pushEnabled: result.pushEnabled });
      return result.pushEnabled;
    },
    [patch],
  );

  const value = useMemo(
    () => ({
      available: signedIn,
      ...state,
      pending,
      actionError,
      clearActionError: () => setActionError(null),
      reload: loadFirstPage,
      loadMore,
      markRead,
      markAllRead,
      remove,
      removeAll,
      dismissArrived,
      setPushPreference,
    }),
    [signedIn, state, pending, actionError, loadFirstPage, loadMore, markRead, markAllRead, remove, removeAll, dismissArrived, setPushPreference],
  );

  return <InboxContext value={value}>{children}</InboxContext>;
}
