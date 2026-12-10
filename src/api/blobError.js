import { ApiClientError, isApiClientError } from './client.js';

/**
 * With `responseType: 'blob'` an error body arrives as a Blob: read its JSON envelope so the page
 * shows the backend's Arabic message (e.g. "المستند غير موجود") instead of a generic one.
 * @param {unknown} error
 */
export async function blobErrorToApiError(error) {
  if (!isApiClientError(error) || !(error.details instanceof Blob)) return error;
  try {
    const body = JSON.parse(await error.details.text());
    if (body && body.success === false && typeof body.message === 'string') {
      return new ApiClientError(body.message, error.kind, error.status, { code: body.code ?? null, fieldErrors: body.errors ?? {} });
    }
  } catch {
    /* not JSON: keep the generic error */
  }
  return error;
}
