import { Link, useParams } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { useServiceTree } from '../../features/catalog/catalog-store.js';
import { resolvePath, servicePath } from '../../features/catalog/catalog-utils.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { CatalogError, CatalogLoading, ServiceHero, ServiceNotFound, SubServiceCard } from './ServiceBits.jsx';

/** Home contact section (the existing way to reach the office). */
export const CONTACT_LINK = { pathname: ROUTES.home, hash: '#contact' };

/**
 * A service or sub-service at any depth: /services/<slug>/<child-slug>/... (website version of
 * reference 17). A node with sub-services lists them; a node without shows its details and the
 * booking action. Breadcrumbs follow the backend hierarchy.
 */
export default function ServiceDetailPage() {
  const params = useParams();
  const path = (params['*'] ?? '').split('/').filter(Boolean).map((part) => decodeURIComponent(part));
  const { data, loading, error, retry } = useServiceTree();

  let content;
  if (loading && !data) content = <CatalogLoading />;
  else if (error && !data) content = <CatalogError error={error} onRetry={retry} />;
  else {
    const chain = resolvePath(data ?? [], path);
    if (!chain) content = <ServiceNotFound />;
    else {
      const node = chain[chain.length - 1];
      const root = chain[0];
      const isRoot = chain.length === 1;
      const hasChildren = node.children.length > 0;
      const heroText = isRoot ? node.intro || node.description : node.description || node.intro;
      content = (
        <>
          <nav className="svc-crumbs" aria-label="مسار التنقل">
            <Link to={ROUTES.services}>جميع الخدمات</Link>
            {chain.map((item, index) => (
              <span key={item.slug} className="svc-crumbs__item">
                <Icon name="chevron_left" size={16} className="svc-crumbs__sep" />
                {index === chain.length - 1 ? (
                  <span aria-current="page">{item.title}</span>
                ) : (
                  <Link to={servicePath(path.slice(0, index + 1))}>{item.title}</Link>
                )}
              </span>
            ))}
          </nav>

          <ServiceHero badge={node.category || root.category} badgeIcon={isRoot ? node.icon : root.icon} title={node.title} text={heroText} imageUrl={node.imageUrl} />

          {hasChildren ? (
            <section className="svc-stack svc-stack--tight" aria-labelledby="svc-sub-title">
              <h2 id="svc-sub-title" className="svc-section-title">
                {node.subServicesHeading || 'اختر الخدمة الفرعية'}
              </h2>
              <div className="svc-grid">
                {node.children.map((child) => (
                  <SubServiceCard key={child.slug} node={child} to={servicePath([...path, child.slug])} />
                ))}
              </div>
            </section>
          ) : (
            <section className="svc-leaf">
              <div className="svc-note">
                <Icon name="info" size={20} />
                <p>الأسئلة الخاصة بهذه الخدمة لتحديد وضع شركتك بدقة قيد التجهيز وستتوفر قريباً. يمكنك التواصل مع مكتب دقة الآن.</p>
              </div>
              <Link to={CONTACT_LINK} className="svc-cta">
                <Icon name="headset_mic" size={20} />
                {node.bookingAction || 'تواصل مع مكتب دقة'}
              </Link>
            </section>
          )}
        </>
      );
    }
  }

  return (
    <SiteLayout>
      <div className="svc-page">
        <div className="svc-container svc-stack">{content}</div>
      </div>
    </SiteLayout>
  );
}
