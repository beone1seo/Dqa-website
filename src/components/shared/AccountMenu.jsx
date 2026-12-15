import { useEffect, useId, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useDeleteAccountConfirm } from '../../hooks/useDeleteAccountConfirm.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

/** First letter of the first two names ("أحمد محمود" -> "أم"). */
const initialsOf = (user) =>
  [user?.firstName, user?.secondName]
    .map((name) => Array.from(String(name ?? '').trim())[0] ?? '')
    .join('');

/**
 * Account toggle of the website navbars (reference م1): navy initials avatar, the customer's name
 * and a chevron; it opens a dropdown with the account (name + email), the signed-in pages that
 * exist on the website (الملف الشخصي, مستنداتي, طلباتي, الإشعارات, the Dashboard for admins), "حذف الحساب"
 * (customers; its confirmation dialog lives here) and "تسجيل الخروج".
 * Closes on outside click, Escape (focus returns to the toggle), choosing an item and navigation.
 * Rendered only for a signed-in customer.
 */
export function AccountMenu({ onSignOut, className = '' }) {
  const { user } = useAuth();
  const location = useLocation();
  /** Location key the menu was opened on: navigating elsewhere closes it. */
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === location.key;
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const menuId = useId();
  const { askDeleteAccount, deleteAccountDialog } = useDeleteAccountConfirm();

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

  const fullName = [user?.firstName, user?.secondName].filter(Boolean).join(' ');
  const close = () => setOpenOn(null);
  const itemClass = ({ isActive }) => `account-menu__item${isActive ? ' is-active' : ''}`;

  return (
    <div className={`account-menu ${className}`} ref={rootRef}>
      <button
        ref={toggleRef}
        type="button"
        className="account-menu__toggle"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={fullName ? `حسابي: ${fullName}` : 'حسابي'}
        onClick={() => setOpenOn(open ? null : location.key)}>
        <span className="account-menu__avatar" aria-hidden="true">
          {initialsOf(user) || <Icon name="person" size={16} />}
        </span>
        <span className="account-menu__name">{fullName || 'حسابي'}</span>
        <Icon name="expand_more" size={18} className="account-menu__chevron" />
      </button>

      {open ? (
        <div id={menuId} className="account-menu__panel" role="menu" aria-label="حسابي">
          <div className="account-menu__head">
            <span className="account-menu__head-name">{fullName}</span>
            {user?.email ? (
              <span className="account-menu__head-email" dir="ltr">
                {user.email}
              </span>
            ) : null}
          </div>
          <NavLink title="عرض بيانات حسابك وتعديلها" to={ROUTES.profile} role="menuitem" className={itemClass} onClick={close}>
            <Icon name="person" size={18} />
            <span>الملف الشخصي</span>
          </NavLink>
          <NavLink title="المستندات التي رفعتها إلى دقة" to={ROUTES.myDocuments} role="menuitem" className={itemClass} onClick={close}>
            <Icon name="folder_open" size={18} />
            <span>مستنداتي</span>
          </NavLink>
          <NavLink title="متابعة طلبات الخدمات والمراجعة" to={ROUTES.requests} role="menuitem" className={itemClass} onClick={close}>
            <Icon name="assignment" size={18} />
            <span>طلباتي</span>
          </NavLink>
          <NavLink title="محادثاتك مع فريق دقة" to={ROUTES.messages} role="menuitem" className={itemClass} onClick={close}>
            <Icon name="chat" size={18} />
            <span>رسائلي مع دقة</span>
          </NavLink>
          <NavLink title="كل الإشعارات الواردة إليك" to={ROUTES.notifications} role="menuitem" className={itemClass} onClick={close}>
            <Icon name="notifications" size={18} />
            <span>الإشعارات</span>
          </NavLink>
          {user?.role === 'admin' ? (
            <NavLink title="فتح لوحة تحكم المسؤولين" to={ROUTES.admin} role="menuitem" className={itemClass} onClick={close}>
              <Icon name="dashboard" size={18} />
              <span>لوحة التحكم</span>
            </NavLink>
          ) : null}
          <div className="account-menu__divider" role="separator" />
          {user?.role !== 'admin' ? (
            <button
              type="button"
              role="menuitem"
              className="account-menu__item account-menu__item--danger"
              onClick={() => {
                close();
                askDeleteAccount();
              }}>
              <Icon name="delete" size={18} />
              <span>حذف الحساب</span>
            </button>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="account-menu__item account-menu__item--logout"
            onClick={() => {
              close();
              onSignOut?.();
            }}>
            <Icon name="logout" size={18} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      ) : null}
      {deleteAccountDialog}
    </div>
  );
}
