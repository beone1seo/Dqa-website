import { z } from 'zod';

import { ruleSchema } from './auth-schemas.js';
import { confirmPasswordError, nameError, passwordError, phoneError, toAsciiDigits } from './validation.js';

/**
 * Profile forms: option lists and Zod schemas, mirroring the backend (modules/profile and the shared
 * lists of modules/reviews/review.constants.ts). The server validates everything again.
 * Keep in sync with DQA mobile: src/features/profile/profile-fields.ts.
 */

export const ACCOUNT_TYPES = [
  { value: 'company', label: 'شركة / مؤسسة', icon: 'business' },
  { value: 'individual', label: 'فرد / نشاط مهني', icon: 'person' },
];

/** "صفتك في الشركة" */
export const COMPANY_ROLES = [
  { value: 'owner', label: 'صاحب الشركة / الشريك المدير' },
  { value: 'finance', label: 'مدير مالي / محاسب الشركة' },
  { value: 'admin_hr', label: 'مدير إداري / موارد بشرية' },
  { value: 'entrepreneur', label: 'رائد أعمال (تأسيس جديد)' },
];

/** "الكيان القانوني الحالي" */
export const LEGAL_ENTITIES = [
  { value: 'not_established', label: 'لسه مأسستش' },
  { value: 'sole_professional', label: 'منشأة فردية / نشاط مهني' },
  { value: 'llc', label: 'شركة ذات مسؤولية محدودة (ذ.م.م) / شخص واحد' },
  { value: 'jsc', label: 'شركة مساهمة مصرية (ش.م.م)' },
  { value: 'partnership', label: 'شركة أشخاص (تضامن / توصية)' },
];

/** "الوضع المحاسبي الحالي" */
export const ACCOUNTING_STATUSES = [
  { value: 'no_accountant', label: 'لا يوجد محاسب حالياً (تأسيس جديد)' },
  { value: 'internal_accountant', label: 'يوجد محاسب داخلي وأحتاج مراجعة واعتماد' },
  { value: 'change_auditor', label: 'أرغب في تغيير المحاسب القانوني الحالي' },
];

export const PROFILE_LIMITS = { companyName: 120, headquarters: 160, taxOffice: 120 };

/** A business that is not established yet has no trade name or tax registration number. */
const isEstablished = (values) => values.legalEntity !== 'not_established';
const digitsOf = (value) => toAsciiDigits(value).replace(/[\s-]/g, '');

/** Control and bidi-override characters, refused by the backend too. */
const hasControlChars = (value) =>
  [...value].some((ch) => {
    const code = ch.codePointAt(0);
    return code < 0x20 || code === 0x7f || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
  });

function lineError(raw, { max, required }) {
  const value = raw.trim();
  if (!value) return required ? 'هذا الحقل مطلوب' : null;
  if (value.length < 2) return 'يجب ألا يقل عن حرفين';
  if (value.length > max) return `يجب ألا يزيد عن ${max} حرفاً`;
  return hasControlChars(value) ? 'يحتوي على رموز غير مسموح بها' : null;
}

function taxNumberError(raw, required) {
  if (!raw.trim()) return required ? 'رقم التسجيل الضريبي مطلوب' : null;
  return /^\d{9}$/.test(digitsOf(raw)) ? null : 'رقم التسجيل الضريبي يجب أن يتكون من 9 أرقام';
}

function commercialRegisterError(raw) {
  if (!raw.trim()) return null;
  return /^\d{1,20}$/.test(digitsOf(raw)) ? null : 'رقم السجل التجاري يجب أن يتكون من أرقام فقط (بحد أقصى 20 رقماً)';
}

const text = z.string();

/** "تعديل البيانات الشخصية". The email is shown but not editable (verified sign-in address). */
export const personalDataSchema = ruleSchema(
  { firstName: text, secondName: text, thirdName: text, phone: text },
  {
    firstName: (v) => nameError(v.firstName),
    secondName: (v) => nameError(v.secondName),
    thirdName: (v) => nameError(v.thirdName),
    phone: (v) => phoneError(v.phone),
  },
);

/** "استكمال البيانات": '' = nothing chosen / typed. */
export const establishmentSchema = ruleSchema(
  {
    accountType: text,
    companyRole: text,
    companyName: text,
    legalEntity: text,
    taxRegistrationNumber: text,
    commercialRegisterNumber: text,
    taxOffice: text,
    headquarters: text,
    additionalPhone: text,
    annualTransactionVolume: text,
    accountingStatus: text,
  },
  {
    accountType: (v) => (v.accountType ? null : 'اختر نوع الحساب'),
    companyRole: (v) => (v.companyRole ? null : 'اختر صفتك في الشركة'),
    companyName: (v) => lineError(v.companyName, { max: PROFILE_LIMITS.companyName, required: isEstablished(v) }),
    taxRegistrationNumber: (v) => taxNumberError(v.taxRegistrationNumber, isEstablished(v)),
    commercialRegisterNumber: (v) => commercialRegisterError(v.commercialRegisterNumber),
    taxOffice: (v) => lineError(v.taxOffice, { max: PROFILE_LIMITS.taxOffice, required: false }),
    headquarters: (v) => lineError(v.headquarters, { max: PROFILE_LIMITS.headquarters, required: true }),
    additionalPhone: (v) => (v.additionalPhone.trim() ? phoneError(v.additionalPhone) : null),
  },
);

export const changePasswordSchema = ruleSchema(
  { currentPassword: text, newPassword: text, confirmNewPassword: text },
  {
    currentPassword: (v) => (v.currentPassword ? null : 'كلمة المرور الحالية مطلوبة'),
    newPassword: (v) =>
      passwordError(v.newPassword) ?? (v.newPassword === v.currentPassword ? 'كلمة المرور الجديدة يجب أن تختلف عن الحالية' : null),
    confirmNewPassword: (v) => confirmPasswordError(v.newPassword, v.confirmNewPassword),
  },
);

// ---------------------------------------------------------------- display

/** +201012345678 -> 01012345678 (as typed in Egypt). */
export const localPhone = (phone) => String(phone ?? '').replace(/^\+20/, '0');

export const fullNameOf = (user) => [user?.firstName, user?.secondName, user?.thirdName].filter(Boolean).join(' ');

export const labelOf = (options, value) => options.find((option) => option.value === value)?.label ?? value ?? '';
