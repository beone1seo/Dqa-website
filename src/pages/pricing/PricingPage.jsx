import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { formatPrice, usePricing } from '../../features/pricing/pricing-store.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { contactPath, ROUTES } from '../../routes/routeConfig.js';
import { CatalogEmpty, CatalogError, CatalogLoading } from '../services/ServiceBits.jsx';

/** The contact form with the quotation request selected. */
const CONTACT = contactPath({ topic: 'quote' });

/** One price row of a "list" section. */
function PriceRow({ item, currency }) {
  return (
    <div className="pricing-row">
      <span className="pricing-row__title">
        {item.title}
        {item.note ? <span className="pricing-row__note">{item.note}</span> : null}
      </span>
      <span className="pricing-row__price">{[formatPrice(item.amount, currency), item.period].filter(Boolean).join(' ')}</span>
    </div>
  );
}

/** One package card of a "cards" section (monthly packages); a badge highlights it. */
function PriceCard({ item, currency }) {
  return (
    <article className={`pricing-card${item.badge ? ' is-featured' : ''}`}>
      <div className="pricing-card__head">
        {item.badge ? <span className="pricing-card__badge">{item.badge}</span> : null}
        <h3 className="pricing-card__title">{item.title}</h3>
        {item.note ? <p className="pricing-card__note">{item.note}</p> : null}
      </div>
      <p className="pricing-card__price">
        {formatPrice(item.amount, currency)}
        {item.period ? <span className="pricing-card__period">{item.period}</span> : null}
      </p>
    </article>
  );
}

/** Right above the price tables, always visible: the prices are minimum fees, not final ones. */
function MinimumFeesNotice() {
  return (
    <div className="pricing-minimum" role="note">
      <Icon name="info" size={24} />
      <div className="pricing-minimum__copy">
        <p className="pricing-minimum__label">الحد الأدنى للأتعاب</p>
        <p className="pricing-minimum__text">الأسعار الموضحة تمثل الحد الأدنى للأتعاب، وليست أسعارًا ثابتة أو نهائية.</p>
      </div>
    </div>
  );
}

/**
 * "أسعارنا" (design reference dqa_web_pricing_desktop_responsive.html): intro banner, a filter chip
 * per section with "فتح جميع الأقسام", the sections as accordions (rows, or package cards), and the
 * "اطلب عرض سعر" call to action. Every text and price comes from GET /api/pricing (managed in
 * "إدارة الأسعار"), except the fixed minimum fees notice.
 */
