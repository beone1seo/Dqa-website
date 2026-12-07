/**
 * Browser Web Push plumbing: support detection, service worker and PushManager subscription.
 * The permission prompt itself is only requested from a user gesture (see requestPermission).
 */

/** @typedef {'supported' | 'unsupported' | 'insecure'} PushSupport */

/** @returns {PushSupport} */
export function detectSupport() {
  if (typeof window === 'undefined') return 'unsupported';
  // Service workers and push require a secure context (HTTPS, or localhost during development).
  if (!window.isSecureContext) return 'insecure';
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported';
  return 'supported';
}

/** @returns {NotificationPermission} */
export const currentPermission = () => (typeof Notification === 'undefined' ? 'denied' : Notification.permission);

/** Must be called from a click handler: browsers ignore or penalize prompts without a user gesture. */
export async function requestPermission() {
  return Notification.requestPermission();
}

function base64UrlToBytes(value) {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4)).replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

async function registration() {
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  return navigator.serviceWorker.ready;
}

/** Existing subscription of this browser, if any. */
export async function getSubscription() {
  const existing = await navigator.serviceWorker.getRegistration('/');
  return existing ? existing.pushManager.getSubscription() : null;
}

/** Returns the current subscription or creates one (permission must already be granted). */
export async function ensureSubscription(publicKey) {
  const reg = await registration();
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(publicKey) });
}
