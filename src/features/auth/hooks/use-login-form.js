import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth-context.js';
import { loginSchema } from '../schemas.js';
import { useAuthForm } from './use-auth-form.js';

/** Login: email or Egyptian mobile number + password, plus guest access. */
export function useLoginForm() {
  const navigate = useNavigate();
  const { login, continueAsGuest } = useAuth();

  const authForm = useAuthForm({
    schema: loginSchema,
    defaultValues: { identifier: '', password: '' },
    apiFields: ['identifier', 'password'],
    onValid: async ({ identifier, password }) => {
      const outcome = await login(identifier, password);
      const needsVerification = outcome === 'verificationRequired';
      navigate(needsVerification ? '/verify-email' : '/', { replace: !needsVerification });
    },
  });

  const enterAsGuest = () => {
    continueAsGuest();
    navigate('/', { replace: true });
  };

  return { ...authForm, enterAsGuest };
}
