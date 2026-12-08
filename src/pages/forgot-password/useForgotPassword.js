import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { forgotPasswordSchema } from '../../utils/auth-schemas.js';

/** Forgot password: request a recovery code by email (API call through the auth context). */
export function useForgotPassword() {
  const navigate = useNavigate();
  const { startRecovery } = useAuth();

  return useAuthForm({
    schema: forgotPasswordSchema,
    defaultValues: { email: '' },
    apiFields: ['email'],
    onValid: async ({ email }) => {
      await startRecovery(email);
      navigate(ROUTES.verifyResetOtp);
    },
  });
}
