import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { BrandLockup } from '../components/shared/BrandLockup.jsx';
import { LegalLinks } from '../components/shared/LegalLinks.jsx';
import { SideDrawer } from '../components/shared/SideDrawer.jsx';
import { NotificationBell } from '../components/notifications/NotificationBell.jsx';
import { useAuth } from '../context/auth/auth-context.js';
import { PageSeoContent } from '../features/seo/SeoManager.jsx';
import { Icon } from '../design-system/Icon.jsx';
import { ROUTES } from '../routes/routeConfig.js';

/** Pages of the website navigation (the current one is marked as selected). */
const NAV = [
  { to: ROUTES.home, label: 'الرئيسية', end: true },
  { to: ROUTES.services, label: 'جميع الخدمات' },
  { to: ROUTES.healthCheck, label: 'الفحص السريع' },
];

/** Home contact section (the existing way to reach the office). */
const CONTACT = { pathname: ROUTES.home, hash: '#contact' };

/**
 * Public website frame (header + dark footer) of the content pages, e.g. the legal documents
 * (design references ش / سس) and the services / quick check pages. The navigation only lists
 * pages that exist on the website today; the current page is marked as selected. `actions` fills
 * the header's end side (e.g. a back button). Below 860px the DQA logo is centred, the menu
 * button sits on its left and opens the navigation in a side drawer.
 */
export function SiteLayout({ children, actions }) {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const signedIn = status === 'authenticated';
  const isAdmin = signedIn && user?.role === 'admin';

  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  // A link inside the drawer navigated: close it.
  useEffect(() => {
    const timer = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  const signOut = () => {
    setMenuOpen(false);
    void logout().then(() => navigate(ROUTES.home, { replace: true }));
  };

  const navClass = (base) => ({ isActive }) => `${base}${isActive ? ' is-active' : ''}`;

  return (
    <div className="site" dir="rtl" lang="ar">
      <a className="skip-link" href="#site-main">
        تخطي إلى المحتوى
      </a>
      <header className="site-header">
        <div className="site-header__bar">
          <Link to={ROUTES.home} className="site-header__brand" aria-label="دقة - الصفحة الرئيسية">
            <BrandLockup />
          </Link>
          <nav className="site-nav" aria-label="التنقل الرئيسي">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass('site-nav__link')}>
                {item.label}
              </NavLink>
            ))}
            {isAdmin ? (
              <NavLink to={ROUTES.admin} className={navClass('site-nav__link')}>
                لوحة التحكم
              </NavLink>
            ) : null}
          </nav>
          <div className="site-header__actions">
            {!signedIn && (
              <Link to={ROUTES.login} className="site-header__login">
                تسجيل الدخول
              </Link>
            )}
            <NotificationBell className="ntf-bell--site" />
            {actions}
          </div>
          <button
            type="button"
            className="site-header__menu"
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
            aria-controls="site-drawer"
            onClick={() => setMenuOpen((open) => !open)}>
            <Icon name="menu" size={22} />
          </button>
        </div>
      </header>

      <SideDrawer id="site-drawer" open={menuOpen} onClose={closeMenu} label="القائمة">
        <nav className="side-drawer__nav" aria-label="قائمة الجوال">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass('side-drawer__link')} onClick={closeMenu}>
              {item.label}
            </NavLink>
          ))}
          <Link to={CONTACT} className="side-drawer__link" onClick={closeMenu}>
            تواصل معنا
          </Link>
          {signedIn ? (
            <NavLink to={ROUTES.notifications} className={navClass('side-drawer__link')} onClick={closeMenu}>
              الإشعارات
            </NavLink>
          ) : null}
        </nav>
        <div className="side-drawer__actions">
          {isAdmin ? (
            <Link to={ROUTES.admin} className="site-button site-button--primary" onClick={closeMenu}>
              <Icon name="settings" size={18} />
              لوحة التحكم
            </Link>
          ) : null}
          {signedIn ? (
            <button type="button" className="site-button site-button--soft" onClick={signOut}>
              تسجيل الخروج
            </button>
          ) : (
            <Link to={ROUTES.login} className="site-button site-button--soft" onClick={closeMenu}>
              تسجيل الدخول
            </Link>
          )}
        </div>
      </SideDrawer>

      <main id="site-main" className="site-main" tabIndex={-1}>
        {children}
        <PageSeoContent />
      </main>

      <footer className="site-footer">
        <div className="site-footer__bar">
          <span>© {new Date().getFullYear()} مكتب دقة للحلول المالية والمراجعة. جميع الحقوق محفوظة.</span>
          <LegalLinks className="legal-links--inverse" />
        </div>
      </footer>
    </div>
  );
}
