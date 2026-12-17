import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { IndicativePrice } from '../../components/shared/IndicativePrice.jsx';
import { SearchInput } from '../../components/ui/SearchInput.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { useServiceTree } from '../../features/catalog/catalog-store.js';
import { filterServices, servicePath } from '../../features/catalog/catalog-utils.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { SiteButtons, SiteHeroImage, SiteHeroStatus, SiteHeroText, SitePageSections } from '../../features/content-pages/SitePageParts.jsx';
import { useSitePage } from '../../features/content-pages/site-pages-store.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { CatalogEmpty, CatalogError, CatalogLoading, ServiceVisual } from './ServiceBits.jsx';
import { usesImage } from './service-visual.js';
import { subServicesCount } from './service-counts.js';

/** One sub-service card; its own sub-services (any deeper level) are listed as links. */
function SubServiceTile({ node, path }) {
  return (
    <li className="svd-sub">
      <Link title={`تفاصيل خدمة ${node.title}`} to={servicePath(path)} className="svd-sub__main">
        <span className="svd-sub__head">
          <span className={`svd-sub__icon${usesImage(node) ? ' svd-sub__icon--image' : ''}`} aria-hidden="true">
            <ServiceVisual node={node} size={20} />
          </span>
          <span className="svd-sub__title">{node.listTitle || node.title}</span>
        </span>
        {node.description ? <span className="svd-sub__text">{node.description}</span> : null}
        <IndicativePrice price={node.indicativePrice} />
        <span className="svd-sub__action">
          ابدأ الخدمة
          <Icon name="arrow_back" size={16} />
        </span>
      </Link>
      {node.children.length ? (
        <ul className="svd-sub__nested" aria-label={`الخدمات الفرعية لـ${node.title}`}>
          {node.children.map((child) => (
            <li key={child.slug}>
              <Link title={`خدمة ${child.title}`} to={servicePath([...path, child.slug])}>{child.listTitle || child.title}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** One main service: the header opens / closes its sub-services. */
function ServiceAccordion({ service, open, onToggle }) {
  const panelId = `svc-panel-${service.slug}`;
  const path = [service.slug];
  return (
    <li className={`svd-item${open ? ' is-open' : ''}`}>
      <button type="button" className="svd-item__header" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onToggle}>
        <span className={`svd-item__icon${usesImage(service) ? ' svd-item__icon--image' : ''}`} aria-hidden="true">
          <ServiceVisual node={service} size={28} />
        </span>
        <span className="svd-item__copy">
          <span className="svd-item__meta">
            {service.category ? <span className="svd-item__category">{service.category}</span> : null}
            {service.children.length ? <span className="svd-item__count">{subServicesCount(service.children.length)}</span> : null}
          </span>
          <span className="svd-item__title">{service.title}</span>
          {service.subtitle ? <span className="svd-item__subtitle">{service.subtitle}</span> : null}
          {service.description ? <span className="svd-item__text">{service.description}</span> : null}
        </span>
        <span className="svd-item__toggle" aria-hidden="true">
          <Icon name={open ? 'remove' : 'add'} size={24} />
        </span>
      </button>
      {open ? (
        <div id={panelId} className="svd-item__panel">
          <div className="svd-item__panel-head">
            {service.children.length ? <p className="svd-item__heading">{service.subServicesHeading || `الخدمات الفرعية لـ${service.title}:`}</p> : null}
            <Link title={`كل الخدمات الفرعية لخدمة ${service.title}`} className="svd-item__open" to={servicePath(path)}>
              {`عرض دليل ${service.title} الكامل`}
              <Icon name="arrow_back" size={16} />
            </Link>
          </div>
          {service.children.length ? (
            <ul className="svd-subs">
              {service.children.map((child) => (
                <SubServiceTile key={child.slug} node={child} path={[...path, child.slug]} />
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export default function ServicesPage() {
  const { data, loading, error, retry } = useServiceTree();
  // Header and extra sections from "إدارة الصفحات" (page "services").
  const managed = useSitePage('services');
  const hero = managed.data?.hero;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const deferredQuery = useDeferredValue(query);
  const all = useMemo(() => data ?? [], [data]);
  const categories = useMemo(() => [...new Set(all.map((service) => service.category).filter(Boolean))], [all]);
  // A category that no longer exists after a refresh falls back to all the services.
  const activeCategory = categories.includes(category) ? category : '';
  const services = useMemo(
    () => filterServices(all, deferredQuery).filter((service) => !activeCategory || service.category === activeCategory),
    [all, deferredQuery, activeCategory],
  );
  /** Slug of the open service; null = all closed (nothing opens by itself). */
  const [openSlug, setOpenSlug] = useState(null);

  const pickCategory = (value, event) => {
    setCategory(value);
    setOpenSlug(null);
    // Phones: the categories are a horizontal slider; bring a partly hidden one fully into view.
    event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  };

  let content;
  if (loading && !data) content = <CatalogLoading label="جارٍ تحميل الخدمات…" />;
  else if (error && !data) content = <CatalogError error={error} onRetry={retry} />;
  else if (all.length === 0) content = <CatalogEmpty title="لا توجد خدمات متاحة حالياً" text="ستظهر خدمات دقة هنا فور إضافتها." />;
  else if (services.length === 0) content = <CatalogEmpty title="لا توجد خدمات مطابقة لبحثك" text="جرّب كلمة أخرى أو تصنيفاً آخر." />;
  else {
    content = (
      <ul className="svd-list">
        {services.map((service) => (
          <ServiceAccordion
            key={service.slug}
            service={service}
            open={service.slug === openSlug}
            onToggle={() => setOpenSlug(service.slug === openSlug ? null : service.slug)}
          />
        ))}
      </ul>
    );
  }

  return (
    <SiteLayout>
      <div className="svc-page svd-page">
        <header className="svd-hero">
          <div className="svd-container svd-hero__inner">
            <nav className="svd-crumbs" aria-label="مسار التنقل">
              <Link title="العودة إلى الصفحة الرئيسية من دليل الخدمات" to={ROUTES.home}>الرئيسية</Link>
              <span aria-hidden="true">›</span>
              <span aria-current="page">جميع الخدمات والخدمات الفرعية</span>
            </nav>
            <div className="svd-hero__row">
              <div className="svd-hero__copy">
                {hero ? (
                  <>
                    {hero.badge ? <span className="sp-badge">{hero.badge}</span> : null}
                    <h1 className="svd-hero__title">{hero.title}</h1>
                    <SiteHeroText hero={hero} subtitleClass="svd-hero__text" />
                  </>
                ) : (
                  <SiteHeroStatus resource={managed} tone="light" />
                )}
              </div>
              <div className="svd-hero__search">
                <SearchInput
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="ابحث عن خدمة أو خدمة فرعية..."
                  aria-label="ابحث عن خدمة أو خدمة فرعية"
                />
              </div>
            </div>
            <div className="svd-filters">
              {categories.length ? (
                <div className="svd-pills" role="group" aria-label="تصنيف الخدمات">
                  <button type="button" className={`svd-pill${activeCategory ? '' : ' is-active'}`} aria-pressed={!activeCategory} onClick={(event) => pickCategory('', event)}>
                    {`الكل (${all.length})`}
                  </button>
                  {categories.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={`svd-pill${activeCategory === name ? ' is-active' : ''}`}
                      aria-pressed={activeCategory === name}
                      onClick={(event) => pickCategory(name, event)}>
                      {name}
                    </button>
                  ))}
                </div>
              ) : null}
              <SiteButtons buttons={hero?.buttons} className="sp-buttons sp-buttons--inline" classOf={() => 'svd-check'} />
            </div>
            <SiteHeroImage image={hero?.image} />
          </div>
        </header>
        <div className="svd-container svd-body">{content}</div>
        <SitePageSections page={managed.data} className="svd-container" />
      </div>
    </SiteLayout>
  );
}
