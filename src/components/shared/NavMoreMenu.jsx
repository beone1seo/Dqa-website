import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';

/**
 * "المزيد" in the desktop navigation: secondary links in a dropdown, so the main links (the
 * calculator pages included) stay directly visible. Items marked `desktop: 'wide'` are direct links
 * on wide desktops and appear here only on narrower ones (see .nav-more__item--narrow).
 *
 * @param {{ items: object[], renderItem: (item: object) => import('react').ReactNode, active?: boolean, toggleClassName: string }} props
 */
export function NavMoreMenu({ items, renderItem, active = false, toggleClassName }) {
  const location = useLocation();
  /** Location key the menu was opened on: navigating elsewhere closes it. */
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === location.key;
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpenOn(null);
    };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setOpenOn(null);
      toggleRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!items.length) return null;

  return (
    <div className="nav-more" ref={rootRef}>
      <button
        ref={toggleRef}
        type="button"
        className={`${toggleClassName} nav-more__toggle${active ? ' is-active' : ''}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpenOn(open ? null : location.key)}>
        <span>المزيد</span>
        <Icon name={open ? 'expand_less' : 'expand_more'} size={18} />
      </button>
      {open ? (
        // A chosen link closes the menu (also the Home page's in-page anchors, which keep the location).
        <ul id={menuId} className="nav-more__panel" onClick={() => setOpenOn(null)}>
          {items.map((item) => (
            <li key={item.id ?? item.label} className={item.desktop === 'wide' ? 'nav-more__item--narrow' : undefined}>
              {renderItem(item)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
