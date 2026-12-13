import { useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { PhoneInput, SelectField, TextField } from '../../components/ui/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useSeoOverride } from '../../features/seo/SeoManager.jsx';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import {
  ACCOUNT_TYPES,
  ACCOUNTING_STATUSES,
  COMPANY_ROLES,
  establishmentSchema,
  LEGAL_ENTITIES,
  localPhone,
  PROFILE_LIMITS,
} from '../../utils/profile-schemas.js';
import { ANNUAL_TRANSACTION_VOLUMES } from '../../utils/validation.js';
import { AccountTabs, ActionLink } from '../documents/DocumentsBits.jsx';
import { useProfile } from './useProfile.js';

const FIELDS = [
  'accountType',
  'companyRole',
  'companyName',
  'legalEntity',
  'taxRegistrationNumber',
  'commercialRegisterNumber',
  'taxOffice',
  'headquarters',
  'additionalPhone',
  'annualTransactionVolume',
  'accountingStatus',
];
const CHOOSE = { value: '', label: 'اختر من القائمة' };
const withChoose = (options) => [CHOOSE, ...options];

const formValues = ({ user, profile }) => ({
  ...Object.fromEntries(FIELDS.map((name) => [name, profile[name] ?? ''])),
  additionalPhone: localPhone(profile.additionalPhone),
  annualTransactionVolume: user.annualTransactionVolume ?? '',
});

/** Blank fields are sent as null, which clears them (the schema refuses blank required ones). */
const toBody = (values) => Object.fromEntries(FIELDS.map((name) => [name, values[name].trim() || null]));

