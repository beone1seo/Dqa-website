import { Link, useParams } from 'react-router-dom';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';

import { IndicativePrice } from '../../components/shared/IndicativePrice.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { useServiceTree } from '../../features/catalog/catalog-store.js';
import { assetUrl, resolvePath, servicePath } from '../../features/catalog/catalog-utils.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { SignedInOnly } from '../../routes/guards.jsx';
import { contactPath, ROUTES } from '../../routes/routeConfig.js';
import { useOldAddressRedirect } from '../../routes/useOldAddressRedirect.js';
import { CatalogError, ServiceNotFound, ServiceVisual } from './ServiceBits.jsx';
import { usesImage } from './service-visual.js';
import { ServiceQuestionnaire } from './questionnaire/ServiceQuestionnaire.jsx';
import { ServiceSeo } from './ServiceSeo.jsx';
import { subServicesCount } from './service-counts.js';

/**
 * Service details / sub-services page at any depth: /services/<slug>/<child-slug>/...
 * Layout from the references dqa_web_sub_services_mobile.html (below 768px) and
 * dqa_web_sub_services_desktop.html (768px and up): breadcrumb + back link, navy service banner,
 * sub-service cards, quick health check strip. Every service text, icon / image and the hierarchy
 * come from GET /api/services; a service with active
 * questions ("أسئلة الخدمات") runs them here for signed-in users only (guests are sent to Login,
 * which returns them to this page), and one without shows its details and booking action.
 */
export default function ServiceDetailPage() {
  const params = useParams();
  const path = (params['*'] ?? '').split('/').filter(Boolean).map((part) => decodeURIComponent(part));
  const { data, loading, error, retry } = useServiceTree();
  const chain = data ? resolvePath(data, path) : null;
  // An address that matches no current service may be an old one (a slug changed): it is replaced
  // by the service's current address; the not-found state shows only when nothing lives there.
  const oldAddress = useOldAddressRedirect(Boolean(data) && !chain);

  let content;
  if (loading && !data) content = <ServiceDetailSkeleton />;
  else if (error && !data) content = <StateFrame><CatalogError error={error} onRetry={retry} /></StateFrame>;
  else if (!chain) content = oldAddress === 'none' ? <StateFrame><ServiceNotFound /></StateFrame> : <ServiceDetailSkeleton />;
  // A service with questions is for signed-in users only: guests go to Login and come back here.
  else if (chain[chain.length - 1].hasQuestionnaire) content = <SignedInOnly><ServiceDetail chain={chain} path={path} /></SignedInOnly>;
  else content = <ServiceDetail chain={chain} path={path} />;

  return (
    <SiteLayout>
      <div className="svc-page sd-page">{content}</div>
    </SiteLayout>
  );
}

/** First load: the page's own frame (breadcrumb band, navy banner, sub-service grid) as placeholders. */
function ServiceDetailSkeleton() {
  return (
    <>
      <section className="sd-top">
        <div className="sd-container sd-top__inner">
          <SkeletonGroup label="جارٍ تحميل الخدمة" className="sd-top__bar">
            <SkeletonText lineHeight={21} width="min(260px, 60%)" />
            <Skeleton width={72} height={16} radius={8} />
          </SkeletonGroup>
          <SkeletonGroup label="جارٍ تحميل الخدمة" inverse className="sd-banner">
            <div className="sd-banner__grid">
              <div className="sd-banner__copy">
                <Skeleton width={140} height={22} radius={999} />
                <SkeletonText lineHeight={40} width="70%" />
                <SkeletonText lineHeight={24} lines={2} lastWidth="50%" />
              </div>
            </div>
          </SkeletonGroup>
        </div>
      </section>
      <section className="sd-subs">
        <div className="sd-container sd-subs__inner">
          <SkeletonGroup label="جارٍ تحميل الخدمات الفرعية" className="sd-grid">
            {[0, 1, 2].map((index) => (
              <div key={index} className="sd-card">
                <div className="sd-card__body">
                  <Skeleton width={48} height={48} radius={12} />
                  <SkeletonText lineHeight={26} width="65%" />
                  <SkeletonText lineHeight={22} lines={2} lastWidth="55%" />
                </div>
              </div>
            ))}
          </SkeletonGroup>
        </div>
      </section>
    </>
  );
}

function StateFrame({ children }) {
  return <div className="sd-container sd-state">{children}</div>;
}

