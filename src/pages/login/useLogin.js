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
      // Everyone (admins included) returns to the page that asked for the login, or the public
      // website; admins get the Dashboard sidebar next to it (layouts/AdminDock.jsx).
      navigate(needsVerification ? ROUTES.verifyEmail : returnTo, { replace: !needsVerification });
    },
  });

  const enterAsGuest = () => {
    continueAsGuest();
    navigate(ROUTES.home, { replace: true });
  };

  return { ...authForm, enterAsGuest };
}
