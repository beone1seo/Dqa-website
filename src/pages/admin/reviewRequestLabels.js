/**
 * Review requests ("طلبات المراجعة") on the Admin Dashboard: Arabic labels and chip tones of the
 * backend enums (backend: modules/reviews/review.constants.ts). The API also returns labels for
 * most values (statusLabel, kindLabel, ...); these lists are for filters, forms and fallbacks.
 */

export const REVIEW_STATUSES = [
  { value: 'submitted', label: 'تم الاستلام', tone: 'orange' },
  { value: 'under_review', label: 'قيد المراجعة', tone: 'navy' },
  { value: 'info_required', label: 'مطلوب استكمال مستندات أو بيانات', tone: 'danger' },
  { value: 'reviewed', label: 'تمت المراجعة', tone: 'navy' },
  { value: 'offer_sent', label: 'تم إرسال عرض السعر', tone: 'orange' },
  { value: 'accepted', label: 'وافق العميل على العرض', tone: 'success' },
  { value: 'rejected', label: 'رفض العميل العرض', tone: 'muted' },
  { value: 'completed', label: 'تم الانتهاء', tone: 'success' },
];

const STATUS_BY_VALUE = new Map(REVIEW_STATUSES.map((status) => [status.value, status]));
export const statusLabel = (value) => STATUS_BY_VALUE.get(value)?.label ?? value ?? '—';
export const statusTone = (value) => STATUS_BY_VALUE.get(value)?.tone ?? 'neutral';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'الأحدث تقديماً' },
  { value: 'oldest', label: 'الأطول انتظاراً' },
  { value: 'updated', label: 'آخر تحديث' },
];

export const ASSIGNED_OPTIONS = [
  { value: '', label: 'كل الطلبات' },
  { value: 'me', label: 'المسندة إليّ' },
  { value: 'unassigned', label: 'بدون مراجع' },
];

export const FILE_KINDS = [
  { value: 'review_report', label: 'تقرير المراجعة' },
  { value: 'final_deliverable', label: 'ملفات التسليم النهائية' },
  { value: 'quotation', label: 'عرض السعر' },
  { value: 'supporting_document', label: 'مستند داعم' },
  { value: 'other', label: 'ملف آخر' },
];

export const TRANSACTION_VOLUME_LABELS = {
  just_starting: 'لسه ببدأ',
  under_1m: 'أقل من مليون جنيه',
  from_1m_to_20m: 'من 1 إلى 20 مليون جنيه',
  over_20m: 'أكثر من 20 مليون جنيه',
};

export const DOCUMENT_STAGE_LABELS = {
  initial: 'مع الطلب',
  additional: 'مستند إضافي',
};

/** Conversation message kinds (customer-visible thread). */
export const MESSAGE_KINDS = {
  message: { label: 'رسالة', tone: 'neutral' },
  info_request: { label: 'طلب استكمال', tone: 'danger' },
  customer_reply: { label: 'رد العميل على طلب الاستكمال', tone: 'orange' },
  review_summary: { label: 'ملخص المراجعة', tone: 'navy' },
};

/** Offer chip tone by status (expired open offers are muted). */
export const offerTone = (offer) => (offer.expired ? 'muted' : { sent: 'orange', superseded: 'muted', accepted: 'success', rejected: 'danger' }[offer.status] ?? 'neutral');

export const ROLE_LABELS = { customer: 'العميل', admin: 'فريق دقة' };

