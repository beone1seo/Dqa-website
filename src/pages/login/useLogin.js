import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { returnPathOf } from '../../routes/notificationDestinations.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { loginSchema } from '../../utils/auth-schemas.js';

/** Login: email or Egyptian mobile number + password, plus guest access. */
export function useLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, continueAsGuest } = useAuth();
  /** Page that sent the user here (e.g. a notification), reopened after signing in. */
  const returnTo = returnPathOf(location);

  const authForm = useAuthForm({
    schema: loginSchema,
    defaultValues: { identifier: '', password: '' },
    apiFields: ['identifier', 'password'],
    onValid: async ({ identifier, password }) => {
      const outcome = await login(identifier, password);
      const needsVerification = outcome === 'verificationRequired';
      // Admins land on the Admin Dashboard unless the login was asked for by another page.
      const destination = outcome === 'signedInAdmin' && returnTo === ROUTES.home ? ROUTES.admin : returnTo;
      navigate(needsVerification ? ROUTES.verifyEmail : destination, { replace: !needsVerification });
    },
  });

  const enterAsGuest = () => {
    continueAsGuest();
    navigate(ROUTES.home, { replace: true });
  };

  return { ...authForm, enterAsGuest };
}
