import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { Icon } from '../design-system/Icon.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import { AdminSidebar } from './AdminSidebar.jsx';

/**
 * Admin Dashboard frame: persistent sidebar on the right with every Dashboard page (a drawer
 * below 1024px), top bar with the signed-in admin and "اتجه للموقع" (back to the public website,
 * still signed in). Same tokens and fonts as the public website.
 */
export function AdminLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the drawer on navigation and with Escape.
  useEffect(() => {
    const timer = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    document.title = title ? `${title} | لوحة تحكم دقة` : 'لوحة تحكم دقة';
  }, [title]);

  const signOut = () => void logout().then(() => navigate(ROUTES.home, { replace: true }));

  return (
    <div className="adm" dir="rtl" lang="ar">
      <a title="الانتقال مباشرة إلى محتوى لوحة التحكم" className="skip-link" href="#adm-main">
        تخطي إلى المحتوى
      </a>
      <AdminSidebar id="adm-sidebar" open={menuOpen} onSignOut={signOut} />
      {menuOpen ? <button type="button" className="adm-scrim" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} /> : null}

      <div className="adm-body">
        <header className="adm-topbar">
          <div className="adm-topbar__main">
            <button type="button" className="adm-icon-btn adm-topbar__menu" aria-label="فتح قائمة لوحة التحكم" aria-expanded={menuOpen} aria-controls="adm-sidebar" onClick={() => setMenuOpen(true)}>
              <Icon name="menu" size={22} />
            </button>
            <div className="adm-topbar__titles">
              <h1 className="adm-topbar__title">{title}</h1>
              {subtitle ? <p className="adm-topbar__subtitle">{subtitle}</p> : null}
            </div>
            <Link title="فتح موقع دقة العام" to={ROUTES.home} className="adm-btn adm-btn--secondary adm-topbar__site">
              <Icon name="language" size={18} />
              <span className="adm-topbar__site-label">اتجه للموقع</span>
            </Link>
            <span className="adm-topbar__user" title={user?.email}>
              <Icon name="person" size={18} />
              {user?.firstName}
            </span>
          </div>
          {actions ? <div className="adm-topbar__actions">{actions}</div> : null}
        </header>
        <main id="adm-main" className="adm-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
