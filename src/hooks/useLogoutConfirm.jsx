import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { LogoutDialog } from '../components/shared/LogoutDialog.jsx';
import { useAuth } from '../context/auth/auth-context.js';
import { ROUTES } from '../routes/routeConfig.js';

export function useLogoutConfirm() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const askLogout = useCallback(() => setOpen(true), []);
  const confirm = async () => {
    setBusy(true);
    await logout();
    setBusy(false);
    setOpen(false);
    navigate(ROUTES.home, { replace: true });
  };

  return { askLogout, logoutDialog: <LogoutDialog open={open} busy={busy} onCancel={() => setOpen(false)} onConfirm={() => void confirm()} /> };
}
