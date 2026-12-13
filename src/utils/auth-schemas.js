import { z } from 'zod';

import { confirmPasswordError, emailError, identifierError, legalConsentError, nameError, passwordError, phoneError } from './validation.js';

/**
 * Zod schemas of the auth forms. Messages come from the shared rule functions in validation.js,
 * so every form reports exactly the same Arabic messages, in the same priority, as before; the
 * rules stay the single source of truth (and mirror the backend).
 *
 * `rules` maps each field to a check over all form values (cross-field checks such as password
 * confirmation included) that returns an error message or null.
 */
export function ruleSchema(shape, rules) {
  return z.object(shape).superRefine((values, ctx) => {
    for (const [field, rule] of Object.entries(rules)) {
      const message = rule(values);
      if (message) ctx.addIssue({ code: 'custom', path: [field], message });
    }
  });
}

const text = z.string();

export const loginSchema = ruleSchema(
  { identifier: text, password: text },
  {
    identifier: (v) => identifierError(v.identifier),
    // Login only requires a password; the policy applies when one is created.
    password: (v) => (v.password ? null : 'كلمة المرور مطلوبة'),
  },
);

export const registerSchema = ruleSchema(
  {
    firstName: text,
    secondName: text,
    thirdName: text,
    phone: text,
    email: text,
    password: text,
    confirmPassword: text,
    annualTransactionVolume: z.string().nullable(),
    legalConsent: z.boolean(),
  },
  {
    firstName: (v) => nameError(v.firstName),
    secondName: (v) => nameError(v.secondName),
    thirdName: (v) => nameError(v.thirdName),
    phone: (v) => phoneError(v.phone),
    email: (v) => emailError(v.email),
    password: (v) => passwordError(v.password),
    confirmPassword: (v) => confirmPasswordError(v.password, v.confirmPassword),
    legalConsent: (v) => legalConsentError(v.legalConsent),
  },
);

export const forgotPasswordSchema = ruleSchema({ email: text }, { email: (v) => emailError(v.email) });

export const resetPasswordSchema = ruleSchema(
  { newPassword: text, confirmNewPassword: text },
  {
    newPassword: (v) => passwordError(v.newPassword),
    confirmNewPassword: (v) => confirmPasswordError(v.newPassword, v.confirmNewPassword),
  },
);
