import { useEffect, useState } from 'react';

import { isApiClientError } from '../../api/index.js';
import { useAuth } from '../auth/auth-context.js';
import { useInbox } from '../inbox/inbox-context.js';
import { installationId, readPreference, writePreference } from './notification-storage.js';
import { notificationsApi } from '../../api/notifications/index.js';
import { NotificationsContext } from './notifications-context.js';
import { currentPermission, detectSupport, ensureSubscription, getSubscription, requestPermission } from './web-push.js';

const support = detectSupport();

/** Delay after the page is ready before the browser's permission prompt is requested. */
const AUTO_PROMPT_DELAY_MS = 600;
/** The automatic prompt is requested at most once per page load. */
let autoPromptRequested = false;

const errorMessage = (error) =>
  isApiClientError(error) && error.code === 'WEB_PUSH_NOT_CONFIGURED'
    ? error.message
    : 'تعذر تفعيل إشعارات المتصفح حالياً، حاول مرة أخرى لاحقاً';

/** Subscribes this browser (permission already granted) and registers it for the current session (user or guest). */
async function syncSubscription() {
  const { publicKey } = await notificationsApi.webPushPublicKey();
  const subscription = await ensureSubscription(publicKey);
  await notificationsApi.register(installationId(), subscription.toJSON());
}

/**
 * Browser (Web Push) notifications for guests and signed-in users.
 *
 *  - On entering the website, the browser's own permission prompt ("Allow notifications from this
 *    website?") is requested automatically, once per page load, while the visitor has not decided
 *    yet and has not turned notifications off here. Allow enables them like the "تفعيل" button;
 *    Block is remembered by the browser. Browsers that ignore requests without a click (Firefox,
 *    Safari) leave the permission undecided: the in-page invitation then stays as the fallback.
 *  - `enable()` (button click) requests the permission when it is still undecided.
 *  - The decision is remembered: "not now" hides the prompt for good; settings can still enable it.
 *  - Whenever the session changes (guest <-> signed in <-> signed out) an active subscription is
 *    registered again, so the server attaches it to the right user or to no account.
 *  - Signed in, the on/off choice is also the account's preference on the server (shared with the
 *    mobile app): turning it off here stops push on every device; the inbox keeps working.
 *  - "Enabled" is only ever shown when this browser really can receive notifications: supported,
 *    permission granted, subscribed, and (signed in) the account preference on.
 */
export function NotificationsProvider({ children }) {
  const { status, user } = useAuth();
  const inbox = useInbox();
  const signedIn = status === 'authenticated';
  const [state, setState] = useState(() => ({
    permission: support === 'supported' ? currentPermission() : 'default',
    preference: readPreference(),
    busy: false,
    /** The automatic browser prompt is open (the in-page invitation waits meanwhile). */
    asking: false,
    /** Last outcome: { tone: 'info' | 'error', text } */
    notice: null,
  }));
  const update = (patch) => setState((current) => ({ ...current, ...patch }));

  // Follow permission changes made in the browser's site settings while the page is open.
  useEffect(() => {
    if (support !== 'supported' || !navigator.permissions?.query) return undefined;
    let status_;
    let cancelled = false;
    const onChange = () => setState((current) => ({ ...current, permission: currentPermission() }));
    navigator.permissions
      .query({ name: 'notifications' })
      .then((result) => {
        if (cancelled) return;
        status_ = result;
        result.addEventListener('change', onChange);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      status_?.removeEventListener('change', onChange);
    };
  }, []);

  // Re-register an enabled subscription for the current session.
  const userId = user?.id ?? null;
  const active = support === 'supported' && state.permission === 'granted' && state.preference === 'enabled';
  /** Account preference (signed in only): false when push was turned off, here or on another device. */
  const accountOff = signedIn && inbox.pushEnabled === false;
  useEffect(() => {
    if (!active || status === 'loading') return;
    syncSubscription().catch(() => {
      /* retried on the next visit or session change */
    });
  }, [active, status, userId]);

  // Automatic browser prompt on entering the website (once the session is known).
  const autoPromptAllowed =
    support === 'supported' && state.permission === 'default' && state.preference !== 'disabled' && status !== 'loading';
  useEffect(() => {
    if (!autoPromptAllowed || autoPromptRequested) return undefined;
    const timer = setTimeout(async () => {
      if (autoPromptRequested || currentPermission() !== 'default') return;
      autoPromptRequested = true;
      update({ asking: true });
      try {
        const permission = await requestPermission();
        if (permission === 'granted') {
          await syncSubscription();
          if (signedIn) await inbox.setPushPreference(true);
          writePreference('enabled');
          update({ permission, preference: 'enabled' });
        } else if (permission === 'denied') {
          writePreference('dismissed');
          update({ permission, preference: 'dismissed' });
        } else {
          update({ permission });
        }
      } catch {
        update({ permission: currentPermission() });
      } finally {
        update({ asking: false });
      }
    }, AUTO_PROMPT_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- requested once, with the session known at that moment
  }, [autoPromptAllowed]);

  const enable = async () => {
    if (support !== 'supported' || state.busy) return;
    update({ busy: true, notice: null });
    try {
      const permission = currentPermission() === 'default' ? await requestPermission() : currentPermission();
      if (permission !== 'granted') {
        writePreference('dismissed');
        update({
          permission,
          preference: 'dismissed',
          notice:
            permission === 'denied'
              ? { tone: 'error', text: 'تم رفض إذن الإشعارات. يمكنك السماح بها لاحقاً من إعدادات الموقع في المتصفح.' }
              : null,
        });
        return;
      }
      await syncSubscription();
      if (signedIn) await inbox.setPushPreference(true);
      writePreference('enabled');
      update({ permission, preference: 'enabled', notice: { tone: 'info', text: 'تم تفعيل إشعارات المتصفح' } });
    } catch (error) {
      update({ permission: currentPermission(), notice: { tone: 'error', text: errorMessage(error) } });
    } finally {
      update({ busy: false });
    }
  };

  const disable = async () => {
    if (state.busy) return;
    update({ busy: true, notice: null });
    try {
      // Account preference first: if it cannot be saved, nothing changes and the error is shown.
      if (signedIn) await inbox.setPushPreference(false);
      const subscription = support === 'supported' ? await getSubscription() : null;
      if (subscription) {
        await notificationsApi.remove(installationId(), subscription.endpoint).catch(() => {});
        await subscription.unsubscribe();
      }
      writePreference('disabled');
      update({ preference: 'disabled', notice: { tone: 'info', text: 'تم إيقاف إشعارات المتصفح' } });
    } catch (error) {
      update({ notice: { tone: 'error', text: isApiClientError(error) && error.kind === 'http' ? error.message : 'تعذر إيقاف الإشعارات، حاول مرة أخرى' } });
    } finally {
      update({ busy: false });
    }
  };

  const dismiss = () => {
    writePreference('dismissed');
    update({ preference: 'dismissed' });
  };

  const value = {
    support,
    permission: state.permission,
    enabled: active && !accountOff,
    /** Signed in and push turned off for the account (possibly from another device). */
    accountOff,
    /** Account preference still loading (signed in). */
    preferenceLoading: signedIn && inbox.pushEnabled === null,
    busy: state.busy,
    notice: state.notice,
    /** The in-app explanation is shown only to guests / users who have never decided. */
    shouldPrompt:
      support === 'supported' &&
      !state.asking &&
      state.permission === 'default' &&
      state.preference === null &&
      (status === 'guest' || status === 'authenticated'),
    enable,
    disable,
    dismiss,
  };

  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}
