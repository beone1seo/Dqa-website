import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { isApiClientError } from '../api/index.js';
import { DeleteAccountDialog } from '../components/shared/DeleteAccountDialog.jsx';
import { useAuth } from '../context/auth/auth-context.js';
import { ROUTES } from '../routes/routeConfig.js';

/**
 * Account deletion with confirmation, for every "حذف الحساب" of the website: call `askDeleteAccount`
 * from the button and render `deleteAccountDialog` once. Confirming deletes the account on the server
 * and opens Login (as in the design); a refusal keeps the dialog open with the reason.
 */
export function useDeleteAccountConfirm() {
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const askDeleteAccount = useCallback(() => {
    setError(null);
    setOpen(true);
  }, []);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      setOpen(false);
      navigate(ROUTES.login, { replace: true });
    } catch (failure) {
      setError(isApiClientError(failure) && failure.kind === 'http' ? failure.message : 'تعذر حذف الحساب، تحقق من اتصالك وحاول مرة أخرى');
    } finally {
      setBusy(false);
    }
  };

  return {
    askDeleteAccount,
    deleteAccountDialog: <DeleteAccountDialog open={open} busy={busy} error={error} onCancel={() => setOpen(false)} onConfirm={() => void confirm()} />,
  };
}
