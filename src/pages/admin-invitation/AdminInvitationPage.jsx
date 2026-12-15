import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { adminInvitationsApi } from '../../api/admin/index.js';
import { getCurrentUser } from '../../api/auth/session.js';
import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { Button } from '../../components/ui/index.js';
import { useAuth } from '../../context/auth/auth-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { refreshAdminAccess } from '../../features/admin-access/admin-access-store.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

const REFERENCE = /^[A-Za-z0-9_-]{43}$/;
const CLOSED = {
  accepted: 'تم قبول هذه الدعوة.',
  rejected: 'تم رفض هذه الدعوة.',
  revoked: 'ألغى فريق دقة هذه الدعوة.',
  expired: 'انتهت صلاحية هذه الدعوة. اطلب دعوة جديدة إذا كنت ما زلت تحتاج إليها.',
};

/**
 * An invitation to join the Dashboard administrators (/admin-invitation?invitation=<reference>,
 * opened from the inbox). Only the invited account can open it (others get "not found"); access is
 * granted only when this account presses "قبول", once.
 */
export default function AdminInvitationPage() {
  useSeoOverride({ title: 'دعوة للانضمام إلى فريق الإدارة', noindex: true });
  const [params] = useSearchParams();
  const reference = params.get('invitation') ?? '';
  const valid = REFERENCE.test(reference);
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [state, setState] = useState({ status: valid ? 'loading' : 'error', invitation: null, error: valid ? null : { message: 'رابط الدعوة غير صالح' } });
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!valid) return undefined;
    let active = true;
    adminInvitationsApi
      .get(reference)
      .then(({ invitation }) => active && setState({ status: 'success', invitation, error: null }))
      .catch((error) => active && setState({ status: 'error', invitation: null, error }));
    return () => {
      active = false;
    };
  }, [reference, valid]);

  const respond = async (decision) => {
    setBusy(decision);
    setActionError('');
    try {
      await adminInvitationsApi.respond(reference, decision);
      if (decision === 'accept') {
        // The account is now an administrator: refresh it so the Dashboard opens.
        const { user } = await getCurrentUser();
        updateUser(user);
        void refreshAdminAccess();
      }
      setDone(decision);
    } catch (error) {
      setActionError(error?.message ?? 'تعذر إرسال ردك، حاول مرة أخرى');
    } finally {
      setBusy(null);
    }
  };

  const invitation = state.invitation;
  return (
    <AuthLayout hero="security" title="دعوة للانضمام إلى فريق إدارة دقة" subtitle="راجع الدعوة ثم اختر القبول أو الرفض." backTo={{ to: ROUTES.notifications, label: 'العودة للإشعارات' }}>
      <div className="auth-form invitation">
        {state.status === 'loading' ? <p className="text-caption">جارٍ تحميل الدعوة…</p> : null}
        {state.status === 'error' ? <FormAlert message={state.error?.message ?? 'تعذر تحميل الدعوة'} /> : null}

        {done === 'accept' ? (
          <>
            <FormAlert tone="info" message="تم قبول الدعوة. يمكنك الآن فتح لوحة التحكم بالصلاحيات الممنوحة لك." />
            <Button label="فتح لوحة التحكم" icon="dashboard" onClick={() => navigate(ROUTES.admin)} />
          </>
        ) : null}
        {done === 'reject' ? <FormAlert tone="info" message="تم رفض الدعوة. لن تحصل على أي صلاحية في لوحة التحكم." /> : null}

        {invitation && !done ? (
          <>
            <div className="invitation__card">
              <p className="invitation__line">
                <Icon name="person" size={18} />
                دعاك {invitation.invitedBy || 'فريق دقة'} للانضمام إلى مسؤولي لوحة التحكم.
              </p>
              {invitation.role ? (
                <p className="invitation__line">
                  <Icon name="badge" size={18} />
                  الدور: {invitation.role}
                </p>
              ) : null}
              {invitation.pages.length ? (
                <div>
                  <p className="invitation__line">
                    <Icon name="lock_open" size={18} />
                    الصفحات المتاحة لك:
                  </p>
                  <ul className="invitation__pages">
                    {invitation.pages.map((page) => (
                      <li key={page}>{page}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="invitation__line text-caption">
                <Icon name="schedule" size={18} />
                صالحة حتى {new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(invitation.expiresAt))}
              </p>
            </div>
            {invitation.status === 'pending' ? (
              <>
                <FormAlert message={actionError} />
                <div className="profile-password-actions">
                  <Button label="قبول الدعوة" icon="check" loading={busy === 'accept'} disabled={Boolean(busy)} onClick={() => respond('accept')} />
                  <Button variant="secondary" label="رفض" loading={busy === 'reject'} disabled={Boolean(busy)} onClick={() => respond('reject')} />
                </div>
              </>
            ) : (
              <FormAlert tone="info" message={CLOSED[invitation.status] ?? 'هذه الدعوة لم تعد متاحة.'} />
            )}
          </>
        ) : null}
      </div>
    </AuthLayout>
  );
}
