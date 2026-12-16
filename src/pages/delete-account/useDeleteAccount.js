import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { isApiClientError } from '../../api/index.js';
import { useAuth } from '../../context/auth/auth-context.js';
import { ROUTES } from '../../routes/routeConfig.js';

/** "حذف الحساب": the same deletion as the former popup (the signed-in account, POST /api/auth/delete-account). */
export function useDeleteAccount() {
  const { status, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      navigate(ROUTES.login, { replace: true });
    } catch (failure) {
      setError(isApiClientError(failure) && failure.kind === 'http' ? failure.message : 'تعذر حذف الحساب، تحقق من اتصالك وحاول مرة أخرى');
    } finally {
      setBusy(false);
    }
  };

  /** Leaves without deleting: back to the previous screen (a direct visit: the profile). */
  const cancel = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(ROUTES.profile, { replace: true });
  };

  return { signedIn: status === 'authenticated', busy, error, confirm: () => void confirm(), cancel };
}
