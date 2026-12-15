import { cachedServicePathById } from '../features/catalog/catalog-store.js';
import { pageKeyPath } from '../features/content-pages/content-pages-store.js';
import { adminMessagePath, adminReviewRequestPath, adminUploadedDocumentPath, contactPath, messagePath, requestPath, ROUTES } from './routeConfig.js';

/**
 * Notification deep links. The backend stores a stable destination identifier with each
 * notification (backend: notification-destinations.ts), never a URL; this is the website's single
 * mapping from those identifiers to its own routes. Unknown identifiers fall back to the inbox.
 */
const DESTINATION_ROUTES = Object.freeze({
  home: ROUTES.home,
  notifications: ROUTES.notifications,
  // Legal documents by their stable key: /pages/<key> opens their current address (slug).
  terms: pageKeyPath('terms'),
  privacy: pageKeyPath('privacy'),
  services: ROUTES.services,
  'health-check': ROUTES.healthCheck,
  'documents-upload': ROUTES.addDocument,
  'complete-profile': ROUTES.completeProfile,
});

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OBJECT_ID = /^[a-f0-9]{24}$/i;

const PAGE_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const INVITATION_REFERENCE = /^[A-Za-z0-9_-]{43}$/;

/** Service / sub-service page from its slug path ("company-formation/new-company"). */
function servicePagePath(path) {
  const parts = typeof path === 'string' ? path.split('/') : [];
  return parts.length > 0 && parts.length <= 8 && parts.every((part) => SLUG.test(part)) ? `${ROUTES.services}/${parts.join('/')}` : null;
}

/** External https link of an admin announcement (no credentials, nothing else). */
export function externalLinkOf(destination) {
  if (destination?.screen !== 'link') return null;
  try {
    const url = new URL(destination.params?.url ?? '');
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** @param {{ screen: string, params?: Record<string, string> } | null | undefined} destination */
export function destinationPath(destination) {
  // A service by its stable id (current address from the loaded catalogue), else by the slug path
  // saved with the notification (an old address there is redirected by the service page).
  if (destination?.screen === 'service') {
    const id = destination.params?.serviceId;
    const live = typeof id === 'string' && OBJECT_ID.test(id) ? cachedServicePathById(id) : null;
    return live ?? servicePagePath(destination.params?.path) ?? ROUTES.services;
  }
  // A content page by its stable key.
  if (destination?.screen === 'page') {
    const key = destination.params?.key;
    return typeof key === 'string' && PAGE_KEY.test(key) && key.length <= 60 ? pageKeyPath(key) : ROUTES.home;
  }
  // Admin review request (admins, website inbox): the request's Dashboard page.
  if (destination?.screen === 'admin-review-request') {
    const id = destination.params?.id;
    return typeof id === 'string' && OBJECT_ID.test(id) ? adminReviewRequestPath(id) : ROUTES.adminReviewRequests;
  }
  const id = destination?.params?.id;
  const recordId = typeof id === 'string' && OBJECT_ID.test(id) ? id : null;
  switch (destination?.screen) {
    // The customer's conversation with DQA, and the contact form (optionally for a service).
    case 'contact-message':
      return recordId ? messagePath(recordId) : `${ROUTES.requests}?section=messages`;
    // The customer's request; `focus` = 'documents' goes straight to its document upload.
    case 'review-request':
      return recordId ? requestPath(recordId, destination.params.focus === 'documents' ? 'documents' : undefined) : ROUTES.requests;
    case 'contact': {
      const serviceId = destination.params?.serviceId;
      return contactPath(typeof serviceId === 'string' && OBJECT_ID.test(serviceId) ? { serviceId } : {});
    }
    // Admins: the exact conversation; the documents of the customer who uploaded this one.
    case 'admin-contact-message':
      return recordId ? adminMessagePath(recordId) : ROUTES.adminMessages;
    case 'admin-documents':
      return recordId ? adminUploadedDocumentPath(recordId) : ROUTES.adminDocuments;
    // An invitation to join the Dashboard administrators (answered on its own page).
    case 'admin-invitation': {
      const reference = destination.params?.invitation;
      return typeof reference === 'string' && INVITATION_REFERENCE.test(reference)
        ? `${ROUTES.adminInvitation}?invitation=${encodeURIComponent(reference)}`
        : ROUTES.notifications;
    }
    default:
  }
  const base = destination && Object.hasOwn(DESTINATION_ROUTES, destination.screen) ? DESTINATION_ROUTES[destination.screen] : null;
  if (!base) return ROUTES.notifications;
  if (base === ROUTES.notifications && recordId) return `${ROUTES.notifications}?focus=${recordId}`;
  return base;
}

/**
 * Opens a notification's destination: an in-site route with the router, an external https link
 * (admin announcements) as a normal page load. `options` go to navigate (e.g. { replace: true }).
 */
export function openDestination(navigate, destination, options) {
  const external = externalLinkOf(destination);
  if (external) {
    if (options?.replace) window.location.replace(external);
    else window.location.assign(external);
    return;
  }
  navigate(destinationPath(destination), options);
}

/** Path opened from a push notification: the inbox resolves the notification, then its destination. */
export const openNotificationPath = (id) => `${ROUTES.notifications}?open=${encodeURIComponent(id)}`;

/** Only same-site paths are followed (login "return to", service-worker navigation). */
export function safeInternalPath(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : null;
}

/** "Return to" path carried by a redirect to Login (same-site paths only), else Home. */
export const returnPathOf = (location) => safeInternalPath(location.state?.from) ?? ROUTES.home;
