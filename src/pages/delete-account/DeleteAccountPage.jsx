import { Link } from 'react-router-dom';

import { DeleteAccountConfirmation } from '../../components/shared/DeleteAccountConfirmation.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { useDeleteAccount } from './useDeleteAccount.js';

const TITLE_ID = 'delete-account-title';

/**
 * Public address of account deletion (/delete-account), also the store's account deletion URL.
 * Signed in: the "حذف الحساب" confirmation (formerly the popup). Otherwise: how to delete an account, in Arabic and English.
 */
export default function DeleteAccountPage() {
  const { signedIn, busy, error, confirm, cancel } = useDeleteAccount();

  return (
    <SiteLayout>
      <div className="delete-account-page">
        <section className="delete-account-page__card" aria-labelledby={TITLE_ID}>
          {signedIn ? (
            <DeleteAccountConfirmation titleId={TITLE_ID} busy={busy} error={error} onCancel={cancel} onConfirm={confirm} />
          ) : (
            <DeleteAccountInfo />
          )}
        </section>
      </div>
    </SiteLayout>
  );
}

function DeleteAccountInfo() {
  return (
    <div className="delete-account-info">
      <span className="profile-dialog__icon profile-dialog__icon--danger" aria-hidden="true">
        <Icon name="delete" size={30} />
      </span>

      <div className="delete-account-info__block" lang="ar" dir="rtl">
        <h1 id={TITLE_ID} className="profile-dialog__title">
          حذف حساب دقة
        </h1>
        <p className="profile-dialog__text">يمكنك حذف حسابك في دقة وبياناته نهائياً من داخل التطبيق بعد تسجيل الدخول إلى حسابك:</p>
        <ol className="delete-account-info__steps">
          <li>افتح تطبيق دقة وسجّل الدخول إلى حسابك.</li>
          <li>افتح القائمة من الصفحة الرئيسية واختر «حذف الحساب».</li>
          <li>اضغط «تأكيد حذف الحساب».</li>
        </ol>
        <p className="profile-dialog__text">
          حذف الحساب إجراء نهائي ولا يمكن التراجع عنه، وسيتم مسح بياناتك ومستنداتك ورسائلك المسجلة لدى دقة. الطلبات التي صدر لها عرض سعر
          يحتفظ بها المكتب كسجل عمل دون بياناتك الشخصية.
        </p>
      </div>

      <hr className="delete-account-info__divider" />

      <div className="delete-account-info__block" lang="en" dir="ltr">
        <h2 className="profile-dialog__title">Delete your DQA account</h2>
        <p className="profile-dialog__text">You can permanently delete your DQA account and its data from within the app after logging in to your account:</p>
        <ol className="delete-account-info__steps">
          <li>Open the DQA app and log in to your account.</li>
          <li>Open the menu on the Home screen and choose “حذف الحساب” (Delete Account).</li>
          <li>Tap “تأكيد حذف الحساب” (Confirm account deletion).</li>
        </ol>
        <p className="profile-dialog__text">
          Account deletion is permanent and cannot be undone. Your data, documents and messages stored with DQA are erased. Service requests that
          received a price quotation are kept by the office as a business record, without your personal details.
        </p>
      </div>

      {/* Login returns here (state.from, same-site paths only: routes/notificationDestinations.js returnPathOf). */}
      <Link to={ROUTES.login} state={{ from: ROUTES.deleteAccount }} className="mydocs-btn mydocs-btn--lg mydocs-btn--primary delete-account-info__login">
        <span>تسجيل الدخول</span>
        <span aria-hidden="true">·</span>
        <span lang="en">Log in</span>
      </Link>
    </div>
  );
}
