import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { resetPasswordSchema } from '../../utils/auth-schemas.js';

/**
 * New password (after a verified recovery code). `expired` is true once the server rejected the
 * reset authorization; the form is then locked and the user can request a new code.
 */
export function useResetPassword() {
  const navigate = useNavigate();
  const { status, recovery, resetPassword } = useAuth();

  const authForm = useAuthForm({
    schema: resetPasswordSchema,
    defaultValues: { newPassword: '', confirmNewPassword: '' },
    apiFields: ['newPassword', 'confirmNewPassword'],
    dependents: { newPassword: ['confirmNewPassword'] },
    onValid: async ({ newPassword, confirmNewPassword }) => {
      await resetPassword(newPassword, confirmNewPassword);
      navigate(ROUTES.resetSuccess, { replace: true });
    },
  });

  const newPassword = useWatch({ control: authForm.form.control, name: 'newPassword' });
  const expired = authForm.formErrorCode === 'RESET_TOKEN_INVALID';

  return {
    ...authForm,
    signedIn: status === 'authenticated',
    recovery,
    newPassword,
    expired,
    requestNewCode: () => navigate(ROUTES.forgotPassword, { replace: true }),
  };
}
