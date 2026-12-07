import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth-context.js';
import { forgotPasswordSchema } from '../schemas.js';
import { useAuthForm } from './use-auth-form.js';

/** Forgot password: request a recovery code by email. */
export function useForgotPasswordForm() {
  const navigate = useNavigate();
  const { startRecovery } = useAuth();

  return useAuthForm({
    schema: forgotPasswordSchema,
    defaultValues: { email: '' },
    apiFields: ['email'],
    onValid: async ({ email }) => {
      await startRecovery(email);
      navigate('/verify-reset-otp');
    },
  });
}
