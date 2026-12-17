import heroImage from '../../../assets/home/home-hero.jpg';
import healthCheckImage from '../../../assets/home/home-health-check.jpg';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Skeleton, SkeletonGroup, SkeletonText } from '../../../components/shared/Skeleton.jsx';
import { Icon } from '../../../design-system/Icon.jsx';
import { useServiceTree } from '../../../features/catalog/catalog-store.js';
import { servicePath } from '../../../features/catalog/catalog-utils.js';
import { usePageHref } from '../../../features/content-pages/content-pages-store.js';
import { SiteButtons, SiteHeroStatus, SiteHeroText } from '../../../features/content-pages/SitePageParts.jsx';
import { useSitePage } from '../../../features/content-pages/site-pages-store.js';
import { assetUrl } from '../../../features/catalog/catalog-utils.js';
import { contactPath, ROUTES } from '../../../routes/routeConfig.js';
import { ServiceVisual } from '../../services/ServiceBits.jsx';
import { usesImage } from '../../services/service-visual.js';
import { ABOUT, CONTACT_CTA, HEALTH_CHECK, PRICING, SECTION_IDS, SERVICES, STEPS, WHY } from '../homeContent.js';
import { ArrowIcon, Copy, IconTile, SectionHeading } from './HomeBits.jsx';


const NARROW_HIDDEN = 'home-hide-narrow';

