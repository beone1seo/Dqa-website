import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

const QUICK_LINKS = [
  { to: ROUTES.services, label: 'خدماتنا' },
  { to: ROUTES.healthCheck, label: 'الفحص السريع' },
  { to: ROUTES.pricing, label: 'أسعارنا' },
];

/** The confused calculator of the design (its own SVG artwork). */
function LostCalculator() {
  return (
    <svg className="nf-art" viewBox="0 0 340 230" fill="none" role="img" aria-label="404">
      <rect x="20" y="16" width="300" height="198" rx="24" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <g transform="rotate(14 252 54)" strokeLinecap="round">
        <rect x="228" y="28" width="48" height="60" rx="6" fill="#F4F6F9" stroke="#142B4F" strokeWidth="2.5" />
        <path d="M237 42H267" stroke="#F28C28" strokeWidth="3" />
        <path d="M237 53H261M237 63H255" stroke="#94A3B8" strokeWidth="2.5" />
      </g>
      <rect x="122" y="36" width="96" height="104" rx="16" fill="#142B4F" />
      <rect x="134" y="48" width="72" height="32" rx="8" fill="#FFFFFF" />
      <circle cx="156" cy="64" r="7.5" fill="#F4F6F9" stroke="#142B4F" strokeWidth="2" />
      <circle cx="158" cy="62" r="3" fill="#142B4F" />
      <circle cx="184" cy="64" r="7.5" fill="#F4F6F9" stroke="#142B4F" strokeWidth="2" />
      <circle cx="181" cy="66" r="3" fill="#142B4F" />
      <path d="M148 53Q156 49 164 53M161 73Q170 69 179 73" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round" />
      <text x="86" y="64" fill="#F28C28" fontSize="32" fontWeight="800">
        ?
      </text>
      <text x="68" y="92" fill="#142B4F" fillOpacity="0.35" fontSize="22" fontWeight="800">
        ?
      </text>
      <g fill="#FFFFFF" fillOpacity="0.25">
        <rect x="136" y="92" width="18" height="11" rx="3" />
        <rect x="161" y="92" width="18" height="11" rx="3" />
        <rect x="186" y="92" width="18" height="11" rx="3" fill="#F28C28" fillOpacity="1" />
        <rect x="136" y="110" width="18" height="11" rx="3" />
        <rect x="161" y="110" width="18" height="11" rx="3" />
        <rect x="186" y="110" width="18" height="11" rx="3" />
      </g>
      <text x="170" y="188" textAnchor="middle" fill="#142B4F" fontSize="44" fontWeight="800" letterSpacing="8">
        404
      </text>
    </svg>
  );
}

/**
 * Not found (design dqa_web_404_desktop (1).html): an address that matches no route, no published page
 * and no old address. Kept out of search results.
 */
export default function NotFoundPage() {
  useSeoOverride({ explicitTitle: 'الصفحة غير موجودة', noindex: true });
  return (
    <SiteLayout>
      <div className="nf">
        <div className="nf__grid">
          <div className="nf__copy">
            <span className="nf__accent" aria-hidden="true" />
            <h1 className="nf__title">يبدو أن هذه الصفحة تاهت في الدفاتر!</h1>
            <p className="nf__text">
              قلبنا الميزانية وفتّشنا كل الملفات، بس الصفحة دي قررت تاخد إجازة ومش لاقيينها. ارجع للصفحة الرئيسية أو استكشف خدماتنا مباشرة.
            </p>
            <div className="nf__actions">
              <Link title="الرجوع إلى الصفحة الرئيسية لدقة" to={ROUTES.home} className="nf__btn nf__btn--primary">
                <Icon name="home" size={20} />
                <span>العودة للصفحة الرئيسية</span>
              </Link>
              <Link title="أخبرنا بما كنت تبحث عنه" to={ROUTES.contact} className="nf__btn nf__btn--soft">
                تواصل معنا
              </Link>
            </div>
            <nav className="nf__links" aria-label="روابط قد تهمك">
              <span className="nf__links-title">روابط قد تهمك:</span>
              <div className="nf__links-list">
                {QUICK_LINKS.map((link) => (
                  <Link title={`الانتقال إلى ${link.label}`} key={link.to} to={link.to}>
                    <span>{link.label}</span>
                    <Icon name="arrow_back" size={16} />
                  </Link>
                ))}
              </div>
            </nav>
          </div>
          <div className="nf__visual">
            <LostCalculator />
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
