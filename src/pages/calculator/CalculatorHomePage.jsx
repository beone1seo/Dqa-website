import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { useCalculatorsIndex } from '../../features/calculators/calculators-store.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { calculatorPagePath, contactPath, ROUTES } from '../../routes/routeConfig.js';
import { CatalogEmpty, CatalogError, CatalogLoading } from '../services/ServiceBits.jsx';

/**
 * "الآلة الحاسبة": entry point of the calculator system (DQA_Dynamic_Client_System_v13.xlsx). One
 * card per visible page (الحاسبات الضريبية, المستشار المالي, المراجع المالية والضريبية), in the order
 * set in "إدارة الآلة الحاسبة"; every text comes from GET /api/calculators.
 */
export default function CalculatorHomePage() {
  const { data, loading, error, retry } = useCalculatorsIndex();
  const settings = data?.settings;
  const pages = data?.pages ?? [];

  let content;
  if (loading && !data) content = <CatalogLoading label="جارٍ تحميل الآلة الحاسبة…" count={3} />;
  else if (error && !data) content = <CatalogError error={error} onRetry={retry} />;
  else if (pages.length === 0) content = <CatalogEmpty title="لا توجد حاسبات متاحة حالياً" text="تواصل مع فريق دقة لمساعدتك في حالتك." />;
  else {
    content = (
      <div className="calc-hub">
        {pages.map((page) => (
          <Link title={`فتح ${page.title}`} key={page.key} to={calculatorPagePath(page.key)} className="calc-hub__card">
            <span className="calc-hub__icon" aria-hidden="true">
              <Icon name={page.icon} size={28} />
            </span>
            <span className="calc-hub__title">{page.title}</span>
            {page.description ? <span className="calc-hub__desc">{page.description}</span> : null}
            <ul className="calc-hub__tools">
              {page.tools.map((tool) => (
                <li key={tool.key}>{tool.title}</li>
              ))}
            </ul>
            <span className="calc-hub__go">
              افتح الصفحة
              <Icon name="arrow_back" size={18} />
            </span>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <SiteLayout>
      <div className="calc-page">
        <nav className="pricing-crumbs" aria-label="مسار التنقل">
          <Link title="العودة إلى الصفحة الرئيسية من الآلة الحاسبة" to={ROUTES.home}>الرئيسية</Link>
          <Icon name="chevron_left" size={14} />
          <span aria-current="page">{settings?.title || 'الآلة الحاسبة'}</span>
        </nav>

        <section className="calc-hero" aria-labelledby="calc-heading">
          <h1 id="calc-heading" className="calc-hero__title">
            {settings?.title || 'الآلة الحاسبة'}
          </h1>
          {settings?.intro ? <p className="calc-hero__text">{settings.intro}</p> : null}
          {settings?.disclaimer ? (
            <p className="calc-hero__note">
              <Icon name="info" size={20} />
              {settings.disclaimer}
            </p>
          ) : null}
        </section>

        {content}

        <section className="pricing-cta" aria-labelledby="calc-cta-title">
          <div className="pricing-cta__copy">
            <h2 id="calc-cta-title" className="pricing-cta__title">
              محتاج رأي متخصص في حالتك؟
            </h2>
            <p className="pricing-cta__text">تواصل مع فريق دقة لمراجعة النتائج وتحديد الإجراء المناسب.</p>
          </div>
          <Link title="احجز استشارة لمراجعة نتائج حساباتك" to={contactPath({ topic: 'consultation' })} className="pricing-cta__action">
            <span>احجز استشارتك</span>
            <Icon name="arrow_back" size={18} />
          </Link>
        </section>
      </div>
    </SiteLayout>
  );
}
