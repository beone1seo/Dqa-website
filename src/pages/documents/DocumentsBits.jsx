import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

/**
 * Account sub-navigation of the profile and documents pages (design: dqa_web_my_documents_desktop). Only
 * sections that exist on the website are listed; `end` is the page's own action (add / back).
 */
export function AccountTabs({ end }) {
  return (
    <div className="mydocs-tabs">
      <nav aria-label="أقسام الحساب" className="mydocs-tabs__nav">
        <NavLink title="بيانات حسابك الشخصية" to={ROUTES.profile} className={({ isActive }) => `mydocs-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="person" size={18} className="mydocs-tab__icon" />
          <span>الملف الشخصي</span>
        </NavLink>
        <NavLink title="المستندات المحفوظة في حسابك" to={ROUTES.myDocuments} className={({ isActive }) => `mydocs-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="folder_open" size={18} className="mydocs-tab__icon" />
          <span>مستنداتي</span>
        </NavLink>
        <NavLink title="طلباتك لدى مكتب دقة" to={ROUTES.requests} className={({ isActive }) => `mydocs-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="assignment" size={18} className="mydocs-tab__icon" />
          <span>طلباتي</span>
        </NavLink>
        <NavLink title="آخر الإشعارات على حسابك" to={ROUTES.notifications} className={({ isActive }) => `mydocs-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="notifications" size={18} className="mydocs-tab__icon" />
          <span>الإشعارات</span>
        </NavLink>
      </nav>
      {end ? <div className="mydocs-tabs__end">{end}</div> : null}
    </div>
  );
}

/** Link styled as the design's buttons: `primary` (orange) or `outline`. `title` describes where it leads. */
export function ActionLink({ to, icon, title, children, variant = 'primary' }) {
  return (
    <Link title={title} to={to} className={`mydocs-btn mydocs-btn--${variant}`}>
      {icon && <Icon name={icon} size={20} />}
      <span>{children}</span>
    </Link>
  );
}

/**
 * Modal dialog on the native <dialog> element: focus moves inside and is kept there, Escape and
 * the backdrop close it (unless `busy`), and focus returns to the opener when it closes.
 */
export function Modal({ open, onClose, labelledBy, busy = false, wide = false, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`mydocs-modal${wide ? ' mydocs-modal--wide' : ''}`}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) onClose();
      }}>
      {open ? <div className="mydocs-modal__body">{children}</div> : null}
    </dialog>
  );
}

/** Polite status toast (success / error), shown at the bottom of the page. */
export function Toast({ toast }) {
  return (
    <div className="mydocs-toast" role="status" aria-live="polite">
      {toast ? (
        <span className={`mydocs-toast__body mydocs-toast__body--${toast.tone}`}>
          <Icon name={toast.tone === 'success' ? 'check_circle' : 'error'} size={20} />
          <span>{toast.text}</span>
        </span>
      ) : null}
    </div>
  );
}
