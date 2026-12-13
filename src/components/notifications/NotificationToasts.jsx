import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { openDestination } from '../../routes/notificationDestinations.js';
import { iconOf } from './notificationFormat.js';

const TOAST_MS = 5000;

/**
 * A notification that arrives while the website is open, customer pages and Dashboard alike: shown
 * for 5 seconds (longer while it is hovered or focused). Opening it marks it read and goes to its
 * exact request or page; it stays in the inbox either way.
 */
export function NotificationToasts() {
  const { arrived } = useInbox();
  return (
    <div className="ntf-toasts" role="status" aria-live="polite">
      {arrived ? <Toast key={arrived.id} notification={arrived} /> : null}
    </div>
  );
}

function Toast({ notification }) {
  const { dismissArrived, markRead } = useInbox();
  const navigate = useNavigate();
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return undefined;
    const timer = window.setTimeout(dismissArrived, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [held, dismissArrived]);

  const open = () => {
    dismissArrived();
    void markRead(notification.id);
    openDestination(navigate, notification.destination);
  };

  return (
    <div className="ntf-toast" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <button type="button" className="ntf-toast__main" onClick={open}>
        <span className="ntf-item__icon" aria-hidden="true">
          <Icon name={iconOf(notification)} size={20} />
        </span>
        <span className="ntf-item__text">
          <span className="ntf-item__title">{notification.title}</span>
          <span className="ntf-item__body ntf-toast__body">{notification.body}</span>
        </span>
      </button>
      <button type="button" className="ntf-icon-btn" onClick={dismissArrived} aria-label="إخفاء الإشعار">
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}