export default function PricingPage() {
  const { data, loading, error, retry } = usePricing();
  const settings = data?.settings;
  const sections = useMemo(() => data?.sections ?? [], [data]);

  /** 'all' or a section id. */
  const [filter, setFilter] = useState('all');
  /** Sections opened / closed by the visitor; all are closed to start with. */
  const [toggled, setToggled] = useState({});
  const isOpen = (section) => toggled[section.id] ?? false;
  const visible = filter === 'all' ? sections : sections.filter((section) => section.id === filter);
  const allOpen = visible.length > 0 && visible.every(isOpen);

  const toggle = (section) => setToggled((current) => ({ ...current, [section.id]: !isOpen(section) }));
  const setAll = (open) => setToggled(Object.fromEntries(sections.map((section) => [section.id, open])));
  const choose = (id) => {
    setFilter(id);
    // Choosing one section opens it.
    if (id !== 'all') setToggled((current) => ({ ...current, [id]: true }));
  };

  let content;
  if (loading && !data) content = <CatalogLoading label="جارٍ تحميل الأسعار…" count={4} />;
  else if (error && !data) content = <CatalogError error={error} onRetry={retry} />;
  else if (sections.length === 0) content = <CatalogEmpty title="لا توجد أسعار منشورة حالياً" text="تواصل مع فريق دقة لمعرفة تكلفة الخدمة المناسبة لك." />;
  else {
    content = (
      <>
        <div className="pricing-controls">
          <div className="pricing-chips" role="group" aria-label="تصفية فئات الأسعار">
            <button type="button" className={`pricing-chip${filter === 'all' ? ' is-active' : ''}`} aria-pressed={filter === 'all'} onClick={() => choose('all')}>
              عرض جميع الفئات
            </button>
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className={`pricing-chip${filter === section.id ? ' is-active' : ''}`}
                aria-pressed={filter === section.id}
                onClick={() => choose(section.id)}>
                {section.shortTitle || section.title}
              </button>
            ))}
          </div>
          <button type="button" className="pricing-toggle-all" onClick={() => setAll(!allOpen)}>
            {allOpen ? 'إغلاق الأقسام' : 'فتح جميع الأقسام'}
          </button>
        </div>

        <MinimumFeesNotice />

        {visible.map((section) => {
          const open = isOpen(section);
          const bodyId = `pricing-body-${section.id}`;
          return (
            <section key={section.id} className="pricing-cat" aria-labelledby={`pricing-title-${section.id}`}>
              <button type="button" className="pricing-cat__head" aria-expanded={open} aria-controls={bodyId} onClick={() => toggle(section)}>
                <span className="pricing-cat__label">
                  <span className={`pricing-cat__icon pricing-cat__icon--${section.tone}`} aria-hidden="true">
                    <Icon name={section.icon} size={24} />
                  </span>
                  <span id={`pricing-title-${section.id}`} className="pricing-cat__title">
                    {section.title}
                  </span>
                </span>
                <Icon name={open ? 'expand_less' : 'expand_more'} size={24} className="pricing-cat__chevron" />
              </button>
              {open ? (
                <div id={bodyId} className={`pricing-cat__body pricing-cat__body--${section.layout}`}>
                  {section.items.map((item) =>
                    section.layout === 'cards' ? (
                      <PriceCard key={item.id} item={item} currency={settings?.currency} />
                    ) : (
                      <PriceRow key={item.id} item={item} currency={settings?.currency} />
                    ),
                  )}
                </div>
              ) : null}
            </section>
          );
        })}
      </>
    );
  }

  return (
    <SiteLayout>
      <div className="pricing-page">
        <nav className="pricing-crumbs" aria-label="مسار التنقل">
          <Link title="العودة إلى الصفحة الرئيسية من صفحة الأسعار" to={ROUTES.home}>الرئيسية</Link>
          <Icon name="chevron_left" size={14} />
          <span aria-current="page">أسعارنا</span>
        </nav>

        {settings ? (
          <section className="pricing-hero" aria-labelledby="pricing-heading">
            <div className="pricing-hero__main">
              {settings.badge || settings.tagline ? (
                <div className="pricing-hero__chips">
                  {settings.badge ? <span className="pricing-hero__badge">{settings.badge}</span> : null}
                  {settings.tagline ? <span className="pricing-hero__tagline">{settings.tagline}</span> : null}
                </div>
              ) : null}
              <h1 id="pricing-heading" className="pricing-hero__title">
                {settings.heading || 'أسعارنا'}
              </h1>
              {settings.intro ? <p className="pricing-hero__text">{settings.intro}</p> : null}
            </div>
            {settings.note ? (
              <div className="pricing-hero__note">
                <Icon name="info" size={24} />
                <p>{settings.note}</p>
              </div>
            ) : null}
          </section>
        ) : (
          <h1 className="visually-hidden">أسعارنا</h1>
        )}

        {content}

        {settings && (settings.ctaTitle || settings.ctaLabel) ? (
          <section className="pricing-cta" aria-labelledby="pricing-cta-title">
            <div className="pricing-cta__copy">
              <h2 id="pricing-cta-title" className="pricing-cta__title">
                {settings.ctaTitle}
              </h2>
              {settings.ctaText ? <p className="pricing-cta__text">{settings.ctaText}</p> : null}
            </div>
            {settings.ctaLabel ? (
              <Link title={`${settings.ctaLabel}: تواصل مع مكتب دقة لعرض سعر`} to={CONTACT} className="pricing-cta__action">
                <span>{settings.ctaLabel}</span>
                <Icon name="arrow_back" size={18} />
              </Link>
            ) : null}
          </section>
        ) : null}
      </div>
    </SiteLayout>
  );
}
