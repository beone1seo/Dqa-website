import { useNavigate } from 'react-router-dom';

import { FooterPrompt, FormAlert } from '../../components/shared/AuthBits.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { useForgotPassword } from './useForgotPassword.js';

/** Forgot password (design screen 8): from Login, or from "تغيير كلمة المرور" for the signed-in account. */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { field, submit, submitting, formError, signedIn } = useForgotPassword();

  return (
    <AuthLayout
      hero="security"
      title="نسيت كلمة المرور"
      subtitle="استعادة الحساب عن طريق الإيميل"
      backTo={signedIn ? { to: ROUTES.changePassword, label: 'العودة لتغيير كلمة المرور' } : { to: ROUTES.login, label: 'العودة لتسجيل الدخول' }}
      footer={
        <FooterPrompt
          prompt="تذكرت كلمة المرور؟"
          action={signedIn ? 'تغيير كلمة المرور' : 'تسجيل الدخول'}
          onClick={() => navigate(signedIn ? ROUTES.changePassword : ROUTES.login)}
        />
      }>
      <form className="auth-form" onSubmit={submit} noValidate>
        <TextField label="البريد الإلكتروني" icon="mail" type="email" placeholder="أدخل بريدك الإلكتروني" autoComplete="email" valueDir="ltr" readOnly={signedIn} {...field('email')} />
        <FormAlert message={formError} />
        <Button type="submit" label="إرسال كود التحقق" trailingIcon="arrow_forward" loading={submitting} />
      </form>
    </AuthLayout>
  );
}
