import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { Icon } from '../design-system/Icon.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import { AdminSidebar } from './AdminSidebar.jsx';

/** Pages where the public website frame is replaced by something else (auth forms, the Dashboard). */
const isOutsidePublicSite = (pathname) => pathname === ROUTES.admin || pathname.startsWith(`${ROUTES.admin}/`);

/**
 * Dashboard navigation for a signed-in admin browsing the public website. The website stays the
 * main page; the Dashboard sidebar (every Dashboard page, "اتجه للموقع", sign out) is:
 *  - 1024px and up: a persistent panel on the right, the page shifted to make room for it;
 *  - below: a floating "لوحة التحكم" button that opens the same sidebar as a side drawer.
 * The Dashboard pages render their own sidebar (AdminLayout), so the dock steps aside there.
 * Routes and guards are unchanged: every Dashboard page is still AdminOnly.
 */
export function AdminDock() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = status === 'authenticated' && user?.role === 'admin';
  const active = isAdmin && !isOutsidePublicSite(location.pathname);

  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  // Reserve the panel's width on large screens (styles/navigation.css).
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('has-admin-dock', active);
    return () => root.classList.remove('has-admin-dock');
  }, [active]);

  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!active) return null;

  const signOut = () => {
    setOpen(false);
    void logout().then(() => navigate(ROUTES.home, { replace: true }));
  };

  return (
    <div className="adm adm-dock" dir="rtl" lang="ar">
      <AdminSidebar id="adm-dock-sidebar" open={open} onSignOut={signOut} onNavigate={close} />
      {open ? <button type="button" className="adm-scrim" aria-label="إغلاق قائمة لوحة التحكم" onClick={close} /> : null}
      <button
        type="button"
        className="adm-dock__toggle"
        aria-label="قائمة لوحة التحكم"
        aria-expanded={open}
        aria-controls="adm-dock-sidebar"
        onClick={() => setOpen((value) => !value)}>
        <Icon name="dashboard" size={22} />
        <span className="adm-dock__toggle-label">لوحة التحكم</span>
      </button>
    </div>
  );
}
