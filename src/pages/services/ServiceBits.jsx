import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { assetUrl } from '../../features/catalog/catalog-utils.js';

/**
 * Building blocks of the public services pages (website versions of the app's references 12, 13
 * and 17): service visual, navy hero, sub-service cards, loading / error / empty states.
 */

/**
 * A service's picture on cards and lists, as configured in the Dashboard: its image when the
 * service uses one (and it is set), otherwise its icon.
 */
export function ServiceVisual({ node, size = 22, className = '' }) {
  const image = node.visualType === 'image' ? assetUrl(node.imageUrl) : '';
  if (image) return <img className={`svc-visual-img ${className}`.trim()} src={image} alt="" loading="lazy" />;
  return <Icon name={node.icon || 'folder_open'} size={size} />;
}

/** True when ServiceVisual renders an image (containers drop their tinted icon background). */
export const usesImage = (node) => node.visualType === 'image' && Boolean(node.imageUrl);

/** Navy hero of a service page (reference 17): category badge, title, subtitle, text, optional header image. */
export function ServiceHero({ badge, badgeIcon, title, subtitle, text, imageUrl }) {
  const image = assetUrl(imageUrl);
  return (
    <section className={`svc-hero${image ? ' svc-hero--with-image' : ''}`}>
      <span className="svc-hero__glow" aria-hidden="true" />
      <div className="svc-hero__copy">
        {badge ? (
          <span className="svc-badge">
            <Icon name={badgeIcon || 'folder_open'} size={15} />
            {badge}
          </span>
        ) : null}
        <h1 className="svc-hero__title">{title}</h1>
        {subtitle ? <p className="svc-hero__subtitle">{subtitle}</p> : null}
        {text ? <p className="svc-hero__text">{text}</p> : null}
      </div>
      {image ? (
        <div className="svc-hero__image">
          <img src={image} alt="" />
        </div>
      ) : null}
    </section>
  );
}

/** One sub-service: icon or image, title, subtitle, description, forward arrow (reference 17). `compact` = title-only row (reference 13). */
export function SubServiceCard({ node, to, compact = false }) {
  const title = compact ? node.listTitle || node.title : node.title;
  return (
    <Link to={to} className={`svc-sub${compact ? ' svc-sub--compact' : ''}`}>
      <span className={`svc-sub__icon${usesImage(node) ? ' svc-sub__icon--image' : ''}`} aria-hidden="true">
        <ServiceVisual node={node} size={compact ? 18 : 22} />
      </span>
      <span className="svc-sub__copy">
        <span className="svc-sub__title">{title}</span>
        {!compact && node.subtitle ? <span className="svc-sub__subtitle">{node.subtitle}</span> : null}
        {!compact && node.description ? <span className="svc-sub__text">{node.description}</span> : null}
      </span>
      {!compact && node.children?.length ? <span className="svc-sub__count">{node.children.length} خدمات</span> : null}
      <Icon name="arrow_back" size={18} className="svc-arrow" />
    </Link>
  );
}

export function CatalogLoading({ label = 'جارٍ التحميل…' }) {
  return (
    <div className="svc-state" role="status" aria-live="polite">
      <span className="svc-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function CatalogError({ error, onRetry }) {
  return (
    <div className="svc-state svc-state--error" role="alert">
      <Icon name="error" size={28} />
      <p>{error?.message || 'تعذر تحميل البيانات، حاول مرة أخرى'}</p>
      <button type="button" className="site-button site-button--primary" onClick={onRetry}>
        إعادة المحاولة
      </button>
    </div>
  );
}

export function CatalogEmpty({ title, text, action }) {
  return (
    <div className="svc-state">
      <Icon name="folder_open" size={28} />
      <p className="svc-state__title">{title}</p>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}

/** "Not found" for a stale or mistyped service link. */
export function ServiceNotFound() {
  return (
    <CatalogEmpty
      title="الخدمة غير موجودة"
      text="ربما تم تغيير الرابط أو إيقاف الخدمة. اختر الخدمة من القائمة."
      action={
        <Link to="/services" className="site-button site-button--primary">
          جميع الخدمات
        </Link>
      }
    />
  );
}
