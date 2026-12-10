/** Icons the Dashboard offers (backend list); anything else falls back to "info". */
const KNOWN_ICON = /^[a-z0-9_]{2,40}$/;
export const safeIcon = (name, fallback = 'info') => (typeof name === 'string' && KNOWN_ICON.test(name) ? name : fallback);
