import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { ContentPageStatus } from '../../features/content-pages/ContentBlocks.jsx';
import { useContentPage } from '../../features/content-pages/content-pages-store.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { useLegalBack, useLegalLinkProps } from '../../routes/legalNavigation.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { LegalSections } from './components/LegalSections.jsx';
import { LegalToc } from './components/LegalToc.jsx';
import { formatUpdated, legalDesign, relatedLegalDocument, sectionId, statusLine } from './legalPageContent.js';
import { useActiveSection } from './useActiveSection.js';

/**
 * Terms of Use / Privacy Policy as a full website page (opened from normal navigation, a footer,
 * a bookmark or directly by URL). Layout of the design references: navy heading band with
 * breadcrumb and document status card, then the numbered section cards next to a sticky table of
 * contents and the related-document card.
 *
 * The content (and the related document's title / summary) is published from the Dashboard
 * (GET /api/pages/:key); the "last update" is its publication date. The back action returns to
 * the previous in-app screen, or Home when there is none.
 *
 * Any page with the "legal" layout uses this design (the registration documents, and pages added
 * in the Dashboard); only the two registration documents show each other as related.
 *
 * @param {{ documentId: string }} props page key
 */
export default function LegalDocumentPage({ documentId }) {
  const resource = useContentPage(documentId);
  const doc = resource.data;
  const otherId = relatedLegalDocument(documentId);
  const other = useContentPage(otherId).data;
  const design = legalDesign(documentId);
  useSeoOverride(doc ? { title: doc.title, description: doc.intro || doc.summary } : null);
  const legalLink = useLegalLinkProps();
  const { label: backLabel, back } = useLegalBack();
  const sections = doc?.sections ?? [];
  const ids = sections.map((_, index) => sectionId(documentId, index + 1));
  const [activeId, selectSection] = useActiveSection(ids, { headerSelector: '.site-header' });

  const actions = (
    <button type="button" className="site-button site-button--primary" onClick={back}>
      <Icon name="arrow_back" size={18} />
      <span>{backLabel}</span>
    </button>
  );

  if (!doc) {
    return (
      <SiteLayout actions={actions}>
        <ContentPageStatus resource={resource} label="الصفحة" />
      </SiteLayout>
    );
  }

  return (
    <SiteLayout actions={actions}>
      <section className="legal-hero" aria-labelledby={`${documentId}-heading`}>
        <div className="legal-hero__inner">
          <div className="legal-hero__text">
            <nav className="breadcrumb" aria-label="مسار التنقل">
              <ol>
                <li>
                  <Link title={`العودة إلى الصفحة الرئيسية من ${doc.title}`} to={ROUTES.home}>الرئيسية</Link>
                </li>
                <li aria-current="page">{doc.title}</li>
              </ol>
            </nav>
            <h1 id={`${documentId}-heading`} className="legal-hero__title">
              {doc.heading || doc.title}
            </h1>
            {doc.intro ? <p className="legal-hero__intro">{doc.intro}</p> : null}
          </div>

          <div className="legal-status">
            <span className="legal-status__icon" aria-hidden="true">
              <Icon name={design.icon} size={22} />
            </span>
            <dl className="legal-status__text">
              <dt>حالة الوثيقة</dt>
              {doc.publishedAt ? <dd className="legal-status__updated">آخر تحديث: {formatUpdated(doc.publishedAt)}</dd> : null}
              <dd className="legal-status__meta">{statusLine(doc)}</dd>
            </dl>
          </div>
        </div>
      </section>

      <div className="legal-layout">
        <aside className="legal-layout__aside">
          {sections.length ? (
            <LegalToc
              documentId={documentId}
              sections={sections}
              heading={doc.tocHeading || doc.title}
              withArrows={design.numberBadges}
              active={activeId}
              onSelect={selectSection}
            />
          ) : null}
          {other ? (
            <section className="legal-related legal-panel" aria-labelledby={`${documentId}-related`}>
              <p className="legal-related__label">وثيقة ذات صلة</p>
              <h2 id={`${documentId}-related`} className="legal-related__title">
                {other.title}
              </h2>
              {other.summary ? <p className="legal-related__text">{other.summary}</p> : null}
              <Link title={`قراءة ${other.title}`} {...legalLink(otherId)} className="site-button site-button--soft legal-related__action">
                <span>{`قراءة ${other.title}`}</span>
                <Icon name="arrow_forward" size={18} />
              </Link>
            </section>
          ) : null}
        </aside>

        <article className="legal-layout__content" aria-labelledby={`${documentId}-heading`}>
          <LegalSections documentId={documentId} sections={sections} numberBadges={design.numberBadges} activeId={activeId} onSelect={selectSection} />
        </article>
      </div>
    </SiteLayout>
  );
}
