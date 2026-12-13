import { z } from 'zod';

import { ruleSchema } from './auth-schemas.js';
import { emailError, phoneError } from './validation.js';

/** Contact form rules, mirroring the backend (modules/contact/contact.validation.ts), which checks again. */

export const CONTACT_MESSAGE_MAX = 3000;

/** Full name in one field: letters, spaces, apostrophes, dots and dashes. */
export function fullNameError(value) {
  const name = value.trim();
  if (!name) return 'الاسم مطلوب';
  if (name.length > 100) return 'الاسم يجب ألا يزيد عن 100 حرف';
  return /^[\p{L}\p{M} '’.-]+$/u.test(name) && (name.match(/\p{L}/gu)?.length ?? 0) >= 2 ? null : 'يرجى إدخال اسم صحيح (حروف فقط)';
}

export function messageError(value, min, label) {
  const length = value.trim().length;
  if (length < min) return min > 2 ? `${label} (${min} أحرف على الأقل)` : label;
  return length > CONTACT_MESSAGE_MAX ? `الحد الأقصى ${CONTACT_MESSAGE_MAX} حرف` : null;
}

const text = z.string();

/** `request`: what the customer asks for, "service:<id>" or "topic:<subject>". */
export const contactSchema = ruleSchema(
  { name: text, phone: text, email: text, request: text, message: text },
  {
    name: (v) => fullNameError(v.name),
    phone: (v) => phoneError(v.phone),
    email: (v) => (v.email.trim() ? emailError(v.email) : null),
    request: (v) => (v.request ? null : 'اختر نوع الخدمة المطلوبة'),
    message: (v) => messageError(v.message, 5, 'اكتب تفاصيل استفسارك'),
  },
);

export const replySchema = ruleSchema({ body: text }, { body: (v) => messageError(v.body, 2, 'اكتب رسالتك') });
