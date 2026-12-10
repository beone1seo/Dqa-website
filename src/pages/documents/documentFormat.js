/** Display helpers of the customer documents pages (labels mirror the backend's categories). */

export const DOCUMENT_CATEGORIES = Object.freeze([
  { value: 'tax', label: 'مستندات ضريبية' },
  { value: 'legal', label: 'مستندات قانونية' },
  { value: 'identity', label: 'هوية وتأسيس' },
]);

export const categoryLabel = (value) => DOCUMENT_CATEGORIES.find((c) => c.value === value)?.label ?? value;

/** "1.2 MB", "840 KB" (Latin digits, as in the design). */
export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
  return `${Math.max(1, Math.round(value / 1024))} KB`;
}

const DATE = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric' });

/** "12 مارس 2026". */
export const formatDate = (iso) => (iso ? DATE.format(new Date(iso)) : '');

/** Icon and tone of a document tile: PDFs orange, images navy (as in the design). */
export const fileVisual = (doc) =>
  doc.extension === 'pdf' ? { icon: 'picture_as_pdf', tone: 'orange' } : { icon: 'image', tone: 'navy' };

/** A safe download name built from the document's display name. */
export const downloadName = (doc) => `${doc.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'document'}.${doc.extension}`;
