import { Icon } from '../../design-system/Icon.jsx';
import { Modal } from '../../pages/documents/DocumentsBits.jsx';
import { FormAlert } from './AuthBits.jsx';

const TITLE_ID = 'delete-account-dialog-title';

export function DeleteAccountDialog({ open, busy, error, onCancel, onConfirm }) {
  return (
    <Modal open={open} onClose={onCancel} busy={busy} labelledBy={TITLE_ID}>
      <div className="profile-dialog">
        <span className="profile-dialog__icon profile-dialog__icon--danger" aria-hidden="true">
          <Icon name="warning" size={30} />
        </span>
        <h2 id={TITLE_ID} className="profile-dialog__title">
          هل أنت متأكد من حذف حسابك؟
        </h2>
        <p className="profile-dialog__text">
          حذف الحساب إجراء نهائي ولا يمكن التراجع عنه، وسيتم مسح بياناتك ومستنداتك ورسائلك المسجلة لدى دقة. الطلبات التي صدر لها عرض سعر
          يحتفظ بها المكتب كسجل عمل دون بياناتك الشخصية.
        </p>
        <FormAlert message={error} />
        <div className="profile-dialog__actions">
          <button type="button" className="mydocs-btn mydocs-btn--lg profile-btn--danger" disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>
            {busy ? <span className="dqa-spinner" aria-hidden="true" /> : null}
            <span>تأكيد حذف الحساب</span>
          </button>
          <button type="button" className="mydocs-btn mydocs-btn--lg profile-btn--soft" disabled={busy} onClick={onCancel}>
            إلغاء
          </button>
        </div>
      </div>
    </Modal>
  );
}
