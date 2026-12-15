import { Link, useNavigate } from 'react-router-dom';

import { FooterPrompt, FormAlert } from '../../components/shared/AuthBits.jsx';
import { PasswordStrengthMeter } from '../../components/shared/PasswordStrengthMeter.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Checkbox } from '../../components/ui/Checkbox.jsx';
import { PasswordInput } from '../../components/ui/PasswordInput.jsx';
import { PhoneInput } from '../../components/ui/PhoneInput.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';
import { useLegalInfo } from '../../features/content-pages/content-pages-store.js';
import { useLegalLinkProps } from '../../routes/legalNavigation.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { ANNUAL_TRANSACTION_VOLUME_QUESTION, ANNUAL_TRANSACTION_VOLUMES } from '../../utils/validation.js';
import { ChoiceChips } from './components/ChoiceChips.jsx';
import { useRegister } from './useRegister.js';

/** Registration (design screen 7). */
export default function RegisterPage() {
  const navigate = useNavigate();
  const legalLink = useLegalLinkProps();
  const legalDocuments = useLegalInfo().data?.documents ?? [];
  const terms = legalDocuments.find((doc) => doc.key === 'terms');
  const privacy = legalDocuments.find((doc) => doc.key === 'privacy');
  const { field, submit, submitting, formError, password, volume, setVolume } = useRegister();

  return (
    <AuthLayout
      hero="register"
      wide
      legalPresentation="modal"
      title="انضم إلى دقة"
      subtitle="أنشئ حسابك وابدأ رحلتك نحو إدارة مالية أكثر دقة واحترافية."
      footer={<FooterPrompt prompt="لديك حساب بالفعل؟" action="تسجيل الدخول" onClick={() => navigate(ROUTES.login)} />}>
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
        {/* Required, unchecked by default. The documents open in a modal over this page, so nothing typed here is lost. */}
        {/* Labels and addresses of the documents come from the API (titles and slugs managed in the Dashboard). */}
        <Checkbox {...field('legalConsent')}>
          {terms && privacy ? (
            <>
              أوافق على <Link title={`قراءة ${terms.title} قبل الموافقة`} {...legalLink('terms', { presentation: 'modal' })}>{terms.title}</Link> و
              <Link title={`قراءة ${privacy.title} قبل الموافقة`} {...legalLink('privacy', { presentation: 'modal' })}>{privacy.title}</Link>
            </>
          ) : (
            'أوافق على المستندات القانونية'
          )}
        </Checkbox>
        <FormAlert message={formError} />
        <Button type="submit" label="إنشاء حساب" trailingIcon="arrow_forward" loading={submitting} />
      </form>
    </AuthLayout>
  );
}
