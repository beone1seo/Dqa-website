import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { SearchInput } from '../../components/ui/SearchInput.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { useServiceTree } from '../../features/catalog/catalog-store.js';
import { filterServices, servicePath } from '../../features/catalog/catalog-utils.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { CatalogEmpty, CatalogError, CatalogLoading, ServiceVisual, SubServiceCard, usesImage } from './ServiceBits.jsx';

/** Sub-services of an expanded service, nested to any depth (each level indented under its parent). */
function NestedRows({ nodes, path }) {
  return (
    <div className="svc-acc__rows">
      {nodes.map((child) => {
        const childPath = [...path, child.slug];
        return (
          <div key={child.slug} className="svc-acc__row">
            <SubServiceCard node={child} to={servicePath(childPath)} compact />
            {child.children.length ? (
              <div className="svc-acc__nested">
                <NestedRows nodes={child.children} path={childPath} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/**
 * "جميع الخدمات" (website version of references 12 collapsed / 13 expanded): searchable list of
 * every active service from the backend. The + of a card shows its sub-services inline (one card
 * open at a time); each sub-service opens its own page. Content comes only from the API.
 */
export default function ServicesPage() {
  const { data, loading, error, retry } = useServiceTree();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const services = useMemo(() => filterServices(data ?? [], deferredQuery), [data, deferredQuery]);
  const [expanded, setExpanded] = useState(null);
  const anyExpanded = services.some((service) => service.slug === expanded);

  let content;
  if (loading && !data) content = <CatalogLoading label="جارٍ تحميل الخدمات…" />;
  else if (error && !data) content = <CatalogError error={error} onRetry={retry} />;
  else if ((data ?? []).length === 0) content = <CatalogEmpty title="لا توجد خدمات متاحة حالياً" text="ستظهر خدمات دقة هنا فور إضافتها." />;
  else if (services.length === 0) content = <CatalogEmpty title="لا توجد خدمات مطابقة لبحثك" text="جرّب كلمة أخرى." />;
  else {
    content = (
      <ul className="svc-list">
        {services.map((service) => {
          const open = service.slug === expanded;
          const panelId = `svc-panel-${service.slug}`;
          const hasChildren = service.children.length > 0;
          return (
            <li key={service.slug} className={`svc-acc${open ? ' is-open' : ''}`}>
              <button
                type="button"
                className="svc-acc__header"
                aria-expanded={hasChildren ? open : undefined}
                aria-controls={hasChildren ? panelId : undefined}
                onClick={() => setExpanded(open ? null : service.slug)}>
                <span className={`svc-acc__icon${usesImage(service) ? ' svc-acc__icon--image' : ''}`} aria-hidden="true">
                  <ServiceVisual node={service} size={22} />
                </span>
                <span className="svc-acc__copy">
                  {service.category ? <span className="svc-acc__category">{service.category}</span> : null}
                  <span className="svc-acc__title">{service.title}</span>
                  {service.subtitle ? <span className="svc-acc__subtitle">{service.subtitle}</span> : null}
                  {service.description ? <span className="svc-acc__text">{service.description}</span> : null}
                </span>
                <span className="svc-acc__toggle" aria-hidden="true">
                  <Icon name={open ? 'remove' : 'add'} size={20} />
                </span>
              </button>
              {open ? (
                <div id={panelId} className="svc-acc__panel">
                  {hasChildren ? (
                    <>
                      <p className="svc-acc__panel-heading">{service.subServicesHeading || 'الخدمات الفرعية:'}</p>
                      <NestedRows nodes={service.children} path={[service.slug]} />
                    </>
                  ) : null}
                  <Link className="svc-acc__open" to={servicePath([service.slug])}>
                    عرض صفحة الخدمة
                    <Icon name="arrow_back" size={18} className="svc-arrow" />
                  </Link>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <SiteLayout>
      <title>جميع الخدمات | دقة للحلول المالية والمراجعة</title>
      <div className="svc-page">
        <div className="svc-container svc-stack">
          <header className="svc-heading">
            <h1 className="svc-heading__title">جميع الخدمات</h1>
            <p className="svc-heading__text">
              {anyExpanded ? 'اضغط على + لعرض الخدمات الفرعية مباشرة.' : 'اكتشف خدمات دقة واختر الخدمة المناسبة ليك.'}
            </p>
          </header>
          <div className="svc-search">
            <SearchInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن خدمة..." aria-label="ابحث عن خدمة" />
          </div>
          {content}
        </div>
      </div>
    </SiteLayout>
  );
}
