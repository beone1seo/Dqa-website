import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { legalConsentBody } from '../../content/legal/index.js';
import { useAuth } from '../../context/auth/auth-context.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { registerSchema } from '../../utils/auth-schemas.js';
import { normalizeEmail, normalizeName } from '../../utils/validation.js';

const DEFAULT_VALUES = {
  firstName: '',
  secondName: '',
  thirdName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  annualTransactionVolume: null,
  /** Unchecked by default: the user must accept the Terms of Use and Privacy Policy explicitly. */
  legalConsent: false,
};

/**
 * Registration form values -> API body (names and email normalized, optional volume omitted).
 * The form only submits once the consent box is checked; the body then carries the versions of
 * the documents this website displays, which the backend checks against the versions in force.
 */
const toRegisterBody = (values) => ({
  firstName: normalizeName(values.firstName),
  secondName: normalizeName(values.secondName),
  thirdName: normalizeName(values.thirdName),
  email: normalizeEmail(values.email),
  phone: values.phone.trim(),
  password: values.password,
  confirmPassword: values.confirmPassword,
  ...(values.annualTransactionVolume && { annualTransactionVolume: values.annualTransactionVolume }),
  legalConsent: legalConsentBody(),
});

/**
 * Registration feature logic: React Hook Form state, validation, submission through the auth
 * context (api/auth/register.js). On success the user continues to email verification.
 */
export function useRegister() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const authForm = useAuthForm({
    schema: registerSchema,
    defaultValues: DEFAULT_VALUES,
    apiFields: Object.keys(DEFAULT_VALUES),
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    dependents: { password: ['confirmPassword'] },
    onValid: async (values) => {
      await register(toRegisterBody(values));
      navigate(ROUTES.verifyEmail);
    },
  });

  const { control, setValue } = authForm.form;
  const password = useWatch({ control, name: 'password' });
  const volume = useWatch({ control, name: 'annualTransactionVolume' });

  return {
    ...authForm,
    password,
    volume,
    setVolume: (value) => setValue('annualTransactionVolume', value),
  };
}
