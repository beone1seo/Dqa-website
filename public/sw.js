/* DQA service worker: Web Push only (no offline caching). */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

/** Only in-site paths may be opened from a notification. */
function safeUrl(url) {
  try {
    const target = new URL(url || '/', self.location.origin);
    return target.origin === self.location.origin ? target.href : self.location.origin + '/';
  } catch {
    return self.location.origin + '/';
  }
}

/**
 * Page opened by a click. Inbox notifications carry their id (never a URL): the site's
 * /notifications page resolves it (marks it read, then opens its destination through the site's
 * own route mapping). Older payloads with an in-site url are still honoured.
 */
function targetOf(data) {
  if (data && typeof data.notificationId === 'string' && /^[a-f0-9]{24}$/i.test(data.notificationId)) {
    return safeUrl('/notifications?open=' + data.notificationId);
  }
  return safeUrl(data && data.url);
}

self.addEventListener('push', (event) => {
  let message;
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = { body: event.data ? event.data.text() : '' };
  }
  const title = typeof message.title === 'string' && message.title ? message.title : 'DQA';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof message.body === 'string' ? message.body : '',
      icon: '/favicon.png',
      badge: '/favicon.png',
      lang: 'ar',
      dir: 'rtl',
      // Same notification shown twice (retried delivery) replaces itself instead of stacking.
      ...(typeof message.notificationId === 'string' && { tag: 'dqa-' + message.notificationId }),
      data: { url: targetOf(message) },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = safeUrl(event.notification.data && event.notification.data.url);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        await existing.focus();
        // The open SPA changes route itself (no reload); see useServiceWorkerNavigation.
        const target = new URL(url);
        existing.postMessage({ type: 'dqa:navigate', path: target.pathname + target.search });
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});

/** The browser rotated the subscription: subscribe again with the same key; the site re-syncs it with the server on its next visit. */
self.addEventListener('pushsubscriptionchange', (event) => {
  const options = event.oldSubscription && event.oldSubscription.options;
  if (!options || !options.applicationServerKey) return;
  event.waitUntil(self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: options.applicationServerKey }));
});
