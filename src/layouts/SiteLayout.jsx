import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { AccountMenu } from '../components/shared/AccountMenu.jsx';
import { LegalLinks } from '../components/shared/LegalLinks.jsx';
import { SideDrawer } from '../components/shared/SideDrawer.jsx';
import { NotificationBell } from '../components/notifications/NotificationBell.jsx';
import { useAuth } from '../context/auth/auth-context.js';
import { PageSeoContent } from '../features/seo/SeoManager.jsx';
import { Icon } from '../design-system/Icon.jsx';
import { HomeLogo } from '../pages/home/components/HomeBits.jsx';
import { ROUTES } from '../routes/routeConfig.js';

/** Home contact section (the existing way to reach the office and book a consultation). */
const CONTACT = { pathname: ROUTES.home, hash: '#contact' };

/**
 * Website navigation (reference م1): pages (the current one is marked as selected) and the Home
 * sections that have no page of their own (أسعارنا, تواصل معنا).
 */
const NAV = [
  { to: ROUTES.home, label: 'الرئيسية', end: true },
  { to: ROUTES.services, label: 'جميع الخدمات' },
  { to: ROUTES.healthCheck, label: 'الفحص السريع' },
  { to: ROUTES.about, label: 'من نحن' },
  { section: { pathname: ROUTES.home, hash: '#pricing' }, label: 'أسعارنا' },
  { section: CONTACT, label: 'تواصل معنا' },
];

/**
 * Public website frame (header + dark footer) of the content pages, e.g. the legal documents
 * (design references ش / سس), the services / quick check pages and مستنداتي. Navbar of reference
 * م1: DQA logo + tagline, the navigation (current page selected), the notifications bell, the
 * account menu (signed in) or "تسجيل الدخول", and "احجز استشارتك". `actions` adds page actions
 * (e.g. a back button) before the bell. Below 1024px the navigation moves to a side drawer opened
 * by the menu button.
 */
export function SiteLayout({ children, actions }) {
  const { status, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const signedIn = status === 'authenticated';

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
  const navItem = (item, base, onClick) =>
    item.section ? (
      <Link key={item.label} to={item.section} className={base} onClick={onClick}>
        {item.label}
      </Link>
    ) : (
      <NavLink key={item.label} to={item.to} end={item.end} className={navClass(base)} onClick={onClick}>
        {item.label}
      </NavLink>
    );

  return (
    <div className="site" dir="rtl" lang="ar">
      <a className="skip-link" href="#site-main">
        تخطي إلى المحتوى
      </a>
      <header className="site-header">
        <div className="site-header__bar">
          <Link to={ROUTES.home} className="site-header__brand" aria-label="دقة - الصفحة الرئيسية">
            <HomeLogo />
            <span className="site-header__tagline">دقة للحلول المالية والمراجعة</span>
          </Link>
          <nav className="site-nav" aria-label="التنقل الرئيسي">
            {NAV.map((item) => navItem(item, 'site-nav__link'))}
          </nav>
          <div className="site-header__actions">
            {actions}
            <NotificationBell className="ntf-bell--site" />
            {signedIn ? (
              <AccountMenu onSignOut={signOut} />
            ) : (
              <Link to={ROUTES.login} className="site-header__login">
                تسجيل الدخول
              </Link>
            )}
            <Link to={CONTACT} className="site-header__book">
              احجز استشارتك
            </Link>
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
          {NAV.map((item) => navItem(item, 'side-drawer__link', closeMenu))}
          {signedIn ? (
            <>
              <NavLink to={ROUTES.myDocuments} className={navClass('side-drawer__link')} onClick={closeMenu}>
                مستنداتي
              </NavLink>
              <NavLink to={ROUTES.notifications} className={navClass('side-drawer__link')} onClick={closeMenu}>
                الإشعارات
              </NavLink>
            </>
          ) : null}
        </nav>
        <div className="side-drawer__actions">
          {signedIn ? (
            <button type="button" className="site-button site-button--soft" onClick={signOut}>
              تسجيل الخروج
            </button>
          ) : (
            <Link to={ROUTES.login} className="site-button site-button--soft" onClick={closeMenu}>
              تسجيل الدخول
            </Link>
          )}
          <Link to={CONTACT} className="site-header__book" onClick={closeMenu}>
            احجز استشارتك
          </Link>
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
