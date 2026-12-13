import { Icon } from '../../design-system/Icon.jsx';
import { Modal } from '../../pages/documents/DocumentsBits.jsx';

const TITLE_ID = 'logout-dialog-title';

/** "هل أنت متأكد من تسجيل الخروج؟" (design dqa_web_profile_logout_confirm_*). */
export function LogoutDialog({ open, busy, onCancel, onConfirm }) {
  return (
    <Modal open={open} onClose={onCancel} busy={busy} labelledBy={TITLE_ID}>
      <div className="profile-dialog">
        <span className="profile-dialog__icon" aria-hidden="true">
          <Icon name="logout" size={30} />
        </span>
        <h2 id={TITLE_ID} className="profile-dialog__title">
          هل أنت متأكد من تسجيل الخروج؟
        </h2>
        <p className="profile-dialog__text">يمكنك تسجيل الدخول مرة أخرى في أي وقت للوصول إلى مستنداتك وطلباتك.</p>
        <div className="profile-dialog__actions">
          <button type="button" className="mydocs-btn mydocs-btn--lg profile-btn--navy" disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>
            {busy ? <span className="dqa-spinner" aria-hidden="true" /> : null}
            <span>تأكيد تسجيل الخروج</span>
          </button>
          <button type="button" className="mydocs-btn mydocs-btn--lg profile-btn--soft" disabled={busy} onClick={onCancel}>
            إلغاء
          </button>
        </div>
      </div>
    </Modal>
  );
}
