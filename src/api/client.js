import { AxiosError, create, isCancel } from 'axios';

import { API_CONFIG } from './config.js';

/** @typedef {import('./types.js').ApiErrorKind} ApiErrorKind */
/** @typedef {import('./types.js').UnauthorizedHandler} UnauthorizedHandler */

/** Normalized error thrown by every API call. Messages are user-facing (Arabic). */
export class ApiClientError extends Error {
  /**
   * @param {string} message
   * @param {ApiErrorKind} kind
   * @param {number | null} [status]
   * @param {{ code?: string | null, fieldErrors?: Record<string, string>, details?: unknown }} [options]
   */
  constructor(message, kind, status = null, options = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.kind = kind;
    this.status = status;
    this.code = options.code ?? null;
    this.fieldErrors = options.fieldErrors ?? {};
    this.details = options.details;
  }
}

/** @param {unknown} error @returns {error is ApiClientError} */
export function isApiClientError(error) {
  return error instanceof ApiClientError;
}

/** @param {unknown} value */
function isErrorBody(value) {
  return typeof value === 'object' && value !== null && value.success === false;
}

/**
 * Message of an error answered by the hosting layer (reverse proxy / web server) instead of the API,
 * so without the API's JSON body: e.g. a request body above the proxy's size limit (413) or the
 * API process being down or restarting (502 / 503 / 504).
 * @param {number} status
 */
function nonApiErrorMessage(status) {
  if (status === 413) return 'حجم الملف أكبر من المسموح به، اختر ملفاً أصغر';
  if (status === 502 || status === 503 || status === 504) return 'الخدمة غير متاحة مؤقتاً، حاول مرة أخرى بعد قليل';
  return 'حدث خطأ غير متوقع، حاول مرة أخرى';
}

/**
 * Turns any Axios/unknown error into an ApiClientError.
 * @param {unknown} error
 * @returns {ApiClientError}
 */
export function normalizeApiError(error) {
  if (error instanceof ApiClientError) return error;

  if (isCancel(error)) return new ApiClientError('تم إلغاء الطلب', 'canceled');

  if (error instanceof AxiosError) {
    if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
      return new ApiClientError('انتهت مهلة الاتصال، حاول مرة أخرى', 'timeout');
    }
    if (error.response) {
      const body = error.response.data;
      if (isErrorBody(body)) {
        return new ApiClientError(body.message, 'http', error.response.status, {
          code: body.code ?? null,
          fieldErrors: body.errors ?? {},
          details: body.details,
        });
      }
      return new ApiClientError(nonApiErrorMessage(error.response.status), 'http', error.response.status, { details: body });
    }
    return new ApiClientError('تعذر الاتصال بالخادم، تحقق من اتصالك بالإنترنت', 'network');
  }

  return new ApiClientError('حدث خطأ غير متوقع، حاول مرة أخرى', 'unknown');
}

// ---------------------------------------------------------------------------
// Session hooks (registered by the auth feature)
// ---------------------------------------------------------------------------

/** @type {UnauthorizedHandler | null} */
let unauthorizedHandler = null;
/** @type {(() => Promise<boolean>) | null} */
let sessionRefresher = null;

/** Registers a callback invoked when a 401 cannot be recovered by refreshing the session. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

/** Registers the function that renews an expired session. @param {(() => Promise<boolean>) | null} refresher */
export function setSessionRefresher(refresher) {
  sessionRefresher = refresher;
}

// ---------------------------------------------------------------------------
// Axios instance
//
// The website never sees tokens: the backend keeps the session in HttpOnly cookies, which the
// browser sends automatically (withCredentials). Nothing is stored in localStorage.
// ---------------------------------------------------------------------------

export const apiClient = create({
  baseURL: API_CONFIG.apiUrl,
  timeout: API_CONFIG.timeoutMs,
  withCredentials: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-DQA-Client': 'web' },
});

/** Auth endpoints that must never trigger an automatic refresh-and-retry. */
const NO_REFRESH = /\/auth\/(login|register|refresh|logout|verify-email|resend-verification|verification-status|forgot-password|resend-reset-otp|verify-reset-otp|reset-password)$/;

/** @type {Promise<boolean> | null} */
let refreshInFlight = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const normalized = normalizeApiError(error);
    const config = error?.config;

    if (normalized.status === 401 && config && !config._retried && sessionRefresher && !NO_REFRESH.test(config.url ?? '')) {
      config._retried = true;
      refreshInFlight ??= sessionRefresher().finally(() => {
        refreshInFlight = null;
      });
      if (await refreshInFlight) return apiClient.request(config);
    }

    if (normalized.status === 401 && !NO_REFRESH.test(config?.url ?? '')) unauthorizedHandler?.(normalized);
    return Promise.reject(normalized);
  },
);

// ---------------------------------------------------------------------------
// Helpers: return the unwrapped `data` field of the backend envelope.
// ---------------------------------------------------------------------------

/** @template T @param {Promise<{ data: import('./types.js').ApiSuccessResponse<T> }>} request @returns {Promise<T>} */
async function unwrap(request) {
  const response = await request;
  return response.data.data;
}

/** @typedef {import('axios').AxiosRequestConfig} RequestConfig */

export const api = {
  /** @param {string} url @param {RequestConfig} [config] */
  get: (url, config) => unwrap(apiClient.get(url, config)),
  /** @param {string} url @param {unknown} [body] @param {RequestConfig} [config] */
  post: (url, body, config) => unwrap(apiClient.post(url, body, config)),
  /** @param {string} url @param {unknown} [body] @param {RequestConfig} [config] */
  put: (url, body, config) => unwrap(apiClient.put(url, body, config)),
  /** @param {string} url @param {unknown} [body] @param {RequestConfig} [config] */
  patch: (url, body, config) => unwrap(apiClient.patch(url, body, config)),
  /** @param {string} url @param {RequestConfig} [config] */
  delete: (url, config) => unwrap(apiClient.delete(url, config)),
};