/** Home header: badge, title, texts, buttons and picture from "إدارة الصفحات" (page "home"). */
export function HeroSection({ goToSection }) {
  const resource = useSitePage('home');
  const hero = resource.data?.hero;
  // The design's own picture is shown until one is chosen in the Dashboard (or if it cannot be loaded).
  const chosen = hero?.image?.url ? assetUrl(hero.image.url) : '';
  const [failed, setFailed] = useState('');
  const picture = chosen && chosen !== failed ? chosen : heroImage;
  return (
    <section className="home-hero" aria-labelledby={hero ? 'home-hero-title' : undefined} aria-busy={!hero && resource.loading}>
      <div className="home-container home-hero__grid">
        <div className="home-hero__copy">
          {hero ? (
            <>
              {hero.badge ? (
                <span className="home-pill">
                  <Icon name="verified" size={18} className="home-text-orange" />
                  {hero.badge}
                </span>
              ) : null}
              <h1 id="home-hero-title" className="home-hero__title">{hero.title}</h1>
              <SiteHeroText hero={hero} subtitleClass="home-hero__text" />
              <SiteButtons
                buttons={hero.buttons}
                className="home-hero__actions"
                classOf={(button) => `home-btn home-btn--${button.style === 'primary' ? 'accent' : 'light'} home-btn--lg`}
                iconClass="home-text-orange"
                onSection={goToSection}
                trailing={(button) => (button.style === 'primary' ? <ArrowIcon /> : null)}
              />
            </>
          ) : (
            <SiteHeroStatus resource={resource} tone="light" lines={3} />
          )}
        </div>
        <div className="home-hero__visual">
          <div className="home-navy-card home-hero__card">
            <span className="home-blob home-blob--light" aria-hidden="true" />
            <span className="home-blob home-blob--orange" aria-hidden="true" />
            <div className="home-hero__image">
              <img src={picture} alt={(picture === chosen && hero?.image?.alt) || 'دقة للحلول المالية والمراجعة'} width={1100} height={614} onError={() => setFailed(chosen)} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection() {
  const { data, loading, error, retry } = useServiceTree();
  const services = data ?? [];

  let body;
  if (loading && !data) {
    // Same grid and card frame as the loaded services: icon tile, eyebrow, title, text, action.
    body = (
      <SkeletonGroup label="جارٍ تحميل الخدمات" className="home-grid home-grid--3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="home-card home-card--link home-service">
            <div className="home-card__body">
              <Skeleton width={48} height={48} radius={12} />
              <SkeletonText lineHeight={16} width="35%" />
              <SkeletonText lineHeight={24} width="70%" />
              <SkeletonText lineHeight={23} lines={2} className={NARROW_HIDDEN} />
            </div>
            <SkeletonText lineHeight={21} width="40%" />
          </div>
        ))}
      </SkeletonGroup>
    );
  } else if (error && !data) {
    body = (
      <div className="home-inline-state" role="alert">
        <span>{error.message || 'تعذر تحميل الخدمات'}</span>
        <button type="button" className="home-btn home-btn--outline" onClick={retry}>
          إعادة المحاولة
        </button>
      </div>
    );
  } else if (services.length === 0) {
    body = <p className="home-inline-state">ستظهر خدمات دقة هنا فور إضافتها.</p>;
  } else {
    body = (
      <div className="home-grid home-grid--3">
        {services.map((service, index) => (
          <Link title={`تفاصيل خدمة ${service.title}`} key={service.slug} to={servicePath([service.slug])} className="home-card home-card--link home-service">
            <span className="home-card__body">
              {usesImage(service) ? (
                <span className="home-service__image" aria-hidden="true">
                  <ServiceVisual node={service} />
                </span>
              ) : (
                <IconTile icon={service.icon || 'folder_open'} tone={index % 2 ? 'navy' : 'orange'} />
              )}
              {service.category ? <span className="home-card__eyebrow">{service.category}</span> : null}
              <span className="home-card__title">{service.title}</span>
              {service.subtitle ? <span className="home-card__subtitle">{service.subtitle}</span> : null}
              {service.description ? <span className={`home-card__text ${NARROW_HIDDEN}`}>{service.description}</span> : null}
            </span>
            <span className="home-card__action">
              <Copy long={SERVICES.action} short={SERVICES.actionShort} />
              <ArrowIcon size={18} />
            </span>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <section id={SECTION_IDS.services} tabIndex={-1} className="home-section" aria-labelledby="home-services-title">
      <div className="home-container home-stack">
        <SectionHeading
          title={<span id="home-services-title">{SERVICES.title}</span>}
          text={<Copy long={SERVICES.text} short={SERVICES.textShort} />}
          action={
            <Link title="دليل الخدمات الكامل" to={ROUTES.services} className="home-more">
              <Copy long={SERVICES.more} short={SERVICES.moreShort} />
              <ArrowIcon size={18} />
            </Link>
          }
        />
        {body}
      </div>
    </section>
  );
}

export function HealthCheckSection() {
  return (
    <section id={SECTION_IDS.healthCheck} tabIndex={-1} className="home-section home-section--muted home-section--tight" aria-labelledby="home-check-title">
      <div className="home-container">
        <div className="home-navy-card home-check">
          <div className="home-check__copy">
            <span className="home-badge">
              <Icon name="timer" size={16} />
              {HEALTH_CHECK.badge}
            </span>
            <h2 id="home-check-title" className="home-check__title">{HEALTH_CHECK.title}</h2>
            <p className="home-check__text">{HEALTH_CHECK.text}</p>
            <Link title="ابدأ الفحص الصحي السريع لشركتك الآن" to={ROUTES.healthCheck} className="home-btn home-btn--accent home-btn--lg home-check__action">
              {HEALTH_CHECK.action}
              <ArrowIcon />
            </Link>
          </div>
          <div className="home-check__image">
            <img src={healthCheckImage} alt={HEALTH_CHECK.imageAlt} width={960} height={536} loading="lazy" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function WhySection({ goToSection }) {
  return (
    <section id={SECTION_IDS.why} tabIndex={-1} className="home-section" aria-labelledby="home-why-title">
      <div className="home-container home-stack">
        <SectionHeading
          title={<span id="home-why-title">{WHY.title}</span>}
          text={<Copy long={WHY.text} short={WHY.textShort} />}
          action={
            <a title="الانتقال إلى قسم من نحن" href={`#${SECTION_IDS.about}`} className="home-more home-only-narrow-flex" onClick={goToSection(SECTION_IDS.about)}>
              {WHY.more}
              <ArrowIcon size={18} />
            </a>
          }
        />
        <div className="home-grid home-grid--3">
          {WHY.items.map((item) => (
            <article
              key={item.title}
              className={`home-card home-card--muted${item.wide ? ' home-card--wide' : ''}${item.mobile === false ? ` ${NARROW_HIDDEN}` : ''}`}>
              <IconTile icon={item.icon} tone={item.tone} variant="plain" />
              <h3 className="home-card__title">
                <Copy long={item.title} short={item.short} />
              </h3>
              <p className="home-card__text">
                <Copy long={item.text} short={item.shortText} />
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function StepsSection() {
  return (
    <section id={SECTION_IDS.steps} tabIndex={-1} className="home-section home-section--muted home-section--bordered" aria-labelledby="home-steps-title">
      <div className="home-container home-stack">
        <SectionHeading
          title={<span id="home-steps-title"><Copy long={STEPS.title} short={STEPS.titleShort} /></span>}
          text={<Copy long={STEPS.text} short={STEPS.textShort} />}
        />
        <ol className="home-grid home-grid--4 home-steps">
          {STEPS.items.map((step, index) => (
            <li key={step.title} className="home-card">
              <span className={`home-step__number${index % 2 ? ' is-orange' : ''}`} aria-hidden="true">{index + 1}</span>
              <h3 className="home-card__title">
                <Copy long={step.title} short={step.short} />
              </h3>
              <p className="home-card__text">
                <Copy long={step.text} short={step.shortText} />
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function AboutSection() {
  const pageHref = usePageHref();
  return (
    <section id={SECTION_IDS.about} tabIndex={-1} className="home-section" aria-labelledby="home-about-title">
      <div className="home-container">
        <div className="home-about">
          <div className="home-about__copy">
            <span className="home-card__eyebrow">{ABOUT.eyebrow}</span>
            <h2 id="home-about-title" className="home-heading__title">{ABOUT.title}</h2>
            <p className="home-about__text">{ABOUT.text}</p>
            <Link title="تعرّف على مكتب دقة وفريقه" to={pageHref('about')} className="home-btn home-btn--navy">
              {ABOUT.action}
              <ArrowIcon size={18} />
            </Link>
          </div>
          <ul className="home-about__points">
            {ABOUT.points.map((point) => (
              <li key={point.label}>
                <IconTile icon={point.icon} tone={point.tone} />
                <span>{point.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function PricingSection() {
  return (
    <section id={SECTION_IDS.pricing} tabIndex={-1} className="home-section home-section--muted home-section--top-border" aria-labelledby="home-pricing-title">
      <div className="home-container home-stack">
        <SectionHeading
          title={<span id="home-pricing-title">{PRICING.title}</span>}
          text={<Copy long={PRICING.text} short={PRICING.textShort} />}
          action={
            <Link title="كل باقات وأسعار دقة" to={ROUTES.pricing} className="home-btn home-btn--accent home-pricing__more">
              <Copy long={PRICING.more} short={PRICING.moreShort} />
              <ArrowIcon size={18} />
            </Link>
          }
        />
        <div className="home-grid home-grid--3 home-pricing">
          {PRICING.items.map((item) => (
            <article key={item.title} className={`home-card home-price${item.mobile === false ? ` ${NARROW_HIDDEN}` : ''}`}>
              <div className="home-price__body">
                <span className="home-card__eyebrow">{item.category}</span>
                <h3 className="home-card__title">
                  <Copy long={item.title} short={item.short} />
                </h3>
                <p className="home-card__text">
                  <Copy long={item.text} short={item.shortText} />
                </p>
              </div>
              <div className="home-price__foot">
                <span>{PRICING.from}</span>
                <strong>
                  <Copy long={item.price} short={item.priceShort} />
                </strong>
              </div>
            </article>
          ))}
        </div>
        <p className="home-note">{PRICING.note}</p>
      </div>
    </section>
  );
}

export function ContactSection() {
  return (
    <section id={SECTION_IDS.contact} tabIndex={-1} className="home-section" aria-labelledby="home-contact-title">
      <div className="home-container">
        <div className="home-navy-card home-cta">
          <h2 id="home-contact-title" className="home-cta__title">{CONTACT_CTA.title}</h2>
          <p className="home-cta__text">{CONTACT_CTA.text}</p>
          <div className="home-cta__actions">
            <Link title="حجز استشارة مع مكتب دقة" to={contactPath({ topic: 'consultation' })} className="home-btn home-btn--accent home-btn--lg">
              {CONTACT_CTA.primary}
              <Icon name="calendar_month" size={20} />
            </Link>
            <Link title="طرق التواصل مع فريق دقة" to={ROUTES.contact} className="home-btn home-btn--glass home-btn--lg">
              {CONTACT_CTA.secondary}
              <Icon name="headset_mic" size={20} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
