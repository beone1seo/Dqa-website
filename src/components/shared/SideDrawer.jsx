import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import { Icon } from '../../design-system/Icon.jsx';

/**
 * Navigation drawer of the website headers on small screens: slides in from the left edge (the
 * side of the menu button in RTL) over a scrim. Escape, the scrim and the close button close it;
 * page scrolling is locked while it is open and focus moves into it, then back to the opener.
 * Rendered into <body> (like the notification panel), so the sticky header's stacking context and
 * backdrop-filter cannot trap it: it always opens above the page content.
 */
export function SideDrawer({ id, open, onClose, label = 'القائمة', children }) {
  const panel = useRef(null);
  const closeButton = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return createPortal(
    <div className={`side-drawer${open ? ' is-open' : ''}`} dir="rtl" lang="ar" inert={!open}>
      <button type="button" className="side-drawer__scrim" tabIndex={-1} aria-hidden="true" onClick={onClose} />
      <aside id={id} ref={panel} className="side-drawer__panel" role="dialog" aria-modal="true" aria-label={label}>
        <div className="side-drawer__head">
          <span className="side-drawer__title">{label}</span>
          <button ref={closeButton} type="button" className="side-drawer__close" aria-label="إغلاق القائمة" onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <div className="side-drawer__body">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}
