import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { PushToggle } from '../../components/notifications/PushToggle.jsx';
import { useDeleteAccountConfirm } from '../../hooks/useDeleteAccountConfirm.jsx';
import { useLogoutConfirm } from '../../hooks/useLogoutConfirm.jsx';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { useAuth } from '../../context/auth/auth-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useLegalInfo } from '../../features/content-pages/content-pages-store.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { useLegalLinkProps } from '../../routes/legalNavigation.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { ACCOUNT_TYPES, ACCOUNTING_STATUSES, COMPANY_ROLES, fullNameOf, labelOf, LEGAL_ENTITIES, localPhone } from '../../utils/profile-schemas.js';
import { ANNUAL_TRANSACTION_VOLUMES } from '../../utils/validation.js';
import { AccountTabs, Toast } from '../documents/DocumentsBits.jsx';
import { EditProfileDialog } from './EditProfileDialog.jsx';
import { useProfile } from './useProfile.js';

const TOAST_MS = 3500;

const initialsOf = (user) => [user.firstName, user.secondName].map((name) => Array.from(name ?? '')[0] ?? '').join(' ');

/** Establishment details that have a value ("بيانات المنشأة"). */
function establishmentRows({ user, profile }) {
  return [
    { label: 'نوع الحساب', value: labelOf(ACCOUNT_TYPES, profile.accountType) },
    { label: 'صفتك في الشركة', value: labelOf(COMPANY_ROLES, profile.companyRole) },
    { label: 'اسم الشركة أو النشاط', value: profile.companyName },
    { label: 'الكيان القانوني الحالي', value: labelOf(LEGAL_ENTITIES, profile.legalEntity) },
    { label: 'رقم التسجيل الضريبي', value: profile.taxRegistrationNumber, ltr: true },
    { label: 'رقم السجل التجاري', value: profile.commercialRegisterNumber, ltr: true },
    { label: 'المأمورية الضريبية', value: profile.taxOffice },
    { label: 'المحافظة / عنوان المقر', value: profile.headquarters },
    { label: 'رقم هاتف إضافي', value: localPhone(profile.additionalPhone), ltr: true },
    { label: 'متوسط حجم التعاملات السنوية', value: labelOf(ANNUAL_TRANSACTION_VOLUMES, user.annualTransactionVolume) },
    { label: 'الوضع المحاسبي الحالي', value: labelOf(ACCOUNTING_STATUSES, profile.accountingStatus) },
  ].filter((row) => row.value);
}

function InfoRow({ icon, label, value, ltr = false }) {
  return (
    <div className="profile-row">
      <dt className="profile-row__label">
        {icon ? (
          <span className="profile-row__icon" aria-hidden="true">
            <Icon name={icon} size={20} />
          </span>
        ) : null}
        <span>{label}</span>
      </dt>
      <dd className="profile-row__value" dir={ltr ? 'ltr' : undefined}>
        {value}
      </dd>
    </div>
  );
}

function SettingLink({ to, icon, tone, title, text }) {
  return (
    <Link title={text} to={to} className="profile-setting">
      <span className={`profile-setting__icon profile-setting__icon--${tone}`} aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <span className="profile-setting__copy">
        <span className="profile-setting__title">{title}</span>
        <span className="profile-setting__text">{text}</span>
      </span>
      <Icon name="chevron_left" size={20} className="profile-chevron" />
    </Link>
  );
}

const LEGAL_ICONS = { privacy: 'privacy_tip', terms: 'gavel' };

/** Links to the published legal documents (titles and addresses managed in the Dashboard). */
function LegalRows() {
  const linkProps = useLegalLinkProps();
  const { data } = useLegalInfo();
  return ['privacy', 'terms']
    .map((key) => data?.documents?.find((doc) => doc.key === key))
    .filter(Boolean)
    .map((doc) => (
      <Link title={`قراءة ${doc.title}`} key={doc.key} {...linkProps(doc.key)} className="profile-legal">
        <Icon name={LEGAL_ICONS[doc.key]} size={20} />
        <span>{doc.title}</span>
        <Icon name="chevron_left" size={20} className="profile-chevron" />
      </Link>
    ));
}

/** "استكمال البيانات الناقصة": shown only while required details are missing. */
function CompletionPrompt({ resource }) {
  const { status, data, error, retry } = resource;
  if (status === 'loading') {
    return (
      <SkeletonGroup label="جارٍ تحميل بيانات المنشأة" className="mydocs-card profile-prompt">
        <Skeleton width={44} height={44} radius={12} />
        <SkeletonText lineHeight={20} lines={2} lastWidth="70%" />
      </SkeletonGroup>
    );
  }
  if (status === 'error') {
    return (
      <div className="mydocs-alert" role="alert">
        <Icon name="error" size={20} />
        <span>{error?.message || 'تعذر تحميل بيانات المنشأة'}</span>
        <button type="button" className="mydocs-link" onClick={retry}>
          إعادة المحاولة
        </button>
      </div>
    );
  }
  if (data.completion.complete) return null;
  return (
    <Link title="استكمال بيانات منشأتك" to={ROUTES.completeProfile} className="mydocs-card profile-prompt profile-prompt--link">
      <span className="profile-setting__icon profile-setting__icon--orange" aria-hidden="true">
        <Icon name="person_add" size={24} />
      </span>
      <span className="profile-setting__copy">
        <span className="profile-setting__title">استكمال البيانات الناقصة</span>
        <span className="profile-setting__text">اختر نوع الحساب وأضف بيانات شركتك أو نشاطك لتسهيل تجهيز ملفاتك</span>
      </span>
      <span className="profile-prompt__action">
        <span className="profile-prompt__label">إضافة البيانات</span>
        <Icon name="chevron_left" size={20} />
      </span>
    </Link>
  );
}

