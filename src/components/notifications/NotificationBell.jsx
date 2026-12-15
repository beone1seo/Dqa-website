import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';

import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { NotificationList } from './NotificationList.jsx';
import { badgeText } from './notificationFormat.js';
import { PushToggle } from './PushToggle.jsx';

/**
 * Navbar bell: unread badge (signed in) and a dropdown anchored to it with the inbox and, fixed at
 * its bottom, the browser push setting. Closes on outside click, Escape (focus returns to the
 * bell) and navigation.
 *
 * Below 640px the panel is a full-height side drawer that slides in from the right edge over a
 * dimmed backdrop (closed by the backdrop, its close button or Escape, with a slide-out), and the
 * page behind it does not scroll. The drawer is rendered in <body>: the sticky headers use
 * backdrop-filter, which would otherwise confine a fixed panel to the header box. Desktop keeps the
 * anchored dropdown inside the header.
 */
const DRAWER_QUERY = '(max-width: 639px)';
const subscribeDrawer = (onChange) => {
  const query = window.matchMedia(DRAWER_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const readDrawer = () => window.matchMedia(DRAWER_QUERY).matches;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function NotificationBell({ className = '' }) {
  const inbox = useInbox();
  const location = useLocation();
  /** Location key the dropdown was opened on: navigating elsewhere closes it. */
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === location.key;
  const setOpen = (value) => setOpenOn((current) => {
    const next = typeof value === 'function' ? value(current === location.key) : value;
    return next ? location.key : null;
  });
  /** Drawer slide-out in progress (small screens): unmounted when its animation ends. */
  const [closing, setClosing] = useState(false);
  const drawer = useSyncExternalStore(subscribeDrawer, readDrawer, () => false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();
  const headingId = `${panelId}-title`;
  const count = inbox.available ? inbox.unreadCount : 0;

  /** Closes the panel: animated on the small-screen drawer, immediately otherwise. */
  const close = () => {
    if (drawer && !reducedMotion()) setClosing(true);
    else setOpenOn(null);
  };
  const finishClosing = (event) => {
    if (!closing || event.target !== event.currentTarget) return;
    setClosing(false);
    setOpenOn(null);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      // The drawer lives outside the bell (portal) and closes through its backdrop instead.
      if (drawer) return;
      if (!rootRef.current?.contains(event.target)) setOpenOn(null);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (drawer && !reducedMotion()) setClosing(true);
        else setOpenOn(null);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, drawer]);

  // The drawer covers the page on small screens: keep the page behind it from scrolling.
  useEffect(() => {
    if (!open || !drawer) return undefined;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [open, drawer]);

  const panel = (
          <div
            id={panelId}
            className={`ntf-panel${closing ? ' is-closing' : ''}`}
            role="dialog"
            aria-labelledby={headingId}
            onAnimationEnd={finishClosing}>
            <div className="ntf-panel__head">
              <div>
                <h2 id={headingId} className="ntf-panel__title">
                  الإشعارات
                </h2>
                <p className="ntf-panel__subtitle">تابع آخر التحديثات والطلبات الخاصة بي</p>
              </div>
              <div className="ntf-panel__head-actions">
                {inbox.available && (
                  <Link title="فتح صفحة كل الإشعارات" to={ROUTES.notifications} className="ntf-link" onClick={() => setOpen(false)}>
                    عرض الكل
                  </Link>
                )}
                <button type="button" className="ntf-panel__close" aria-label="إغلاق الإشعارات" onClick={close}>
                  <Icon name="close" size={20} />
                </button>
              </div>
            </div>
            <div className="ntf-panel__body">
              <NotificationList headingId={headingId} onNavigate={() => setOpen(false)} compact />
            </div>
            <div className="ntf-panel__foot">
              <PushToggle id={`${panelId}-push`} />
            </div>
          </div>
  );

  const label = count ? `الإشعارات، ${count} غير مقروءة` : 'الإشعارات';

  return (
    <div className={`ntf-bell ${className}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="home-icon-btn ntf-bell__button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => (open ? close() : setOpen(true))}>
        <Icon name="notifications" size={22} />
        {count > 0 && (
          <span className="ntf-badge" aria-hidden="true">
            {badgeText(count)}
          </span>
        )}
      </button>

      {open &&
        (drawer ? (
          createPortal(
            <div className="ntf-drawer-root" dir="rtl" lang="ar">
              <div className={`ntf-backdrop${closing ? ' is-closing' : ''}`} aria-hidden="true" onClick={close} />
              {panel}
            </div>,
            document.body,
          )
        ) : (
          panel
        ))}
    </div>
  );
}
