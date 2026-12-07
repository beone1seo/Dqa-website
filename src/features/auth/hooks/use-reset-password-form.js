import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth-context.js';
import { resetPasswordSchema } from '../schemas.js';
import { useAuthForm } from './use-auth-form.js';

/**
 * New password (after a verified recovery code). `expired` is true once the server rejected the
 * reset authorization; the form is then locked and the user can request a new code.
 */
export function useResetPasswordForm() {
  const navigate = useNavigate();
  const { recovery, resetPassword } = useAuth();

  const authForm = useAuthForm({
    schema: resetPasswordSchema,
    defaultValues: { newPassword: '', confirmNewPassword: '' },
    apiFields: ['newPassword', 'confirmNewPassword'],
    dependents: { newPassword: ['confirmNewPassword'] },
    onValid: async ({ newPassword, confirmNewPassword }) => {
      await resetPassword(newPassword, confirmNewPassword);
      navigate('/reset-success', { replace: true });
    },
  });

  const newPassword = useWatch({ control: authForm.form.control, name: 'newPassword' });
  const expired = authForm.formErrorCode === 'RESET_TOKEN_INVALID';

  return {
    ...authForm,
    recovery,
    newPassword,
    expired,
    requestNewCode: () => navigate('/forgot-password', { replace: true }),
  };
}
