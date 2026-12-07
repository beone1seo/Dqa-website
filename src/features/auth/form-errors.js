import { isApiClientError } from '../../api/index.js';

/** Splits an API error into per-field messages and a form-level message (already Arabic). */
export function splitApiError(error, fields) {
  if (!isApiClientError(error)) return { fieldErrors: {}, formError: 'حدث خطأ غير متوقع، حاول مرة أخرى' };
  const fieldErrors = {};
  for (const field of fields) if (error.fieldErrors[field]) fieldErrors[field] = error.fieldErrors[field];
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  return { fieldErrors, formError: hasFieldErrors && error.status === 422 ? null : error.message };
}

/**
 * Shows an API error on a React Hook Form form: field messages under their inputs, the rest as
 * the form-level message (`errors.root.server`, typed with the API error code when there is one).
 */
export function applyApiError(error, fields, setError) {
  const { fieldErrors, formError } = splitApiError(error, fields);
  for (const [field, message] of Object.entries(fieldErrors)) setError(field, { type: 'server', message });
  if (formError) setError('root.server', { type: (isApiClientError(error) && error.code) || 'server', message: formError });
}

export function retryAfterSeconds(error) {
  if (!isApiClientError(error) || error.status !== 429) return null;
  const value = error.details?.retryAfterSeconds;
  return typeof value === 'number' ? value : null;
}
