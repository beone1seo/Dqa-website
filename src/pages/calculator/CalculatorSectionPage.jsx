import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { useCalculatorPage, useCalculatorsIndex } from '../../features/calculators/calculators-store.js';
import { SiteButtons, SiteHeroImage, SiteHeroStatus, SiteHeroText, SitePageSections } from '../../features/content-pages/SitePageParts.jsx';
import { useSitePage } from '../../features/content-pages/site-pages-store.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { calculatorPagePath, ROUTES } from '../../routes/routeConfig.js';
import NotFoundPage from '../not-found/NotFoundPage.jsx';
import { CatalogError, CatalogLoading } from '../services/ServiceBits.jsx';
import { CalculatorTool } from './CalculatorTools.jsx';

/**
 * Each calculator page is its own website page, with its own header and extra sections in
 * "إدارة الصفحات": الآلة الحاسبة (tax), المستشار المالي (advisor), المراجع المالية والضريبية (references).
 */
const SITE_PAGE_OF = { tax: 'calculator-tax', advisor: 'financial-advisor', references: 'financial-references' };
const PAGE_KEYS = Object.keys(SITE_PAGE_OF);

function AdvisorPage({ tools }) {
  const advisors = tools.filter((tool) => tool.kind === 'advisor');
  const others = tools.filter((tool) => tool.kind !== 'situation' && tool.kind !== 'advisor');
  const [selected, setSelected] = useState(null);
  const current = advisors.find((tool) => tool.key === selected) ?? advisors[0];

  return (
    <>
      {advisors.length > 1 ? (
        <div className="pricing-chips calc-chips" role="tablist" aria-label="اختر القسم المطلوب">
          {advisors.map((tool) => (
            <button
              key={tool.key}
              type="button"
              role="tab"
              aria-selected={current?.key === tool.key}
              className={`pricing-chip${current?.key === tool.key ? ' is-active' : ''}`}
              onClick={() => setSelected(tool.key)}>
              {tool.title}
            </button>
          ))}
        </div>
      ) : null}
      {/* Keyed by tool: switching advisor starts with empty answers. */}
      {current ? <CalculatorTool key={current.key} tool={current} /> : null}
      {others.map((tool) => (
        <CalculatorTool key={tool.key} tool={tool} />
      ))}
    </>
  );
}

export default function CalculatorSectionPage() {
  const { pageKey } = useParams();
  if (!PAGE_KEYS.includes(pageKey)) return <NotFoundPage />;
  return <SectionContent key={pageKey} pageKey={pageKey} />;
}

/** Links to the other calculator pages (their names and visibility from "إدارة الآلة الحاسبة"). */
function RelatedPages({ pageKey }) {
  const pages = (useCalculatorsIndex().data?.pages ?? []).filter((page) => page.key !== pageKey);
  if (!pages.length) return null;
  return (
    <nav className="pricing-chips calc-chips calc-related" aria-label="صفحات ذات صلة">
      {pages.map((page) => (
        <Link key={page.key} title={`فتح صفحة ${page.title}`} to={calculatorPagePath(page.key)} className="pricing-chip">
          {page.icon ? <Icon name={page.icon} size={18} /> : null}
          <span>{page.title}</span>
        </Link>
      ))}
    </nav>
  );
}

function SectionContent({ pageKey }) {
  const { data, loading, error, retry } = useCalculatorPage(pageKey);
  const managed = useSitePage(SITE_PAGE_OF[pageKey]);
  const hero = managed.data?.hero;
  const page = data?.page;
  const tools = data?.tools ?? [];
  const settings = data?.settings;
  const missing = error?.status === 404 && !data;

  let content;
  if (loading && !data) content = <CatalogLoading label="جارٍ التحميل…" count={3} />;
  else if (error && !data) content = missing ? <NotFoundBody /> : <CatalogError error={error} onRetry={retry} />;
  else if (pageKey === 'advisor') content = <AdvisorPage tools={tools} />;
  else content = tools.map((tool) => <CalculatorTool key={tool.key} tool={tool} />);

  return (
    <SiteLayout>
      <div className="calc-page">
        <nav className="pricing-crumbs" aria-label="مسار التنقل">
          <Link title="الصفحة الرئيسية لموقع دقة" to={ROUTES.home}>الرئيسية</Link>
          <Icon name="chevron_left" size={14} />
          <span aria-current="page">{hero?.title ?? ''}</span>
        </nav>

        {missing ? null : hero ? (
          <section className="calc-hero calc-hero--page" aria-labelledby="calc-heading">
            {page?.icon ? (
              <span className="calc-hero__icon" aria-hidden="true">
                <Icon name={page.icon} size={28} />
              </span>
            ) : null}
            <div className="calc-hero__copy">
              {hero.badge ? <span className="sp-badge">{hero.badge}</span> : null}
              <h1 id="calc-heading" className="calc-hero__title">
                {hero.title}
              </h1>
              <SiteHeroText hero={hero} subtitleClass="calc-hero__text" />
            </div>
            <SiteHeroImage image={hero.image} className="sp-hero-media sp-hero-media--side" />
          </section>
        ) : (
          <section className="calc-hero calc-hero--page">
            <SiteHeroStatus resource={managed} />
          </section>
        )}

        {missing ? null : <RelatedPages pageKey={pageKey} />}

        <div className="calc-tools">{content}</div>

        {settings?.disclaimer ? (
          <p className="calc-disclaimer">
            <Icon name="info" size={18} />
            {settings.disclaimer}
          </p>
        ) : null}

        <SitePageSections page={managed.data} />

        {missing ? null : <SiteButtons buttons={hero?.buttons} className="calc-actions" />}
      </div>
    </SiteLayout>
  );
}

function NotFoundBody() {
  return (
    <div className="svc-state">
      <Icon name="folder_open" size={28} />
      <p className="svc-state__title">هذه الصفحة غير متاحة حالياً</p>
      <Link title="الرجوع إلى الصفحة الرئيسية لموقع دقة" to={ROUTES.home} className="site-button site-button--primary">
        العودة للصفحة الرئيسية
      </Link>
    </div>
  );
}
