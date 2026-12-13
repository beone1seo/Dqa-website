import { z } from 'zod';

import { ruleSchema } from './auth-schemas.js';
import { phoneError } from './validation.js';

/** Details of a booking, mirroring the backend (modules/reviews/reviews.validation.ts), which checks again. */

export const BOOKING_NOTES_MAX = 2000;

const text = z.string();
const required = (value, message) => (value.trim().length >= 2 ? null : message);

const RULES = {
  fullName: (v) => required(v.fullName, 'الاسم مطلوب'),
  phone: (v) => phoneError(v.phone),
  companyRole: (v) => (v.companyRole ? null : 'اختر صفتك في الشركة'),
  governorate: (v) => required(v.governorate, 'المحافظة مطلوبة'),
};

export const bookingSchema = ruleSchema(
  { fullName: text, phone: text, companyRole: text, governorate: text, companyName: text, description: text },
  {
    ...RULES,
    description: (v) => (v.description.length > BOOKING_NOTES_MAX ? `الحد الأقصى ${BOOKING_NOTES_MAX} حرف` : null),
  },
);

/** Every required detail is already known: the customer only chooses how to be contacted. */
export const hasBookingDetails = (details) => {
  const { fullName, phone, companyRole, governorate } = details ?? {};
  const known = { fullName: fullName ?? '', phone: phone ?? '', companyRole: companyRole ?? '', governorate: governorate ?? '' };
  return Object.values(RULES).every((rule) => rule(known) === null);
};
