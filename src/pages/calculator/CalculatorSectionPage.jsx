import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { useCalculatorPage } from '../../features/calculators/calculators-store.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { contactPath, ROUTES } from '../../routes/routeConfig.js';
import NotFoundPage from '../not-found/NotFoundPage.jsx';
import { CatalogError, CatalogLoading } from '../services/ServiceBits.jsx';
import { CalculatorTool } from './CalculatorTools.jsx';

const PAGE_KEYS = ['tax', 'advisor', 'references'];

/**
 * The financial advisor page: the situation question, then one advisor at a time, picked with the
 * chips (the workbook's "القسم / الخدمة المطلوبة" choice).
 */
function AdvisorPage({ tools }) {
  const situation = tools.filter((tool) => tool.kind === 'situation');
  const advisors = tools.filter((tool) => tool.kind === 'advisor');
  const others = tools.filter((tool) => tool.kind !== 'situation' && tool.kind !== 'advisor');
  const [selected, setSelected] = useState(null);
  const current = advisors.find((tool) => tool.key === selected) ?? advisors[0];

  return (
    <>
      {situation.map((tool) => (
        <CalculatorTool key={tool.key} tool={tool} />
      ))}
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

/**
 * One page of "الآلة الحاسبة" (/calculator/tax | advisor | references): its visible tools in the
 * Dashboard order, from GET /api/calculators/pages/:key. Results come from the backend.
 */
export default function CalculatorSectionPage() {
  const { pageKey } = useParams();
  if (!PAGE_KEYS.includes(pageKey)) return <NotFoundPage />;
  return <SectionContent key={pageKey} pageKey={pageKey} />;
}

function SectionContent({ pageKey }) {
  const { data, loading, error, retry } = useCalculatorPage(pageKey);
  const page = data?.page;
  const tools = data?.tools ?? [];
  const settings = data?.settings;

  let content;
  if (loading && !data) content = <CatalogLoading label="جارٍ التحميل…" count={3} />;
  else if (error && !data) content = error?.status === 404 ? <NotFoundBody /> : <CatalogError error={error} onRetry={retry} />;
  else if (pageKey === 'advisor') content = <AdvisorPage tools={tools} />;
  else content = tools.map((tool) => <CalculatorTool key={tool.key} tool={tool} />);

  return (
    <SiteLayout>
      <div className="calc-page">
        <nav className="pricing-crumbs" aria-label="مسار التنقل">
          <Link title="الصفحة الرئيسية لموقع دقة" to={ROUTES.home}>الرئيسية</Link>
          <Icon name="chevron_left" size={14} />
          <Link title="الصفحة الرئيسية للآلة الحاسبة" to={ROUTES.calculator}>{settings?.title || 'الآلة الحاسبة'}</Link>
          <Icon name="chevron_left" size={14} />
          <span aria-current="page">{page?.title ?? ''}</span>
        </nav>

        {page ? (
          <section className="calc-hero calc-hero--page" aria-labelledby="calc-heading">
            <span className="calc-hero__icon" aria-hidden="true">
              <Icon name={page.icon} size={28} />
            </span>
            <div>
              <h1 id="calc-heading" className="calc-hero__title">
                {page.title}
              </h1>
              {page.description ? <p className="calc-hero__text">{page.description}</p> : null}
            </div>
          </section>
        ) : null}

        <div className="calc-tools">{content}</div>

        {settings?.disclaimer ? (
          <p className="calc-disclaimer">
            <Icon name="info" size={18} />
            {settings.disclaimer}
          </p>
        ) : null}

        <div className="calc-actions">
          <Link title="عرض كل حاسبات دقة" to={ROUTES.calculator} className="site-button site-button--soft">
            <Icon name="arrow_forward" size={18} />
            كل الحاسبات
          </Link>
          <Link title="طلب استشارة من مكتب دقة حول هذه الحسابات" to={contactPath({ topic: 'consultation' })} className="site-button site-button--primary">
            <Icon name="headset_mic" size={18} />
            تواصل مع مكتب دقة
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}

function NotFoundBody() {
  return (
    <div className="svc-state">
      <Icon name="folder_open" size={28} />
      <p className="svc-state__title">هذه الصفحة غير متاحة حالياً</p>
      <Link title="الرجوع إلى صفحة الآلة الحاسبة" to={ROUTES.calculator} className="site-button site-button--primary">
        العودة للآلة الحاسبة
      </Link>
    </div>
  );
}
