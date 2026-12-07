import { Navigate } from 'react-router-dom';

import { Button } from '../components/ui/Button.jsx';
import { PasswordInput } from '../components/ui/PasswordInput.jsx';
import { FormAlert } from '../features/auth/components/AuthBits.jsx';
import { AuthLayout } from '../features/auth/components/AuthLayout.jsx';
import { PasswordStrengthMeter } from '../features/auth/components/PasswordStrengthMeter.jsx';
import { useResetPasswordForm } from '../features/auth/hooks/use-reset-password-form.js';

/** New password. Unreachable without a verified recovery code. */
export default function ResetPasswordPage() {
  const { recovery, field, submit, submitting, formError, newPassword, expired, requestNewCode } = useResetPasswordForm();

  if (recovery?.completed) return <Navigate to="/reset-success" replace />;
  if (!recovery?.resetToken && !expired) return <Navigate to="/forgot-password" replace />;

  return (
    <AuthLayout
      hero="security"
      title="إنشاء كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية لحماية حسابك."
      backTo={{ to: '/login', label: 'العودة لتسجيل الدخول', replace: true }}>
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
