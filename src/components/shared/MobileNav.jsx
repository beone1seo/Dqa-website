import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

/** Width from which the header shows the full navigation (the menu is closed and hidden). */
const DESKTOP_QUERY = '(min-width: 1024px)';

/**
 * Open / close behaviour of the mobile navigation menu (design reference
 * dqa_web_pricing_desktop_responsive.html, "Mobile Menu Drawer"): while open, a tap or click
 * anywhere outside the header closes it (pointer events: mouse, touch and pen alike), Escape
 * closes it and returns focus to the menu button, and growing to the desktop layout closes it.
 * Taps inside the header (the menu button included) are left to their own handlers, so the button
 * toggles instead of closing and reopening.
 */
export function useMobileNavDismiss({ open, onClose, headerRef, buttonRef }) {
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (headerRef.current?.contains(event.target)) return;
      onClose();
    };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      onClose();
      buttonRef.current?.focus();
    };
    const desktop = window.matchMedia?.(DESKTOP_QUERY);
    const onWide = (event) => event.matches && onClose();
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    desktop?.addEventListener?.('change', onWide);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      desktop?.removeEventListener?.('change', onWide);
    };
  }, [open, onClose, headerRef, buttonRef]);
}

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
              <NavLink to={ROUTES.profile} className={linkClass} onClick={onNavigate}>
                الملف الشخصي
              </NavLink>
              <NavLink to={ROUTES.myDocuments} className={linkClass} onClick={onNavigate}>
                مستنداتي
              </NavLink>
              <NavLink to={ROUTES.requests} className={linkClass} onClick={onNavigate}>
                طلباتي
              </NavLink>
              <NavLink to={ROUTES.messages} className={linkClass} onClick={onNavigate}>
                رسائلي مع دقة
              </NavLink>
              <NavLink to={ROUTES.notifications} className={linkClass} onClick={onNavigate}>
                الإشعارات
              </NavLink>
              {user?.role === 'admin' ? (
                <NavLink to={ROUTES.admin} className={linkClass} onClick={onNavigate}>
                  لوحة التحكم
                </NavLink>
              ) : null}
              <button type="button" className="mobile-nav__link mobile-nav__link--logout" onClick={onSignOut}>
                <Icon name="logout" size={18} />
                تسجيل الخروج
              </button>
            </>
          ) : (
            <Link to={ROUTES.login} className="mobile-nav__link" onClick={onNavigate}>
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
