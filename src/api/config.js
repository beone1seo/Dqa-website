/**
 * API configuration. The base URL comes from VITE_API_URL (see .env.example).
 *
 * Vite exposes only VITE_* variables to the browser and inlines them at build time.
 * Never put secrets or database credentials in VITE_* variables: they end up in
 * the public JavaScript bundle.
 */

function resolveBaseUrl() {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) {
    throw new Error(
      '[api] VITE_API_URL is not set. Copy .env.example to .env and set the backend URL, then restart Vite.',
    );
  }
  return raw.replace(/\/+$/, '');
}

const baseUrl = resolveBaseUrl();

export const API_CONFIG = Object.freeze({
  /** Backend origin, e.g. http://localhost:5000 */
  baseUrl,
  /** Prefix for feature routes (backend mounts them at /api). */
  apiUrl: `${baseUrl}/api`,
  /** Infrastructure health endpoint (outside /api). */
  healthUrl: `${baseUrl}/health`,
  timeoutMs: 15_000,
});
