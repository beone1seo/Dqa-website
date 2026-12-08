import { useNavigate } from 'react-router-dom';

import { FooterPrompt, FormAlert, InlineLink, OrDivider } from '../../components/shared/AuthBits.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PasswordInput } from '../../components/ui/PasswordInput.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { useLogin } from './useLogin.js';

/** Login (design screen 6). */
export default function LoginPage() {
  const navigate = useNavigate();
  const { field, submit, submitting, formError, enterAsGuest } = useLogin();

  return (
    <AuthLayout
      hero="login"
      title="مرحباً بعودتك"
      subtitle="كل أعمالك وخدماتك المالية في مكان واحد."
      footer={<FooterPrompt prompt="ليس لديك حساب؟" action="إنشاء حساب جديد" onClick={() => navigate(ROUTES.register)} />}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <TextField
          label="رقم الهاتف أو البريد الإلكتروني"
          icon="person"
          placeholder="name@company.com"
          autoComplete="username"
          inputMode="email"
          valueDir="ltr"
          {...field('identifier')}
        />
        <div>
          <PasswordInput label="كلمة المرور" placeholder="••••••••" autoComplete="current-password" {...field('password')} />
          <div className="forgot-link">
            <InlineLink label="هل نسيت كلمة المرور؟" onClick={() => navigate(ROUTES.forgotPassword)} disabled={submitting} />
          </div>
        </div>
        <FormAlert message={formError} />
        <Button type="submit" label="تسجيل الدخول" trailingIcon="arrow_forward" loading={submitting} />
      </form>
      <div className="auth-alternatives">
        <OrDivider />
        <Button variant="secondary" icon="explore" label="الدخول كزائر وتصفح الخدمات" disabled={submitting} onClick={enterAsGuest} />
      </div>
    </AuthLayout>
  );
}
