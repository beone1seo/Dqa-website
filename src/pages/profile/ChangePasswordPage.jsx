import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { authApi } from '../../api/auth/index.js';
import { FormAlert, InlineLink } from '../../components/shared/AuthBits.jsx';
import { PasswordStrengthMeter } from '../../components/shared/PasswordStrengthMeter.jsx';
import { Button, PasswordInput } from '../../components/ui/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { changePasswordSchema } from '../../utils/profile-schemas.js';
import { Modal } from '../documents/DocumentsBits.jsx';

const DONE_TITLE_ID = 'password-changed-title';

/**
 * Change password (/profile/change-password, signed in). Design:
 * dqa_web_change_password_desktop_responsive.html. POST /api/auth/change-password checks the current
 * password, keeps this session and signs out the other devices. "هل نسيت كلمة المرور؟" opens the
 * Login page's own recovery flow (email code, then a new password).
 */
export default function ChangePasswordPage() {
  useSeoOverride({ title: 'تغيير كلمة المرور', noindex: true });
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const { form, field, submit, submitting, formError } = useAuthForm({
    schema: changePasswordSchema,
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' },
    apiFields: ['currentPassword', 'newPassword', 'confirmNewPassword'],
    dependents: { currentPassword: ['newPassword'], newPassword: ['confirmNewPassword'] },
    onValid: async ({ currentPassword, newPassword, confirmNewPassword }) => {
      await authApi.changePassword(currentPassword, newPassword, confirmNewPassword);
      setDone(true);
    },
  });
  const newPassword = useWatch({ control: form.control, name: 'newPassword' });
  const backToProfile = () => navigate(ROUTES.profile, { replace: true });

  return (
    <AuthLayout
      hero="changePassword"
      title="إنشاء كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية لحماية حسابك وضمان أمان بياناتك."
      backTo={{ to: ROUTES.profile, label: 'العودة لحسابي' }}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <div>
          <PasswordInput label="كلمة المرور الحالية" placeholder="••••••••" autoComplete="current-password" {...field('currentPassword')} />
          <div className="forgot-link">
            <InlineLink label="هل نسيت كلمة المرور؟" onClick={() => navigate(ROUTES.forgotPassword)} disabled={submitting} />
          </div>
        </div>
        <PasswordInput label="كلمة المرور الجديدة" icon="key" placeholder="••••••••" autoComplete="new-password" {...field('newPassword')}>
          <PasswordStrengthMeter password={newPassword} />
        </PasswordInput>
        <PasswordInput
          label="تأكيد كلمة المرور الجديدة"
          icon="verified_user"
          placeholder="••••••••"
          autoComplete="new-password"
          {...field('confirmNewPassword')}
        />
        <FormAlert message={formError} />
        <div className="profile-password-actions">
          <Button type="submit" label="حفظ كلمة المرور الجديدة" loading={submitting} />
          <Button variant="secondary" label="إلغاء" disabled={submitting} onClick={backToProfile} />
        </div>
      </form>

      <Modal open={done} onClose={backToProfile} labelledBy={DONE_TITLE_ID}>
        <div className="profile-dialog">
          <span className="profile-dialog__icon profile-dialog__icon--success" aria-hidden="true">
            <Icon name="verified" size={32} />
          </span>
          <h2 id={DONE_TITLE_ID} className="profile-dialog__title">
            تم تغيير كلمة المرور بنجاح
          </h2>
          <p className="profile-dialog__text">يمكنك الآن المتابعة باستخدام كلمة المرور الجديدة.</p>
          <button type="button" className="mydocs-btn mydocs-btn--lg profile-btn--navy" onClick={backToProfile}>
            متابعة إلى حسابي
          </button>
        </div>
      </Modal>
    </AuthLayout>
  );
}
