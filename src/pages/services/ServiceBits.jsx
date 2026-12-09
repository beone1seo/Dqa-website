import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { assetUrl } from '../../features/catalog/catalog-utils.js';

/**
 * Building blocks of the public services pages (website versions of the app's references 12, 13
 * and 17): navy hero, sub-service cards, loading / error / empty states.
 */

/** Navy hero of a service page (reference 17): category badge, title, text, optional image. */
export function ServiceHero({ badge, badgeIcon, title, text, imageUrl }) {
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
        {text ? <p className="svc-hero__text">{text}</p> : null}
      </div>
      {image ? (
        <div className="svc-hero__image">
          <img src={image} alt="" loading="lazy" />
        </div>
      ) : null}
    </section>
  );
}

/** One sub-service: icon, title, description, forward arrow (reference 17). `compact` = title-only row (reference 13). */
export function SubServiceCard({ node, to, compact = false }) {
  const title = compact ? node.listTitle || node.title : node.title;
  return (
    <Link to={to} className={`svc-sub${compact ? ' svc-sub--compact' : ''}`}>
      <span className="svc-sub__icon" aria-hidden="true">
        <Icon name={node.icon || 'folder_open'} size={compact ? 18 : 22} />
      </span>
      <span className="svc-sub__copy">
        <span className="svc-sub__title">{title}</span>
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
