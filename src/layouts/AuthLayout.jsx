import { Link } from 'react-router-dom';

import changePasswordHero from '../assets/auth/auth-change-password-hero.jpg';
import loginHero from '../assets/auth/auth-login-hero.webp';
import registerHero from '../assets/auth/auth-register-hero.webp';
import securityHero from '../assets/auth/auth-security-hero.webp';
import { BrandLockup } from '../components/shared/BrandLockup.jsx';
import { LegalLinks } from '../components/shared/LegalLinks.jsx';
import { Icon } from '../design-system/Icon.jsx';

/**
 * Marketing panel content per hero (design references 40-41). Static brand copy, no data.
 * `security` serves forgot password, OTP verification and reset; `changePassword` the signed-in change.
 */
const SHOWCASE = {
  login: {
    image: loginHero,
    position: '22% center',
    badge: 'بوابة عملاء دقة',
    headline: 'إدارة مالية وضريبية دقيقة لشركتك في مكان واحد',
    body: 'تابع حالة ملفاتك الضريبية، استعرض مستنداتك المعتمدة، وتواصل مباشرة مع مستشاري مكتب دقة بكل أمان.',
    points: [
      { icon: 'verified_user', text: 'إشراف مباشر من محاسب قانوني مسجل' },
      { icon: 'folder_open', text: 'حفظ وتنظيم آمن لجميع مستندات شركتك' },
      { icon: 'notifications_active', text: 'تنبيهات دورية بمواعيد الإقرارات والالتزامات' },
    ],
  },
  register: {
    image: registerHero,
    position: '40% center',
    badge: 'ابدأ مع مكتب دقة',
    headline: 'منظومة متكاملة لحماية أعمالك من مخاطر الفحص والغرامات',
    body: 'سواء كنت تؤسس شركة جديدة أو تدير نشاطاً قائماً، يمنحك حساب دقة متابعة دقيقة لكل التزاماتك القانونية والضريبية.',
    points: [
      { icon: 'fact_check', text: 'فحص سريع لتحديد الخدمة الأنسب لنشاطك' },
      { icon: 'receipt_long', text: 'وضوح تام في الأتعاب والخطوات منذ البداية' },
    ],
  },
  security: {
    image: securityHero,
    position: 'center',
    badge: 'حماية الحساب',
    headline: 'حسابك ومستنداتك المالية في أمان تام',
    body: 'نتحقق من هويتك عبر رمز يُرسل إلى بريدك الإلكتروني قبل أي تغيير على حسابك، حفاظاً على سرية بياناتك.',
    points: [
      { icon: 'lock', text: 'رموز تحقق مؤقتة صالحة لفترة محدودة' },
      { icon: 'shield', text: 'تشفير كامل لبيانات الدخول وكلمات المرور' },
    ],
  },
  changePassword: {
    image: changePasswordHero,
    position: 'center',
    badge: 'أمان الحساب',
    headline: 'حماية متكاملة لبياناتك ومستندات شركتك المالية',
    body: 'نلتزم في دقة بأعلى معايير الأمان الرقمي لحفظ سرية ملفاتك الضريبية والمحاسبية وضمان وصولك الآمن في كل وقت.',
    points: [
      { icon: 'enhanced_encryption', text: 'تشفير متقدم لكلمات المرور وبيانات الدخول' },
      { icon: 'notifications_active', text: 'تنبيهات فورية عند أي تحديث على إعدادات الأمان' },
      { icon: 'verified_user', text: 'وصول آمن لجميع مستنداتك وطلباتك المعتمدة' },
    ],
  },
};

function Showcase({ hero }) {
  const content = SHOWCASE[hero];
  return (
    <aside className="auth-showcase" aria-hidden="true">
      <div className="auth-showcase__image" style={{ backgroundImage: `url(${content.image})`, backgroundPosition: content.position }} />
      <div className="auth-showcase__content">
        {/* <span className="auth-showcase__badge">
          <span className="auth-showcase__dot" />
          {content.badge}
        </span> */}
        <h2 className="auth-showcase__headline">{content.headline}</h2>
        <p className="auth-showcase__body">{content.body}</p>
        <ul className="auth-showcase__points">
          {content.points.map((point) => (
            <li key={point.text}>
              <Icon name={point.icon} size={18} />
              <span>{point.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/**
 * Shared frame of the website auth pages (design references 40-43): on desktop a split layout,
 * form panel on the right (RTL start) and the navy illustrated showcase on the left; below 1024px
 * the showcase is dropped and the form becomes a single column.
 * `wide` gives the form room for two-column rows (registration). `backTo` adds a header link.
 * `legalPresentation="modal"` (Register) opens the footer's legal documents over the page, so the
 * form in progress stays mounted; the other auth pages open them as normal in-app pages.
 */
export function AuthLayout({ hero, title, subtitle, children, footer, wide = false, backTo, legalPresentation = 'page' }) {
  return (
    <div className="auth-page" dir="rtl" lang="ar">
      <main className="auth-panel">
        <header className="auth-panel__header">
          <BrandLockup />
          {backTo && (
            <Link title={`${backTo.label} (الصفحة السابقة)`} className="auth-back-link" to={backTo.to} replace={backTo.replace}>
              <span>{backTo.label}</span>
              <Icon name="arrow_forward" size={16} />
            </Link>
          )}
        </header>

        <section className={`auth-card${wide ? ' auth-card--wide' : ''}`}>
          <span className="auth-card__accent" aria-hidden="true" />
          <h1 className="auth-card__title">{title}</h1>
          {subtitle && <p className="auth-card__subtitle">{subtitle}</p>}
          <div className="auth-card__form">{children}</div>
          {footer && <div className="auth-card__footer">{footer}</div>}
        </section>

        <footer className="auth-panel__footer">
          <span>© {new Date().getFullYear()} مكتب دقة للحلول المالية والمراجعة</span>
          <LegalLinks presentation={legalPresentation} />
        </footer>
      </main>
      <Showcase hero={hero} />
    </div>
  );
}
