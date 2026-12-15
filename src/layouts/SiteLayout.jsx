import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { AccountMenu } from '../components/shared/AccountMenu.jsx';
import { LegalLinks } from '../components/shared/LegalLinks.jsx';
import { useLogoutConfirm } from '../hooks/useLogoutConfirm.jsx';
import { MobileNavButton, MobileNavMenu } from '../components/shared/MobileNav.jsx';
import { useMobileNavDismiss } from '../components/shared/use-mobile-nav-dismiss.js';
import { NotificationBell } from '../components/notifications/NotificationBell.jsx';
import { useAuth } from '../context/auth/auth-context.js';
import { SocialLinks } from '../features/contact/SocialLinks.jsx';
import { PageSeoContent } from '../features/seo/SeoManager.jsx';
import { HomeLogo } from '../pages/home/components/HomeBits.jsx';
import { usePageHref, usePagesList } from '../features/content-pages/content-pages-store.js';
import { contactPath, ROUTES } from '../routes/routeConfig.js';

/** "احجز استشارتك": the contact form with the consultation request selected. */
const BOOK = contactPath({ topic: 'consultation' });

/**
 * Website navigation (reference م1, item order of dqa_web_pricing_desktop_responsive.html): pages
 * (the current one is marked as selected).
 */
const NAV = [
  { to: ROUTES.home, label: 'الرئيسية', end: true },
  { to: ROUTES.services, label: 'جميع الخدمات' },
  { to: ROUTES.healthCheck, label: 'الفحص السريع' },
  { pageKey: 'about', label: 'من نحن' },
  { to: ROUTES.pricing, label: 'أسعارنا' },
  { to: ROUTES.calculator, label: 'الآلة الحاسبة' },
  { to: ROUTES.articles, label: 'المقالات' },
  { to: ROUTES.contact, label: 'تواصل معنا' },
];

/**
 * Public website frame (header + dark footer) of the content pages, e.g. the legal documents
 * (design references ش / سس), the services / quick check pages and مستنداتي. Navbar of reference
 * م1: DQA logo + tagline, the navigation (current page selected), the notifications bell, the
 * account menu (signed in) or "تسجيل الدخول", and "احجز استشارتك". `actions` adds page actions
 * (e.g. a back button) before the bell. Below 1024px the navigation moves to the mobile menu that
 * drops down under the bar (components/shared/MobileNav.jsx), opened by the menu button.
 */
export function SiteLayout({ children, actions }) {
  const { status } = useAuth();
  const { askLogout, logoutDialog } = useLogoutConfirm();
  const location = useLocation();
  const signedIn = status === 'authenticated';

  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  useMobileNavDismiss({ open: menuOpen, onClose: closeMenu, headerRef, buttonRef: menuButtonRef });
  // A link inside the menu navigated: close it.
  useEffect(() => {
    const timer = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  const signOut = () => {
    setMenuOpen(false);
    askLogout();
  };

  const pageHref = usePageHref();
  const pagesList = usePagesList().data;
  // Pages added in the Dashboard and marked "show in menus" (footer).
  const menuPages = (pagesList ?? []).filter((page) => page.showInMenu && !page.system);
  const navClass = (base) => ({ isActive }) => `${base}${isActive ? ' is-active' : ''}`;
  const navItem = (item, base, onClick) => (
    <NavLink title={`الانتقال إلى صفحة ${item.label}`} key={item.label} to={item.to ?? pageHref(item.pageKey)} end={item.end} className={navClass(base)} onClick={onClick}>
      {item.label}
    </NavLink>
  );

  return (
    <div className="site" dir="rtl" lang="ar">
      <a title="الانتقال مباشرة إلى محتوى الصفحة" className="skip-link" href="#site-main">
        تخطي إلى المحتوى
      </a>
      <header className="site-header" ref={headerRef}>
        <div className="site-header__bar">
          <Link title="الصفحة الرئيسية لدقة للحلول المالية والمراجعة" to={ROUTES.home} className="site-header__brand" aria-label="دقة - الصفحة الرئيسية">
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
              <Link title="تسجيل الدخول أو إنشاء حساب في دقة" to={ROUTES.login} className="site-header__login">
                تسجيل الدخول
              </Link>
            )}
            <Link title="احجز استشارة مالية أو ضريبية مع مكتب دقة" to={BOOK} className="site-header__book">
              احجز استشارتك
            </Link>
          </div>
          <MobileNavButton
            open={menuOpen}
            onToggle={() => setMenuOpen((open) => !open)}
            controls="site-mobile-nav"
            buttonRef={menuButtonRef}
            className="site-header__menu"
          />
        </div>
        <MobileNavMenu
          id="site-mobile-nav"
          open={menuOpen}
          onNavigate={closeMenu}
          onSignOut={signOut}
          book={
            <Link title="حجز استشارة مع فريق دقة" to={BOOK} className="mobile-nav__book" onClick={closeMenu}>
              احجز استشارتك
            </Link>
          }>
          {NAV.map((item) => navItem(item, 'mobile-nav__link', closeMenu))}
        </MobileNavMenu>
      </header>

      <main id="site-main" className="site-main" tabIndex={-1}>
        {children}
        <PageSeoContent />
      </main>

      <footer className="site-footer">
        <div className="site-footer__bar">
          <span>© {new Date().getFullYear()} مكتب دقة للحلول المالية والمراجعة. جميع الحقوق محفوظة.</span>
          {menuPages.length ? (
            <nav className="legal-links legal-links--inverse" aria-label="صفحات">
              {menuPages.map((page, index) => (
                <span key={page.key} className="legal-links__item">
                  {index > 0 && (
                    <span className="legal-links__dot" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <NavLink title={`صفحة ${page.title}`} to={page.path} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
                    {page.title}
                  </NavLink>
                </span>
              ))}
            </nav>
          ) : null}
          <LegalLinks className="legal-links--inverse" />
          <SocialLinks />
        </div>
      </footer>
      {logoutDialog}
    </div>
  );
}