/** Arabic description of one audit event (admin timeline). */
export function describeEvent(event) {
  const data = event.data ?? {};
  const file = data.fileName ? `"${data.fileName}"` : 'ملف';
  switch (event.type) {
    case 'created':
      return 'أرسل العميل الطلب';
    case 'documents_added':
      return data.documentCount ? `أضاف العميل ${Number(data.documentCount).toLocaleString('ar-EG')} مستند` : 'أضاف العميل مستندات';
    case 'status_changed':
      return `تغيرت الحالة من "${statusLabel(event.fromStatus)}" إلى "${statusLabel(event.toStatus)}"`;
    case 'customer_message':
      return 'أرسل العميل رسالة';
    case 'admin_message':
      return 'أُرسلت رسالة للعميل';
    case 'info_requested':
      return 'طُلب من العميل استكمال مستندات أو بيانات';
    case 'internal_note':
      return 'أُضيفت ملاحظة داخلية';
    case 'offer_sent':
      return data.offerVersion ? `أُرسل عرض السعر (الإصدار ${Number(data.offerVersion).toLocaleString('ar-EG')})` : 'أُرسل عرض السعر';
    case 'offer_accepted':
      return data.offerVersion ? `وافق العميل على عرض السعر (الإصدار ${Number(data.offerVersion).toLocaleString('ar-EG')})` : 'وافق العميل على عرض السعر';
    case 'offer_rejected':
      return data.offerVersion ? `رفض العميل عرض السعر (الإصدار ${Number(data.offerVersion).toLocaleString('ar-EG')})` : 'رفض العميل عرض السعر';
    case 'file_uploaded':
      return `رُفع الملف ${file}`;
    case 'file_updated':
      return `عُدّلت بيانات الملف ${file}`;
    case 'file_visibility_changed':
      return data.visible ? `أصبح الملف ${file} متاحاً للعميل` : `أُخفي الملف ${file} عن العميل`;
    case 'document_removed':
      return data.fileName ? `حذف العميل المستند ${file} من مستنداته (خارج مرحلة المراجعة)` : 'حذف العميل أحد مستندات الطلب من مستنداته';
    case 'assigned':
      return data.assignedTo ? `أُسند الطلب إلى ${data.assignedTo}` : 'أُلغي إسناد الطلب';
    default:
      return 'تحديث على الطلب';
  }
}

export const EVENT_ICONS = {
  created: 'note_add',
  documents_added: 'upload_file',
  status_changed: 'swap_horiz',
  customer_message: 'chat',
  admin_message: 'forum',
  info_requested: 'assignment_late',
  internal_note: 'lock',
  offer_sent: 'request_quote',
  offer_accepted: 'thumb_up',
  offer_rejected: 'thumb_down',
  file_uploaded: 'cloud_upload',
  file_updated: 'edit',
  file_visibility_changed: 'visibility',
  assigned: 'person_add',
  document_removed: 'folder_delete',
};

/** Egyptian number for display: +201012345678 / 01012345678 -> 0101 234 5678. */
export const displayPhone = (phone) => {
  const local = String(phone ?? '').replace(/^\+20/, '0');
  return local.length === 11 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : local;
};

/** 1234567 -> "1.2 MB" (Latin, as on the documents page). */
export function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const n = (value) => Number(value ?? 0).toLocaleString('ar-EG');

/** 12500 -> "12٬500 ج.م" */
export const money = (amount) =>
  amount === null || amount === undefined ? '—' : `${Number(amount).toLocaleString('ar-EG', { maximumFractionDigits: 2 })} ج.م`;

/** "منذ 3 أيام" style duration since an ISO date (coarse: minutes, hours, days). */
export function waitingFor(iso, now = Date.now()) {
  if (!iso) return '—';
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return minutes <= 1 ? 'أقل من دقيقة' : `${n(minutes)} دقيقة`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${n(hours)} ساعة`;
  return `${n(Math.round(hours / 24))} يوم`;
}

/** File name for saving: the given name with the real extension. */
export const fileNameOf = (item) => `${String(item.name ?? '').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'file'}.${item.extension}`;

/**
 * Opens a file Blob: in the tab opened synchronously by the click (preview) or as a download.
 * `fetchBlob` is the authenticated API call; no public or reusable file URL exists.
 */
export async function openBlob(fetchBlob, item, disposition) {
  const preview = disposition === 'inline' ? window.open('', '_blank') : null;
  try {
    const blob = await fetchBlob();
    const url = URL.createObjectURL(new Blob([blob], { type: item.mimeType }));
    if (preview) {
      preview.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileNameOf(item);
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    preview?.close();
    throw error;
  }
}

/**
 * Opens the browser's file chooser without rendering a raw <input> (the website's input standard
 * keeps raw form controls inside src/components/ui; a file chooser has no visible control).
 * @param {string} accept @param {(file: File) => void} onPick
 */
export function chooseFile(accept, onPick) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) onPick(file);
  });
  input.click();
}
