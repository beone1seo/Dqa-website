/** Formatting helpers of the Admin Dashboard. */

/** Readable Arabic date (and time). */
export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  }).format(date);
}

/** Field errors of an ApiClientError, flattened to the form's field names. */
export function apiFieldErrors(error) {
  return error?.fieldErrors ?? {};
}
