import { Icon } from '../../design-system/Icon.jsx';
import { FormAlert } from './AuthBits.jsx';

/** The "حذف الحساب" confirmation (formerly the popup), shown on the /delete-account page. */
export function DeleteAccountConfirmation({ titleId, busy, error, onCancel, onConfirm }) {
  return (
    <div className="profile-dialog">
      <span className="profile-dialog__icon profile-dialog__icon--danger" aria-hidden="true">
        <Icon name="warning" size={30} />
      </span>
      <h1 id={titleId} className="profile-dialog__title">
        هل أنت متأكد من حذف حسابك؟
      </h1>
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
  );
}
