import { Link } from 'react-router-dom';

import { NotificationBell } from '../../../components/notifications/NotificationBell.jsx';
import { Icon } from '../../../design-system/Icon.jsx';
import { ROUTES } from '../../../routes/routeConfig.js';
import { NAV_ITEMS, SECTION_IDS } from '../homeContent.js';
import { HomeLogo } from './HomeBits.jsx';

/**
 * Sticky header of the Home page: logo, section navigation (desktop), session actions and the
 * menu drawer used below 1024px. Session actions follow the real auth state:
 *  - signed out / guest: "تسجيل الدخول" (Login page; Register is reachable from it),
 *  - signed in: greeting + "تسجيل الخروج".
 */
export function HomeHeader({ home }) {
  const { signedIn, isAdmin, firstName, menuOpen, toggleMenu, goToSection, signOut } = home;

  const sessionAction = signedIn ? (
    <button type="button" className="home-btn home-btn--outline" onClick={signOut}>
      تسجيل الخروج
    </button>
  ) : (
    <Link to={ROUTES.login} className="home-btn home-btn--outline">
      تسجيل الدخول
    </Link>
  );

  return (
    <header className="home-header">
      <div className="home-container home-header__bar">
        <a href={`#${SECTION_IDS.top}`} className="home-header__brand" onClick={goToSection(SECTION_IDS.top)} aria-label="دقة - أعلى الصفحة">
          <HomeLogo />
          <span className="home-header__tagline">
            <span className="home-only-wide">دقة للحلول المالية والمراجعة</span>
            <span className="home-only-narrow">دقة للحلول المالية</span>
          </span>
        </a>

        <nav className="home-nav" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item, index) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`home-nav__link${index === 0 ? ' is-active' : ''}`}
              aria-current={index === 0 ? 'page' : undefined}
              onClick={goToSection(item.id)}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="home-header__actions">
          {signedIn && firstName ? <span className="home-header__greeting">مرحباً، {firstName}</span> : null}
          {isAdmin ? (
            <Link to={ROUTES.admin} className="home-btn home-btn--navy home-header__admin">
              <Icon name="settings" size={18} />
              لوحة التحكم
            </Link>
          ) : null}
          <span className="home-header__session">{sessionAction}</span>
          <a href={`#${SECTION_IDS.contact}`} className="home-btn home-btn--accent home-header__book" onClick={goToSection(SECTION_IDS.contact)}>
            احجز استشارتك
          </a>
          <NotificationBell />
          <button
            type="button"
            className="home-icon-btn home-header__menu"
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
            aria-controls="home-drawer"
            onClick={toggleMenu}>
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </div>

      <div id="home-drawer" className="home-drawer" hidden={!menuOpen}>
        <nav className="home-container home-drawer__nav" aria-label="قائمة الجوال">
          {NAV_ITEMS.map((item, index) => (
            <a key={item.id} href={`#${item.id}`} className={`home-drawer__link${index === 0 ? ' is-active' : ''}`} onClick={goToSection(item.id)}>
              {item.label}
            </a>
          ))}
          <div className="home-drawer__actions">
            {isAdmin ? (
              <Link to={ROUTES.admin} className="home-btn home-btn--navy">
                لوحة التحكم
              </Link>
            ) : null}
            {signedIn ? (
              <button type="button" className="home-btn home-btn--outline" onClick={signOut}>
                تسجيل الخروج
              </button>
            ) : (
              <Link to={ROUTES.login} className="home-btn home-btn--outline">
                تسجيل الدخول
              </Link>
            )}
            <a href={`#${SECTION_IDS.contact}`} className="home-btn home-btn--accent" onClick={goToSection(SECTION_IDS.contact)}>
              احجز استشارتك
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
