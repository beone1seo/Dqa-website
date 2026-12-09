import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { Icon } from '../design-system/Icon.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import { HomeLogo } from '../pages/home/components/HomeBits.jsx';

const NAV = [
  { to: ROUTES.admin, label: 'نظرة عامة', icon: 'home', end: true },
  { to: ROUTES.adminServices, label: 'إدارة الخدمات', icon: 'account_tree' },
  { to: ROUTES.adminHealthCheck, label: 'الفحص السريع', icon: 'fact_check' },
  { to: ROUTES.adminUsers, label: 'المستخدمون', icon: 'group' },
];

/**
 * Admin Dashboard frame: sidebar navigation (a drawer below 1024px), top bar with the signed-in
 * admin, a link back to the website and sign out. Same tokens and fonts as the public website.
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
      <a className="skip-link" href="#adm-main">
        تخطي إلى المحتوى
      </a>
      <aside className={`adm-sidebar${menuOpen ? ' is-open' : ''}`} aria-label="قائمة لوحة التحكم">
        <div className="adm-sidebar__brand">
          <HomeLogo tone="light" size={30} />
          <span className="adm-sidebar__caption">لوحة التحكم</span>
        </div>
        <nav className="adm-nav">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `adm-nav__link${isActive ? ' is-active' : ''}`}>
              <Icon name={item.icon} size={20} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="adm-sidebar__foot">
          <Link to={ROUTES.home} className="adm-nav__link">
            <Icon name="open_in_new" size={20} />
            عرض الموقع
          </Link>
          <button type="button" className="adm-nav__link" onClick={signOut}>
            <Icon name="logout" size={20} />
            تسجيل الخروج
          </button>
        </div>
      </aside>
      {menuOpen ? <button type="button" className="adm-scrim" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} /> : null}

      <div className="adm-body">
        <header className="adm-topbar">
          <button type="button" className="adm-icon-btn adm-topbar__menu" aria-label="فتح القائمة" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <div className="adm-topbar__titles">
            <h1 className="adm-topbar__title">{title}</h1>
            {subtitle ? <p className="adm-topbar__subtitle">{subtitle}</p> : null}
          </div>
          <div className="adm-topbar__actions">
            {actions}
            <span className="adm-topbar__user" title={user?.email}>
              <Icon name="person" size={18} />
              {user?.firstName}
            </span>
          </div>
        </header>
        <main id="adm-main" className="adm-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