/**
 * Profile (/profile, signed in). Design: dqa_web_profile_desktop_responsive.html and its mobile
 * version. Everything belongs to the session's own account: GET /api/profile, plus the notification
 * switch, documents and legal pages that already exist on the website.
 */
export default function ProfilePage() {
  useSeoOverride({ title: 'الملف الشخصي', noindex: true });
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const resource = useProfile();
  const { askLogout, logoutDialog } = useLogoutConfirm();
  const { askDeleteAccount, deleteAccountDialog } = useDeleteAccountConfirm();
  const [editing, setEditing] = useState(false);
  /** Set when "استكمال البيانات" sent the user back here after saving. */
  const savedElsewhere = Boolean(location.state?.profileSaved);
  const [toast, setToast] = useState(savedElsewhere ? { text: 'تم حفظ بياناتك بنجاح!', tone: 'success' } : null);

  // Forget the flag, so a refresh does not repeat the message.
  useEffect(() => {
    if (savedElsewhere) navigate(ROUTES.profile, { replace: true, state: null });
  }, [savedElsewhere, navigate]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const name = fullNameOf(user);
  const rows = resource.data ? establishmentRows(resource.data) : [];

  return (
    <SiteLayout>
      <div className="mydocs profile">
        <AccountTabs
          end={
            <button type="button" className="mydocs-btn profile-btn--logout" onClick={askLogout}>
              <Icon name="logout" size={18} />
              <span>تسجيل الخروج</span>
            </button>
          }
        />

        <section className="profile-hero" aria-labelledby="profile-name">
          <div className="profile-hero__main">
            <span className="profile-hero__avatar" aria-hidden="true">
              {initialsOf(user)}
            </span>
            <div className="profile-hero__copy">
              <h1 id="profile-name" className="profile-hero__name">
                {name}
              </h1>
              <p className="profile-hero__contact">
                <span dir="ltr">{user.email}</span>
                <span dir="ltr">{localPhone(user.phone)}</span>
              </p>
            </div>
          </div>
          <button type="button" className="profile-hero__edit" onClick={() => setEditing(true)}>
            <Icon name="edit" size={18} />
            <span>تعديل البيانات</span>
          </button>
        </section>

        <CompletionPrompt resource={resource} />

        <div className="profile-grid">
          <div className="profile-col">
            <section className="mydocs-card">
              <h2 className="profile-title">البيانات الشخصية</h2>
              <dl className="profile-rows">
                <InfoRow icon="person" label="الاسم بالكامل" value={name} />
                <InfoRow icon="call" label="رقم الهاتف" value={localPhone(user.phone)} ltr />
                <InfoRow icon="mail" label="البريد الإلكتروني" value={user.email} ltr />
              </dl>
            </section>

            {rows.length ? (
              <section className="mydocs-card">
                <div className="profile-title-row">
                  <h2 className="profile-title">بيانات المنشأة</h2>
                  <Link title="تعديل بيانات المنشأة" to={ROUTES.completeProfile} className="mydocs-link" aria-label="تعديل بيانات المنشأة">
                    تعديل
                  </Link>
                </div>
                <dl className="profile-rows">
                  {rows.map((row) => (
                    <InfoRow key={row.label} {...row} />
                  ))}
                </dl>
              </section>
            ) : null}
          </div>

          <div className="profile-col">
            <section className="mydocs-card profile-settings">
              <h2 className="profile-title">إعدادات الحساب والأمان</h2>
              <SettingLink to={ROUTES.changePassword} icon="lock" tone="orange" title="تغيير كلمة المرور" text="قم بتحديث كلمة المرور الخاصة بحسابك" />
              <SettingLink to={ROUTES.myDocuments} icon="folder_open" tone="navy" title="مستنداتي" text="عرض وإدارة مستنداتك وملفاتك المحفوظة" />
              {/* Admin accounts are managed by the server's setup script (the API refuses them). */}
              {user.role !== 'admin' ? (
                <button type="button" className="profile-setting profile-setting--danger" onClick={askDeleteAccount}>
                  <span className="profile-setting__icon profile-setting__icon--danger" aria-hidden="true">
                    <Icon name="delete" size={20} />
                  </span>
                  <span className="profile-setting__copy">
                    <span className="profile-setting__title">حذف الحساب</span>
                    <span className="profile-setting__text">حذف حسابك وبياناتك من دقة</span>
                  </span>
                  <Icon name="chevron_left" size={20} className="profile-chevron" />
                </button>
              ) : null}
            </section>

            <section className="mydocs-card profile-preferences">
              <PushToggle id="profile-push" />
              <LegalRows />
            </section>
          </div>
        </div>
      </div>

      <EditProfileDialog
        open={editing}
        user={user}
        onClose={() => setEditing(false)}
        onSave={async (changes) => {
          await resource.save(changes);
          setToast({ text: 'تم حفظ التعديلات بنجاح', tone: 'success' });
        }}
      />
      {logoutDialog}
      {deleteAccountDialog}
      <Toast toast={toast} />
    </SiteLayout>
  );
}
