import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { forgotPasswordSchema } from '../../utils/auth-schemas.js';

/**
 * Forgot password: request a recovery code by email (API call through the auth context). Opened
 * from "تغيير كلمة المرور" while signed in, it is for that account's own email.
 */
export function useForgotPassword() {
  const navigate = useNavigate();
  const { status, user, startRecovery } = useAuth();
  const accountEmail = status === 'authenticated' ? user.email : null;

  const authForm = useAuthForm({
    schema: forgotPasswordSchema,
    defaultValues: { email: accountEmail ?? '' },
    apiFields: ['email'],
    onValid: async ({ email }) => {
      await startRecovery(email);
      navigate(ROUTES.verifyResetOtp);
    },
  });

  return { ...authForm, signedIn: accountEmail !== null };
}
