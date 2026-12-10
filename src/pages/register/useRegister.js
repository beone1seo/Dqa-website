import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { pagesApi } from '../../api/pages/index.js';
import { isApiClientError } from '../../api/client.js';
import { reloadLegalVersions, useLegalVersions } from '../../features/content-pages/content-pages-store.js';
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
 * the published documents (GET /api/pages/legal/versions, the documents this website displays),
 * which the backend checks against the versions in force.
 */
const toRegisterBody = (values, versions) => ({
  firstName: normalizeName(values.firstName),
  secondName: normalizeName(values.secondName),
  thirdName: normalizeName(values.thirdName),
  email: normalizeEmail(values.email),
  phone: values.phone.trim(),
  password: values.password,
  confirmPassword: values.confirmPassword,
  ...(values.annualTransactionVolume && { annualTransactionVolume: values.annualTransactionVolume }),
  legalConsent: { accepted: true, termsVersion: versions.terms, privacyVersion: versions.privacy },
});

/**
 * Registration feature logic: React Hook Form state, validation, submission through the auth
 * context (api/auth/register.js). On success the user continues to email verification.
 */
export function useRegister() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const legalVersions = useLegalVersions();

  const authForm = useAuthForm({
    schema: registerSchema,
    defaultValues: DEFAULT_VALUES,
    apiFields: Object.keys(DEFAULT_VALUES),
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    dependents: { password: ['confirmPassword'] },
    onValid: async (values) => {
      const versions = legalVersions.data ?? (await pagesApi.legalVersions());
      try {
        await register(toRegisterBody(values, versions));
      } catch (error) {
        // The documents were updated meanwhile: load the new versions (the user re-reads and accepts).
        if (isApiClientError(error) && error.fieldErrors?.legalConsent) void reloadLegalVersions();
        throw error;
      }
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
