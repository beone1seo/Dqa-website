/** Display helpers of the customer's request page (statuses and labels come from the backend). */

/** "15,000 جنيه" */
export const money = (amount) => `${Number(amount).toLocaleString('en-US', { maximumFractionDigits: 2 })} جنيه`;

const TEXTS = {
  created: () => 'تم إرسال الطلب',
  documents_added: ({ data }) => (data.documentCount ? `تمت إضافة ${data.documentCount === 1 ? 'مستند' : `${data.documentCount} مستندات`}` : 'تمت إضافة مستندات'),
  status_changed: (event) => (event.toStatusLabel ? `الحالة: ${event.toStatusLabel}` : 'تم تحديث حالة الطلب'),
  customer_message: () => 'أرسلت رداً',
  admin_message: () => 'رسالة من فريق دقة',
  info_requested: () => 'طلب فريق دقة استكمال مستندات أو بيانات',
  offer_sent: () => 'تم إرسال عرض السعر',
  offer_accepted: () => 'وافقت على عرض السعر',
  offer_rejected: () => 'رفضت عرض السعر',
  document_removed: ({ data }) => (data.fileName ? `حذفت المستند "${data.fileName}" من مستنداتك` : 'حذفت أحد مستندات الطلب'),
  file_visibility_changed: ({ data }) => (data.fileName ? `ملف جديد متاح: ${data.fileName}` : 'ملف جديد متاح'),
};

/** Wording of one timeline entry. Keep in sync with DQA mobile: features/reviews/reviews-meta.ts. */
export const timelineText = (event) => TEXTS[event.type]?.(event) ?? event.toStatusLabel ?? 'تحديث على الطلب';
