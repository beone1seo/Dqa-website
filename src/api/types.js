/**
 * Shared API contract types (JSDoc). These mirror the backend response envelope
 * (backend/src/utils/ApiResponse.ts).
 */

/**
 * @template T
 * @typedef {object} ApiSuccessResponse
 * @property {true} success
 * @property {string} message
 * @property {T} data
 * @property {Record<string, unknown>} [meta]
 */

/**
 * @typedef {object} ApiErrorResponse
 * @property {false} success
 * @property {string} message
 * @property {Record<string, string>} [errors] per-field validation messages (Arabic)
 * @property {string} [code] stable machine-readable code, e.g. EMAIL_NOT_VERIFIED
 * @property {unknown} [details]
 */

/**
 * @typedef {'network' | 'timeout' | 'canceled' | 'http' | 'unknown'} ApiErrorKind
 *   network  - no response (offline, server down, DNS, CORS)
 *   timeout  - request exceeded the configured timeout
 *   canceled - request aborted by the caller
 *   http     - server responded with a non-2xx status
 */

/** @typedef {(error: unknown) => void} UnauthorizedHandler */

export {};
