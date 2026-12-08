import { useEffect, useId, useRef, useState } from 'react';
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
 * bell) and navigation. Below 640px the dropdown becomes a full-width sheet under the header so it
 * never overflows the screen.
 */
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
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();
  const headingId = `${panelId}-title`;
  const count = inbox.available ? inbox.unreadCount : 0;

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpenOn(null);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpenOn(null);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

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
        onClick={() => setOpen((value) => !value)}>
        <Icon name="notifications" size={22} />
        {count > 0 && (
          <span className="ntf-badge" aria-hidden="true">
            {badgeText(count)}
          </span>
        )}
      </button>

      {open && (
        <div id={panelId} className="ntf-panel" role="dialog" aria-labelledby={headingId}>
          <div className="ntf-panel__head">
            <div>
              <h2 id={headingId} className="ntf-panel__title">
                الإشعارات
              </h2>
              <p className="ntf-panel__subtitle">تابع آخر التحديثات والطلبات الخاصة بي</p>
            </div>
            {inbox.available && (
              <Link to={ROUTES.notifications} className="ntf-link" onClick={() => setOpen(false)}>
                عرض الكل
              </Link>
            )}
          </div>
          <div className="ntf-panel__body">
            <NotificationList headingId={headingId} onNavigate={() => setOpen(false)} compact />
          </div>
          <div className="ntf-panel__foot">
            <PushToggle id={`${panelId}-push`} />
          </div>
        </div>
      )}
    </div>
  );
}
