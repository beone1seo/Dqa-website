import { Link, NavLink } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { ROUTES } from '../../routes/routeConfig.js';


/** The menu button of the headers (shown below 1024px). */
export function MobileNavButton({ open, onToggle, controls, buttonRef, className }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={className}
      aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}>
      <Icon name={open ? 'close' : 'menu'} size={22} />
    </button>
  );
}

/**
 * Mobile navigation menu of every website header, in the order of the design reference:
 * the pages (`children`: الرئيسية, جميع الخدمات, الفحص السريع, من نحن, أسعارنا, تواصل معنا), then the
 * account block ("حسابي — name": الملف الشخصي, مستنداتي, طلباتي, الإشعارات, لوحة التحكم for admins, تسجيل الخروج; or
 * تسجيل الدخول when signed out), then "احجز استشارتك" (`book`). It drops down under the header
 * bar, full width, inside the sticky header, so it always sits right under the bar whatever the
 * scroll position; a long menu scrolls inside itself. Hidden from 1024px.
 */
export function MobileNavMenu({ id, open, onNavigate, onSignOut, book, children }) {
  const { status, user } = useAuth();
  const signedIn = status === 'authenticated';
  const fullName = [user?.firstName, user?.secondName].filter(Boolean).join(' ');
  const linkClass = ({ isActive }) => `mobile-nav__link${isActive ? ' is-active' : ''}`;

  return (
    <div id={id} className="mobile-nav" hidden={!open}>
      <nav className="mobile-nav__list" aria-label="قائمة الجوال">
        {children}
        <div className="mobile-nav__account">
          {signedIn ? (
            <>
              <span className="mobile-nav__caption">{fullName ? `حسابي — ${fullName}` : 'حسابي'}</span>
              <NavLink title="الملف الشخصي وإعدادات الحساب" to={ROUTES.profile} className={linkClass} onClick={onNavigate}>
                الملف الشخصي
              </NavLink>
              <NavLink title="مستنداتك المرفوعة إلى دقة" to={ROUTES.myDocuments} className={linkClass} onClick={onNavigate}>
                مستنداتي
              </NavLink>
              <NavLink title="طلبات الخدمات وحالتها" to={ROUTES.requests} className={linkClass} onClick={onNavigate}>
                طلباتي
              </NavLink>
              <NavLink title="رسائلك وردود فريق دقة" to={ROUTES.messages} className={linkClass} onClick={onNavigate}>
                رسائلي مع دقة
              </NavLink>
              <NavLink title="إشعارات حسابك" to={ROUTES.notifications} className={linkClass} onClick={onNavigate}>
                الإشعارات
              </NavLink>
              {user?.role === 'admin' ? (
                <NavLink title="لوحة التحكم الخاصة بالمسؤولين" to={ROUTES.admin} className={linkClass} onClick={onNavigate}>
                  لوحة التحكم
                </NavLink>
              ) : null}
              <button type="button" className="mobile-nav__link mobile-nav__link--logout" onClick={onSignOut}>
                <Icon name="logout" size={18} />
                تسجيل الخروج
              </button>
            </>
          ) : (
            <Link title="تسجيل الدخول إلى حسابك في دقة" to={ROUTES.login} className="mobile-nav__link" onClick={onNavigate}>
              <Icon name="login" size={18} />
              تسجيل الدخول
            </Link>
          )}
        </div>
        {book}
      </nav>
    </div>
  );
}
