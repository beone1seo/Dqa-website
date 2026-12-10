import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { NotificationBell } from '../../../components/notifications/NotificationBell.jsx';
import { AccountMenu } from '../../../components/shared/AccountMenu.jsx';
import { MobileNavButton, MobileNavMenu, useMobileNavDismiss } from '../../../components/shared/MobileNav.jsx';
import { usePageHref } from '../../../features/content-pages/content-pages-store.js';
import { ROUTES } from '../../../routes/routeConfig.js';
import { NAV_ITEMS, SECTION_IDS } from '../homeContent.js';
import { HomeLogo } from './HomeBits.jsx';

/**
 * Sticky header of the Home page: logo, section navigation (desktop), session actions and, below
 * 1024px, a centred logo with the menu button on its left that opens a side drawer. Session
 * actions follow the real auth state:
 *  - signed out / guest: "تسجيل الدخول" (Login page; Register is reachable from it),
 *  - signed in: the account menu (reference م1: avatar + name; مستنداتي, الإشعارات, تسجيل الخروج).
 * Items with a `route` (the quick health check) open their page; the others scroll to a section.
 */
export function HomeHeader({ home }) {
  const { signedIn, menuOpen, toggleMenu, closeMenu, goToSection, signOut } = home;
  const pageHref = usePageHref();
  const { pathname } = useLocation();
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  useMobileNavDismiss({ open: menuOpen, onClose: closeMenu, headerRef, buttonRef: menuButtonRef });
  const routeOf = (item) => item.route ?? (item.pageKey ? pageHref(item.pageKey) : null);

  const navLink = (item, className, isActive) =>
    routeOf(item) ? (
      <Link key={item.id} to={routeOf(item)} className={`${className}${routeOf(item) === pathname ? ' is-active' : ''}`} onClick={closeMenu}>
        {item.label}
      </Link>
    ) : (
      <a
        key={item.id}
        href={`#${item.id}`}
        className={`${className}${isActive ? ' is-active' : ''}`}
        aria-current={isActive ? 'page' : undefined}
        onClick={goToSection(item.id)}>
        {item.label}
      </a>
    );

  return (
    <header className="home-header" ref={headerRef}>
      <div className="home-container home-header__bar">
        <a href={`#${SECTION_IDS.top}`} className="home-header__brand" onClick={goToSection(SECTION_IDS.top)} aria-label="دقة - أعلى الصفحة">
          <HomeLogo />
          <span className="home-header__tagline">
            <span className="home-only-wide">دقة للحلول المالية والمراجعة</span>
            <span className="home-only-narrow">دقة للحلول المالية</span>
          </span>
        </a>

        <nav className="home-nav" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item, index) => navLink(item, 'home-nav__link', index === 0))}
        </nav>

        <div className="home-header__actions">
          <NotificationBell />
          {signedIn ? (
            <AccountMenu onSignOut={signOut} />
          ) : (
            <span className="home-header__session">
              <Link to={ROUTES.login} className="home-btn home-btn--outline">
                تسجيل الدخول
              </Link>
            </span>
          )}
          <a href={`#${SECTION_IDS.contact}`} className="home-btn home-btn--accent home-header__book" onClick={goToSection(SECTION_IDS.contact)}>
            احجز استشارتك
          </a>
        </div>

        <MobileNavButton open={menuOpen} onToggle={toggleMenu} controls="home-mobile-nav" buttonRef={menuButtonRef} className="home-icon-btn home-header__menu" />
      </div>

      {/* Below 1024px: the menu drops down under the bar (design order: pages, account, booking). */}
      <MobileNavMenu
        id="home-mobile-nav"
        open={menuOpen}
        onNavigate={closeMenu}
        onSignOut={signOut}
        book={
          <a href={`#${SECTION_IDS.contact}`} className="mobile-nav__book" onClick={goToSection(SECTION_IDS.contact)}>
            احجز استشارتك
          </a>
        }>
        {NAV_ITEMS.map((item, index) => navLink(item, 'mobile-nav__link', index === 0))}
      </MobileNavMenu>
    </header>
  );
}
