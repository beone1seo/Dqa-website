import { ROUTES } from './routeConfig.js';

/**
 * Notification deep links. The backend stores a stable destination identifier with each
 * notification (backend: notification-destinations.ts), never a URL; this is the website's single
 * mapping from those identifiers to its own routes. Unknown identifiers fall back to the inbox.
 */
const DESTINATION_ROUTES = Object.freeze({
  home: ROUTES.home,
  notifications: ROUTES.notifications,
  terms: ROUTES.terms,
  privacy: ROUTES.privacy,
});

/** @param {{ screen: string, params?: Record<string, string> } | null | undefined} destination */
export function destinationPath(destination) {
  const base = destination && Object.hasOwn(DESTINATION_ROUTES, destination.screen) ? DESTINATION_ROUTES[destination.screen] : null;
  if (!base) return ROUTES.notifications;
  const id = destination.params?.id;
  if (base === ROUTES.notifications && id && /^[a-f0-9]{24}$/i.test(id)) return `${ROUTES.notifications}?focus=${id}`;
  return base;
}

/** Path opened from a push notification: the inbox resolves the notification, then its destination. */
export const openNotificationPath = (id) => `${ROUTES.notifications}?open=${encodeURIComponent(id)}`;

/** Only same-site paths are followed (login "return to", service-worker navigation). */
export function safeInternalPath(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : null;
}

/** "Return to" path carried by a redirect to Login (same-site paths only), else Home. */
export const returnPathOf = (location) => safeInternalPath(location.state?.from) ?? ROUTES.home;