/** "اختر نوع الحساب": two large radio cards. */
function AccountTypePicker({ value, error, disabled, onChange }) {
  return (
    <fieldset className="profile-types" disabled={disabled}>
      <legend className="profile-title">اختر نوع الحساب</legend>
      <div role="radiogroup" aria-label="نوع الحساب" className="profile-types__list">
        {ACCOUNT_TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            role="radio"
            aria-checked={value === type.value}
            className={`profile-type${value === type.value ? ' is-selected' : ''}`}
            onClick={() => onChange(type.value)}>
            <span className="profile-type__icon" aria-hidden="true">
              <Icon name={type.icon} size={26} />
            </span>
            <span>{type.label}</span>
          </button>
        ))}
      </div>
      {error ? (
        <p className="dqa-field__error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function CompleteProfileForm({ data, save }) {
  const navigate = useNavigate();
  const { form, field, submit, submitting, formError } = useAuthForm({
    schema: establishmentSchema,
    defaultValues: formValues(data),
    apiFields: FIELDS,
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    dependents: { legalEntity: ['companyName', 'taxRegistrationNumber'] },
    onValid: async (values) => {
      await save(toBody(values));
      navigate(ROUTES.profile, { state: { profileSaved: true } });
    },
  });
  const accountTypeField = field('accountType');
  const [accountType, legalEntity] = useWatch({ control: form.control, name: ['accountType', 'legalEntity'] });
  // Not established yet: the trade name and the tax number are not expected.
  const optional = legalEntity === 'not_established' ? ' (اختياري)' : '';

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <section className="mydocs-card">
        <AccountTypePicker
          value={accountType}
          error={accountTypeField.error}
          disabled={accountTypeField.disabled}
          onChange={(value) => form.setValue('accountType', value, { shouldValidate: true, shouldDirty: true })}
        />
      </section>

      <section className="mydocs-card profile-fields">
        <h2 className="profile-title">بيانات المنشأة</h2>
        <div className="form-row">
          <SelectField label="صفتك في الشركة" options={withChoose(COMPANY_ROLES)} {...field('companyRole')} />
          <SelectField label="الكيان القانوني الحالي (اختياري)" options={withChoose(LEGAL_ENTITIES)} {...field('legalEntity')} />
        </div>
        <div className="form-row">
          <TextField
            label={`اسم الشركة أو النشاط${optional}`}
            placeholder="مثال: شركة النور للتجارة والتوريدات"
            maxLength={PROFILE_LIMITS.companyName}
            autoComplete="organization"
            {...field('companyName')}
          />
          <TextField
            label="المحافظة / عنوان المقر"
            placeholder="مثال: القاهرة — مدينة نصر"
            maxLength={PROFILE_LIMITS.headquarters}
            autoComplete="street-address"
            {...field('headquarters')}
          />
        </div>
        <div className="form-row">
          <TextField
            label={`رقم التسجيل الضريبي (9 أرقام)${optional}`}
            placeholder="مثال: 123-456-789"
            inputMode="numeric"
            valueDir="ltr"
            maxLength={15}
            autoComplete="off"
            {...field('taxRegistrationNumber')}
          />
          <TextField
            label="رقم السجل التجاري (اختياري)"
            placeholder="أدخل رقم السجل التجاري إن وجد"
            inputMode="numeric"
            maxLength={30}
            autoComplete="off"
            {...field('commercialRegisterNumber')}
          />
        </div>
        <div className="form-row">
          <TextField label="المأمورية الضريبية التابع لها (اختياري)" maxLength={PROFILE_LIMITS.taxOffice} autoComplete="off" {...field('taxOffice')} />
          <PhoneInput label="رقم هاتف إضافي (اختياري)" placeholder="01000000000" {...field('additionalPhone')} />
        </div>
        <div className="form-row">
          <SelectField label="متوسط حجم التعاملات السنوية (اختياري)" options={withChoose(ANNUAL_TRANSACTION_VOLUMES)} {...field('annualTransactionVolume')} />
          <SelectField label="الوضع المحاسبي الحالي (اختياري)" options={withChoose(ACCOUNTING_STATUSES)} {...field('accountingStatus')} />
        </div>
        <FormAlert message={formError} />
        <div className="mydocs-form__actions">
          <Link to={ROUTES.profile} className="mydocs-btn mydocs-btn--outline mydocs-btn--lg">
            إلغاء
          </Link>
          <button type="submit" className="mydocs-btn mydocs-btn--primary mydocs-btn--lg" disabled={submitting} aria-busy={submitting || undefined}>
            {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : <Icon name="check_circle" size={20} />}
            <span>{submitting ? 'جارٍ الحفظ...' : 'حفظ واستكمال البيانات'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}

/**
 * "استكمال البيانات" (/profile/complete, signed in): the content of the app design dqa_profile.html
 * in the website's account page style, plus the customer questions of the requirements PDF (p.24).
 */
export default function CompleteProfilePage() {
  useSeoOverride({ title: 'استكمال البيانات', noindex: true });
  const { status, data, error, retry, save } = useProfile();

  return (
    <SiteLayout>
      <div className="mydocs profile">
        <AccountTabs
          end={
            <ActionLink to={ROUTES.profile} icon="arrow_forward" variant="outline">
              العودة لحسابي
            </ActionLink>
          }
        />

        <section className="profile-hero">
          <div className="profile-hero__main">
            <span className="profile-hero__avatar" aria-hidden="true">
              <Icon name="assignment_ind" size={34} />
            </span>
            <div className="profile-hero__copy">
              <h1 className="profile-hero__name">استكمال البيانات</h1>
              <p className="profile-hero__text">اختر نوع الحساب وأكمل البيانات المطلوبة لتسهيل تجهيز ملفاتك الضريبية والقانونية مع فريق دقة.</p>
            </div>
          </div>
        </section>

        {status === 'loading' ? (
          <SkeletonGroup label="جارٍ تحميل بياناتك" className="mydocs-card profile-fields">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="form-row">
                {[0, 1].map((col) => (
                  <div key={col}>
                    <SkeletonText lineHeight={24} width="40%" />
                    <Skeleton width="100%" height={48} radius={12} />
                  </div>
                ))}
              </div>
            ))}
          </SkeletonGroup>
        ) : null}
        {status === 'error' ? (
          <div className="mydocs-alert" role="alert">
            <Icon name="error" size={20} />
            <span>{error?.message || 'تعذر تحميل بياناتك'}</span>
            <button type="button" className="mydocs-link" onClick={retry}>
              إعادة المحاولة
            </button>
          </div>
        ) : null}
        {status === 'ready' ? <CompleteProfileForm data={data} save={save} /> : null}
      </div>
    </SiteLayout>
  );
}
