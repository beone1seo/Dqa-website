/** Labels of the contact inbox (backend: modules/contact/contact.constants.ts). */

export const CONTACT_STATUSES = [
  { value: 'new', label: 'جديدة', tone: 'orange' },
  { value: 'in_progress', label: 'قيد المتابعة', tone: 'navy' },
  { value: 'replied', label: 'تم الرد', tone: 'success' },
];

export const contactStatusTone = (value) => CONTACT_STATUSES.find((status) => status.value === value)?.tone ?? 'neutral';

/**
 * Where a reply can send the customer. `service`: 'required' / 'optional' service choice;
 * `request`: one of the customer's review requests; `appOnly`: the screen exists in the app only.
 */
export const REPLY_DESTINATIONS = [
  { value: 'documents-upload', label: 'صفحة رفع المستندات' },
  { value: 'service', label: 'صفحة خدمة محددة', service: 'required' },
  { value: 'contact', label: 'نموذج طلب خدمة', service: 'optional' },
  { value: 'complete-profile', label: 'نموذج استكمال بيانات المنشأة' },
  { value: 'health-check', label: 'نموذج الفحص السريع' },
  { value: 'review-form', label: 'نموذج طلب مراجعة المستندات (التطبيق)', service: 'optional', appOnly: true },
  { value: 'review-request', label: 'طلب مراجعة محدد للعميل (التطبيق)', request: true, appOnly: true },
];