function ServiceDetail({ chain, path }) {
  const node = chain[chain.length - 1];
  const root = chain[0];
  const isRoot = chain.length === 1;
  const children = node.children ?? [];
  const hasChildren = children.length > 0;
  const parentTo = isRoot ? ROUTES.home : servicePath(path.slice(0, -1));
  // Page heading / text and header image as configured in the Dashboard, with sensible fallbacks.
  const heroText = node.pageDescription || (isRoot ? node.intro || node.description : node.description || node.intro);
  const category = node.category || root.category;
  const badge = [category, hasChildren ? subServicesCount(children.length) : ''].filter(Boolean).join(' • ');
  const heroImage = assetUrl(node.heroImageUrl);
  const bookingLabel = node.bookingAction || 'تواصل مع مكتب دقة';

  return (
    <>
      <ServiceSeo node={node} />

      {/* Breadcrumb, back link and the service banner (gray band). */}
      <section className="sd-top">
        <div className="sd-container sd-top__inner">
          <div className="sd-top__bar">
            <nav className="sd-crumbs" aria-label="مسار التنقل">
              <Link title="الصفحة الرئيسية لموقع دقة" to={ROUTES.home}>الرئيسية</Link>
              <span className="sd-crumbs__desktop">
                <Icon name="chevron_left" size={14} className="sd-crumbs__sep" />
                <Link title="دليل كل خدمات دقة" to={ROUTES.services}>جميع الخدمات</Link>
              </span>
              {chain.slice(0, -1).map((item, index) => (
                <span key={item.slug} className="sd-crumbs__desktop">
                  <Icon name="chevron_left" size={14} className="sd-crumbs__sep" />
                  <Link title={`خدمة ${item.title}`} to={servicePath(path.slice(0, index + 1))}>{item.title}</Link>
                </span>
              ))}
              <Icon name="chevron_left" size={14} className="sd-crumbs__sep" />
              <span className="sd-crumbs__current" aria-current="page">
                <span className="sd-crumbs__desktop">{node.title}</span>
                <span className="sd-crumbs__mobile">{hasChildren ? 'الخدمات الفرعية' : node.title}</span>
              </span>
            </nav>

            <Link title={isRoot ? 'العودة إلى الصفحة الرئيسية' : 'الرجوع إلى الخدمة الأعلى'} to={parentTo} className="sd-back">
              <Icon name="arrow_forward" size={16} className="sd-back__icon" />
              <span className={isRoot ? 'sd-crumbs__desktop' : ''}>{isRoot ? 'العودة للرئيسية' : 'رجوع'}</span>
              {isRoot ? <span className="sd-crumbs__mobile">رجوع</span> : null}
            </Link>
          </div>

          <div className={`sd-banner${heroImage ? ' sd-banner--with-image' : ''}`}>
            <span className="sd-banner__glow sd-banner__glow--light" aria-hidden="true" />
            <span className="sd-banner__glow sd-banner__glow--orange" aria-hidden="true" />
            <div className="sd-banner__grid">
              <div className="sd-banner__copy">
                {badge ? (
                  <span className="sd-badge">
                    <Icon name={(isRoot ? node.icon : root.icon) || 'folder_open'} size={16} />
                    <span>{badge}</span>
                  </span>
                ) : null}
                <h1 className="sd-banner__title">{node.pageTitle || node.title}</h1>
                {node.subtitle ? <p className="sd-banner__subtitle">{node.subtitle}</p> : null}
                {heroText ? <p className="sd-banner__text">{heroText}</p> : null}
                <IndicativePrice price={node.indicativePrice} variant="panel" />
              </div>
              <div className="sd-banner__side">
                {heroImage ? (
                  <div className="sd-banner__image">
                    <img src={heroImage} alt={`صورة توضيحية لخدمة «${node.title}»`} />
                  </div>
                ) : null}
                <Link title={`${bookingLabel}: ${node.title}`} to={contactPath({ serviceId: node.id })} className="sd-banner__cta">
                  <Icon name="support_agent" size={18} />
                  <span>{bookingLabel}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {hasChildren ? (
        <section className="sd-subs" aria-labelledby="sd-subs-title">
          <div className="sd-container sd-subs__inner">
            <div className="sd-subs__head">
              <div className="sd-subs__heading">
                <h2 id="sd-subs-title" className="sd-subs__title">
                  {node.subServicesHeading || 'اختر الخدمة الفرعية'}
                </h2>
                <p className="sd-subs__hint">اضغط على أي خدمة فرعية لبدء الإجراءات أو معرفة المستندات المطلوبة.</p>
              </div>
              <Link title="تصفح دليل كل خدمات دقة" to={ROUTES.services} className="sd-subs__all">
                <span className="sd-crumbs__desktop">تصفح جميع الخدمات</span>
                <span className="sd-crumbs__mobile">جميع الخدمات</span>
                <Icon name="arrow_back" size={18} className="sd-subs__all-icon" />
              </Link>
            </div>

            <div className="sd-grid">
              {children.map((child, index) => (
                <SubServiceTile
                  key={child.slug}
                  node={child}
                  parentCategory={category}
                  featured={index === 0}
                  to={servicePath([...path, child.slug])}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {node.hasQuestionnaire ? (
        <section className="sd-subs sd-questions" aria-label="أسئلة الخدمة">
          <div className="sd-container">
            <ServiceQuestionnaire key={node.id} serviceId={node.id} />
          </div>
        </section>
      ) : null}

      {!hasChildren && !node.hasQuestionnaire ? (
        <section className="sd-subs" aria-label="تفاصيل الخدمة">
          <div className="sd-container sd-leaf">
            {node.description && node.description !== heroText ? <p className="sd-leaf__text">{node.description}</p> : null}
            <div className="svc-note">
              <Icon name="info" size={20} />
              <p>تواصل مع مكتب دقة وسيساعدك أحد مستشارينا في تحديد المطلوب لهذه الخدمة.</p>
            </div>
            <Link title={`طلب خدمة «${node.title}» من مكتب دقة`} to={contactPath({ serviceId: node.id })} className="svc-cta sd-leaf__cta">
              <Icon name="headset_mic" size={20} />
              {bookingLabel}
            </Link>
          </div>
        </section>
      ) : null}

      {/* Quick health check help strip. */}
      <section className="sd-help-wrap">
        <div className="sd-container">
          <div className="sd-help">
            <div className="sd-help__copy">
              <span className="sd-help__icon" aria-hidden="true">
                <Icon name="auto_awesome" size={22} />
              </span>
              <div className="sd-help__text">
                <h2 className="sd-help__title">مش متأكد أي خدمة فرعية تناسب وضع شركتك؟</h2>
                <p>ابدأ الفحص السريع وسنرشح لك الإجراء الصحيح والمستندات المطلوبة فوراً.</p>
              </div>
            </div>
            <div className="sd-help__actions">
              <Link title="ابدأ الفحص السريع لمعرفة الخدمة المناسبة لك" to={ROUTES.healthCheck} className="sd-btn sd-btn--accent">
                <span>ابدأ الفحص السريع</span>
                <Icon name="arrow_back" size={18} className="sd-btn__icon" />
              </Link>
              <Link title={`احجز استشارة حول «${node.title}»`} to={contactPath({ serviceId: node.id })} className="sd-btn sd-btn--outline">
                احجز استشارتك
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * Sub-service card. Desktop: icon + chip row, title, description, a check-list of its first
 * sub-services, "start" footer. Mobile: icon beside the title and description, footer.
 */
function SubServiceTile({ node, parentCategory, featured, to }) {
  const children = node.children ?? [];
  const chip = children.length
    ? subServicesCount(children.length)
    : node.category && node.category !== parentCategory
      ? node.category
      : '';
  const preview = children.slice(0, 3);
  return (
    <Link title={`تفاصيل خدمة ${node.title}`} to={to} className={`sd-card${featured ? ' sd-card--featured' : ''}`}>
      <div className="sd-card__body">
        <div className="sd-card__head">
          <span className={`sd-card__icon${usesImage(node) ? ' sd-card__icon--image' : ''}`} aria-hidden="true">
            <ServiceVisual node={node} size={28} />
          </span>
          {chip ? <span className="sd-card__chip">{chip}</span> : null}
          <h3 className="sd-card__title">{node.title}</h3>
          {node.subtitle ? <p className="sd-card__subtitle">{node.subtitle}</p> : null}
          {node.description ? <p className="sd-card__text">{node.description}</p> : null}
        </div>
        <IndicativePrice price={node.indicativePrice} />
        {preview.length ? (
          <ul className="sd-card__list">
            {preview.map((item) => (
              <li key={item.slug}>
                <Icon name="check_circle" size={16} className="sd-card__check" />
                <span>{item.listTitle || item.title}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="sd-card__foot">
        <span className="sd-card__action">{children.length ? 'عرض الخدمات الفرعية' : 'ابدأ الخدمة الآن'}</span>
        <span className="sd-card__go" aria-hidden="true">
          <Icon name="arrow_back" size={20} className="sd-card__go-icon" />
        </span>
      </div>
    </Link>
  );
}
