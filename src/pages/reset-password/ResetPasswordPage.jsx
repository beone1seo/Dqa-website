import { Navigate } from 'react-router-dom';

import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { PasswordStrengthMeter } from '../../components/shared/PasswordStrengthMeter.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PasswordInput } from '../../components/ui/PasswordInput.jsx';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { useResetPassword } from './useResetPassword.js';

/** New password. Unreachable without a verified recovery code. */
export default function ResetPasswordPage() {
  const { signedIn, recovery, field, submit, submitting, formError, newPassword, expired, requestNewCode } = useResetPassword();

  if (recovery?.completed) return <Navigate to={ROUTES.resetSuccess} replace />;
  if (!recovery?.resetToken && !expired) return <Navigate to={ROUTES.forgotPassword} replace />;

  return (
    <AuthLayout
      hero="security"
      title="إنشاء كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية لحماية حسابك."
      backTo={
        signedIn
          ? { to: ROUTES.changePassword, label: 'العودة لتغيير كلمة المرور', replace: true }
          : { to: ROUTES.login, label: 'العودة لتسجيل الدخول', replace: true }
      }>
      <form className="auth-form" onSubmit={submit} noValidate>
        <PasswordInput label="كلمة المرور الجديدة" icon="key" placeholder="••••••••" autoComplete="new-password" {...field('newPassword')} disabled={submitting || expired}>
          {newPassword && <PasswordStrengthMeter password={newPassword} />}
        </PasswordInput>
        <PasswordInput
          label="تأكيد كلمة المرور الجديدة"
          icon="verified_user"
          placeholder="••••••••"
          autoComplete="new-password"
          {...field('confirmNewPassword')}
          disabled={submitting || expired}
        />
        <FormAlert message={formError} />
        {expired ? <Button label="طلب رمز جديد" onClick={requestNewCode} /> : <Button type="submit" label="تغيير كلمة المرور" loading={submitting} />}
      </form>
    </AuthLayout>
  );
}
