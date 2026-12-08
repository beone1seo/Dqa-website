import { Link, NavLink } from 'react-router-dom';

import { BrandLockup } from '../components/shared/BrandLockup.jsx';
import { LegalLinks } from '../components/shared/LegalLinks.jsx';
import { NotificationBell } from '../components/notifications/NotificationBell.jsx';
import { useAuth } from '../context/auth/auth-context.js';
import { ROUTES } from '../routes/routeConfig.js';

/**
 * Public website frame (header + dark footer) of the content pages, e.g. the legal documents
 * (design references ش / سس). The navigation only lists pages that exist on the website today;
 * the current page is marked as selected. `actions` fills the header's end side (e.g. a back
 * button).
 */
export function SiteLayout({ children, actions }) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';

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
            <NavLink to={ROUTES.home} end className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}>
              الرئيسية
            </NavLink>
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
        </div>
      </header>

      <main id="site-main" className="site-main" tabIndex={-1}>
        {children}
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
