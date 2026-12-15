import { useState } from 'react';
import { Link } from 'react-router-dom';

import heroFallback from '../../assets/home/home-hero.jpg';

import { Icon } from '../../design-system/Icon.jsx';
import { assetUrl } from '../../features/catalog/catalog-utils.js';
import { ContentBlocks, ContentPageStatus } from '../../features/content-pages/ContentBlocks.jsx';
import { safeIcon } from '../../features/content-pages/content-utils.js';
import { useContentPage } from '../../features/content-pages/content-pages-store.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';

/** Destinations a call to action may open (chosen in the Dashboard; no free links). */
const CTA_LINKS = {
  contact: ROUTES.contact,
  services: ROUTES.services,
  'health-check': ROUTES.healthCheck,
  register: ROUTES.register,
};

function Hero({ section, headingLevel }) {
  const Heading = headingLevel;
  const configured = section.image?.url ? assetUrl(section.image.url) : '';
  // The Dashboard image cannot be loaded (production's uploaded file answered 404 on 2026-12-15):
  // a bundled picture keeps the hero's layout instead of a broken image.
  const [failed, setFailed] = useState('');
  const image = configured && configured !== failed ? configured : configured ? heroFallback : '';
  return (
    <section className={`about-hero${image ? '' : ' about-hero--text'}`} aria-labelledby={`about-${section.id}`}>
      <div className="about-hero__text">
        {section.badge ? (
          <span className="about-hero__badge">
            <Icon name="verified" size={14} />
            <span>{section.badge}</span>
          </span>
        ) : null}
        <Heading id={`about-${section.id}`} className="about-hero__title">
          {section.title}
        </Heading>
        {section.subtitle ? <p className="about-hero__subtitle">{section.subtitle}</p> : null}
      </div>
      {image ? (
        <div className="about-hero__media">
          <img src={image} alt={section.image.alt || section.title || 'صورة عن مكتب دقة'} decoding="async" onError={() => setFailed(configured)} />
        </div>
      ) : null}
    </section>
  );
}

function ContentSection({ section }) {
  const blocks = section.blocks ?? [];
  // Two paragraphs side by side on wide screens (reference "عن مكتب دقة"); anything richer stacks.
  const columns = blocks.length >= 2 && blocks.every((block) => block.type === 'paragraph');
  return (
    <section className="about-card" aria-labelledby={`about-${section.id}`}>
      <div className="about-card__head">
        <span className="about-tile about-tile--orange" aria-hidden="true">
          <Icon name={safeIcon(section.icon, 'info')} size={24} />
        </span>
        <h2 id={`about-${section.id}`} className="about-card__title">
          {section.title}
        </h2>
      </div>
      {blocks.length ? (
        <div className={`about-card__body${columns ? ' about-card__body--columns' : ''}`}>
          <ContentBlocks blocks={blocks} paragraphClass={(index) => (index === 0 ? 'cp-paragraph cp-paragraph--lead' : 'cp-paragraph')} />
        </div>
      ) : null}
    </section>
  );
}

function Features({ section }) {
  return (
    <section className="about-features" aria-labelledby={`about-${section.id}`}>
      <h2 id={`about-${section.id}`} className="about-section-title">
        {section.title}
      </h2>
      <div className="about-features__grid">
        {(section.items ?? []).map((item, index) => (
          <article key={item.id} className="about-feature">
            <span className={`about-tile about-tile--${item.tone === 'navy' ? 'navy' : 'orange'} about-feature__icon`} aria-hidden="true">
              <Icon name={safeIcon(item.icon)} size={24} />
            </span>
            <h3 className="about-feature__title">{`${index + 1}. ${item.title}`}</h3>
            {item.text ? <p className="about-feature__text">{item.text}</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function Spotlight({ section }) {
  const to = section.cta ? CTA_LINKS[section.cta.target] : null;
  return (
    <section className="about-spotlight" aria-labelledby={`about-${section.id}`}>
      {section.badge ? <span className="about-spotlight__eyebrow">{section.badge}</span> : null}
      <div className="about-spotlight__person">
        <span className="about-spotlight__avatar" aria-hidden="true">
          <Icon name={safeIcon(section.icon, 'person_check')} size={30} />
        </span>
        <div className="about-spotlight__who">
          <h2 id={`about-${section.id}`} className="about-spotlight__name">
            {section.title}
          </h2>
          {section.subtitle ? <p className="about-spotlight__role">{section.subtitle}</p> : null}
        </div>
      </div>
      {to ? (
        <Link title={section.cta.label} to={to} className="about-spotlight__cta">
          <span>{section.cta.label}</span>
          <Icon name="arrow_back" size={18} />
        </Link>
      ) : null}
      {section.footnote ? <p className="about-spotlight__footnote">{section.footnote}</p> : null}
    </section>
  );
}

/**
 * The published sections of من نحن, each drawn by its design component in the admin's order (also
 * the Dashboard preview). The first hero carries the page heading (h1) when `withPageHeading`.
 */
export function AboutSections({ sections, withPageHeading = true }) {
  const firstHeroId = sections.find((section) => section.type === 'hero')?.id;
  return sections.map((section) => {
    switch (section.type) {
      case 'hero':
        return <Hero key={section.id} section={section} headingLevel={withPageHeading && section.id === firstHeroId ? 'h1' : 'h2'} />;
      case 'content':
        return <ContentSection key={section.id} section={section} />;
      case 'features':
        return <Features key={section.id} section={section} />;
      case 'spotlight':
        return <Spotlight key={section.id} section={section} />;
      default:
        return null;
    }
  });
}

/**
 * من نحن (design references dqa_web_about_us_desktop_responsive / dqa_about_us), and every page added
 * in the Dashboard with the "sections" layout. Every word comes from the Dashboard (GET /api/pages/:key): the page is the list of its published sections, each
 * drawn by its design component (hero, content card, features grid, spotlight band), in the order
 * the admin chose. Unknown section types are skipped.
 */
export default function AboutPage({ pageKey = 'about' }) {
  const resource = useContentPage(pageKey);
  const page = resource.data;
  const hero = page?.sections?.find((section) => section.type === 'hero');
  useSeoOverride(
    page ? { title: page.title, description: page.summary || hero?.subtitle || '', image: hero?.image?.url ? assetUrl(hero.image.url) : '' } : null,
  );
  // The first hero is the page heading (h1); without one the page title is.
  const firstHeroId = hero?.id;

  return (
    <SiteLayout>
      <div className="about-page">
        <div className="about-page__inner">
          <nav className="about-breadcrumb" aria-label="مسار التنقل">
            <Link title="العودة إلى الصفحة الرئيسية" to={ROUTES.home}>الرئيسية</Link>
            <Icon name="chevron_left" size={14} />
            <span aria-current="page">{page?.title ?? ''}</span>
          </nav>

          {!page ? (
            <ContentPageStatus resource={resource} label="الصفحة" />
          ) : (
            <>
              {!firstHeroId ? <h1 className="about-page__title">{page.title}</h1> : null}
              <AboutSections sections={page.sections} />
            </>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
