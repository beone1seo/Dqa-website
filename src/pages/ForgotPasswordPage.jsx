import { useNavigate } from 'react-router-dom';

import { Button } from '../components/ui/Button.jsx';
import { TextField } from '../components/ui/TextField.jsx';
import { FooterPrompt, FormAlert } from '../features/auth/components/AuthBits.jsx';
import { AuthLayout } from '../features/auth/components/AuthLayout.jsx';
import { useForgotPasswordForm } from '../features/auth/hooks/use-forgot-password-form.js';

/** Forgot password (design screen 8). */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { field, submit, submitting, formError } = useForgotPasswordForm();

  return (
    <AuthLayout
      hero="security"
      title="نسيت كلمة المرور"
      subtitle="استعادة الحساب عن طريق الإيميل"
      backTo={{ to: '/login', label: 'العودة لتسجيل الدخول' }}
      footer={<FooterPrompt prompt="تذكرت كلمة المرور؟" action="تسجيل الدخول" onClick={() => navigate('/login')} />}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <TextField label="البريد الإلكتروني" icon="mail" type="email" placeholder="أدخل بريدك الإلكتروني" autoComplete="email" valueDir="ltr" {...field('email')} />
        <FormAlert message={formError} />
        <Button type="submit" label="إرسال كود التحقق" trailingIcon="arrow_forward" loading={submitting} />
      </form>
    </AuthLayout>
  );
}
