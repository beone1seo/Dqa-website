import { Link, useNavigate } from 'react-router-dom';

import { Button } from '../components/ui/Button.jsx';
import { Checkbox } from '../components/ui/Checkbox.jsx';
import { PasswordInput } from '../components/ui/PasswordInput.jsx';
import { PhoneInput } from '../components/ui/PhoneInput.jsx';
import { TextField } from '../components/ui/TextField.jsx';
import { ChoiceChips, FooterPrompt, FormAlert } from '../features/auth/components/AuthBits.jsx';
import { AuthLayout } from '../features/auth/components/AuthLayout.jsx';
import { PasswordStrengthMeter } from '../features/auth/components/PasswordStrengthMeter.jsx';
import { useRegisterForm } from '../features/auth/hooks/use-register-form.js';
import { legalLinkProps } from '../features/legal/legal.js';
import { ANNUAL_TRANSACTION_VOLUME_QUESTION, ANNUAL_TRANSACTION_VOLUMES } from '../features/auth/validation.js';

/** Registration (design screen 7). */
export default function RegisterPage() {
  const navigate = useNavigate();
  const { field, submit, submitting, formError, password, volume, setVolume } = useRegisterForm();

  return (
    <AuthLayout
      hero="register"
      wide
      title="انضم إلى دقة"
      subtitle="أنشئ حسابك وابدأ رحلتك نحو إدارة مالية أكثر دقة واحترافية."
      footer={<FooterPrompt prompt="لديك حساب بالفعل؟" action="تسجيل الدخول" onClick={() => navigate('/login')} />}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <div className="name-row">
          <TextField label="الاسم الأول" placeholder="محمد" autoComplete="given-name" {...field('firstName')} />
          <TextField label="الاسم الثاني" placeholder="أحمد" autoComplete="additional-name" {...field('secondName')} />
          <TextField label="الاسم الثالث" placeholder="عبدالله" autoComplete="family-name" {...field('thirdName')} />
        </div>
        <div className="form-row">
          <PhoneInput label="رقم الهاتف" placeholder="01X XXXX XXXX" {...field('phone')} />
          <TextField label="البريد الإلكتروني" icon="mail" placeholder="name@company.com" type="email" autoComplete="email" valueDir="ltr" {...field('email')} />
        </div>
        <ChoiceChips label={ANNUAL_TRANSACTION_VOLUME_QUESTION} options={ANNUAL_TRANSACTION_VOLUMES} value={volume} onChange={setVolume} disabled={submitting} />
        <div className="form-row">
          <PasswordInput label="كلمة المرور" icon="lock" placeholder="••••••••" autoComplete="new-password" {...field('password')} />
          <PasswordInput label="تأكيد كلمة المرور" icon="verified_user" placeholder="••••••••" autoComplete="new-password" {...field('confirmPassword')} />
        </div>
        {password && <PasswordStrengthMeter password={password} />}
        {/* Required, unchecked by default. The documents open in a new tab, so nothing typed here is lost. */}
        <Checkbox {...field('legalConsent')}>
          أوافق على <Link {...legalLinkProps('terms', true)}>شروط الاستخدام</Link> و<Link {...legalLinkProps('privacy', true)}>سياسة الخصوصية</Link>
        </Checkbox>
        <FormAlert message={formError} />
        <Button type="submit" label="إنشاء حساب" trailingIcon="arrow_forward" loading={submitting} />
      </form>
    </AuthLayout>
  );
}
