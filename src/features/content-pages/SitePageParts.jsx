import { useState } from 'react';
import { Link } from 'react-router-dom';

import { SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { AboutSections } from '../../pages/about/AboutPage.jsx';
import { assetUrl } from '../catalog/catalog-utils.js';
import { safeIcon } from './content-utils.js';
import { useSiteLinkHref } from './site-pages-store.js';

const DEFAULT_CLASS = { primary: 'site-button site-button--primary', secondary: 'site-button site-button--soft' };

/**
 * Header buttons of a managed page. `classOf(button, index)` gives the page's own button design;
 * `onSection(id)` handles "/#<id>" addresses on the Home page (smooth scroll instead of a navigation).
 */
export function SiteButtons({ buttons, className, classOf, onSection, trailing, iconClass }) {
  const hrefOf = useSiteLinkHref();
  const items = (buttons ?? []).map((button) => ({ button, href: hrefOf(button) })).filter((item) => item.href && item.button.label);
  if (!items.length) return null;
  return (
    <div className={className ?? 'sp-buttons'}>
      {items.map(({ button, href }, index) => {
        const cls = classOf ? classOf(button, index) : DEFAULT_CLASS[button.style] ?? DEFAULT_CLASS.primary;
        const content = (
          <>
            {button.icon ? <Icon name={safeIcon(button.icon)} size={20} className={iconClass} /> : null}
            <span>{button.label}</span>
            {trailing ? trailing(button, index) : null}
          </>
        );
        const section = /^\/#([a-z0-9-]+)$/.exec(href);
        if (section && onSection) {
          return (
            <a key={button.id} title={button.label} href={`#${section[1]}`} className={cls} onClick={onSection(section[1])}>
              {content}
            </a>
          );
        }
        return (
          <Link key={button.id} title={button.label} to={href} className={cls}>
            {content}
          </Link>
        );
      })}
    </div>
  );
}

/** The header picture chosen in the Dashboard (hidden if it cannot be loaded). */
export function SiteHeroImage({ image, className = 'sp-hero-media', fallbackAlt = 'صورة توضيحية من دقة للحلول المالية والمراجعة', width, height }) {
  const url = image?.url ? assetUrl(image.url) : '';
  const [failed, setFailed] = useState('');
  if (!url || failed === url) return null;
  return (
    <div className={className}>
      <img src={url} alt={image.alt || fallbackAlt} decoding="async" width={width} height={height} onError={() => setFailed(url)} />
    </div>
  );
}

/** Header placeholder while the managed content loads, and a retry when it cannot be loaded. */
export function SiteHeroStatus({ resource, tone = 'dark', lines = 2 }) {
  if (resource.error && !resource.data) {
    return (
      <div className={`sp-hero-status sp-hero-status--${tone}`} role="alert">
        <Icon name="error" size={20} />
        <span>تعذر تحميل محتوى هذه الصفحة الآن.</span>
        <button type="button" className="sp-hero-status__retry" onClick={resource.retry}>
          <Icon name="refresh" size={18} />
          <span>إعادة المحاولة</span>
        </button>
      </div>
    );
  }
  return (
    <SkeletonGroup label="جارٍ تحميل محتوى الصفحة" className={`sp-hero-skeleton sp-hero-skeleton--${tone}`}>
      <SkeletonText lineHeight={36} width="55%" />
      <SkeletonText lineHeight={22} lines={lines} />
    </SkeletonGroup>
  );
}

/** Extra sections added to a fixed page in "إدارة الصفحات" (the من نحن designs). */
export function SitePageSections({ page, className = '' }) {
  const sections = page?.sections ?? [];
  if (!sections.length) return null;
  return (
    <div className={`sp-sections ${className}`.trim()}>
      <AboutSections sections={sections} withPageHeading={false} />
    </div>
  );
}

/** Subtitle and description paragraphs of a managed header. */
export function SiteHeroText({ hero, subtitleClass, descriptionClass }) {
  return (
    <>
      {hero?.subtitle ? <p className={subtitleClass}>{hero.subtitle}</p> : null}
      {hero?.description ? <p className={descriptionClass ?? subtitleClass}>{hero.description}</p> : null}
    </>
  );
}
