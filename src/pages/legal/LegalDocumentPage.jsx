import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { LEGAL_DOCUMENTS, otherLegalDocument } from '../../content/legal/index.js';
import { useSeoOverride } from '../../features/seo/SeoManager.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { useLegalBack, useLegalLinkProps } from '../../routes/legalNavigation.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { LegalSections } from './components/LegalSections.jsx';
import { LegalToc } from './components/LegalToc.jsx';
import { LEGAL_PAGE_CONTENT, sectionId } from './legalPageContent.js';
import { useActiveSection } from './useActiveSection.js';

/**
 * Terms of Use / Privacy Policy as a full website page (opened from normal navigation, a footer,
 * a bookmark or directly by URL). Layout of the design references: navy heading band with
 * breadcrumb and document status card, then the numbered section cards next to a sticky table of
 * contents and the related-document card.
 *
 * The back action returns to the previous in-app screen, or Home when there is none.
 *
 * @param {{ documentId: 'terms' | 'privacy' }} props
 */
export default function LegalDocumentPage({ documentId }) {
  const doc = LEGAL_DOCUMENTS[documentId];
  const page = LEGAL_PAGE_CONTENT[documentId];
  useSeoOverride({ title: doc.title });
  const otherId = otherLegalDocument(documentId);
  const legalLink = useLegalLinkProps();
  const { label: backLabel, back } = useLegalBack();
  const ids = doc.sections.map((_, index) => sectionId(documentId, index + 1));
  const [activeId, selectSection] = useActiveSection(ids, { headerSelector: '.site-header' });

  return (
    <SiteLayout
      actions={
        <button type="button" className="site-button site-button--primary" onClick={back}>
          <Icon name="arrow_back" size={18} />
          <span>{backLabel}</span>
        </button>
      }>

      <section className="legal-hero" aria-labelledby={`${documentId}-heading`}>
        <div className="legal-hero__inner">
          <div className="legal-hero__text">
            <nav className="breadcrumb" aria-label="مسار التنقل">
              <ol>
                <li>
                  <Link to={ROUTES.home}>الرئيسية</Link>
                </li>
                <li aria-current="page">{doc.title}</li>
              </ol>
            </nav>
            <h1 id={`${documentId}-heading`} className="legal-hero__title">
              {page.heading}
            </h1>
            <p className="legal-hero__intro">{page.intro}</p>
          </div>

          <div className="legal-status">
            <span className="legal-status__icon" aria-hidden="true">
              <Icon name={page.icon} size={22} />
            </span>
            <dl className="legal-status__text">
              <dt>حالة الوثيقة</dt>
              <dd className="legal-status__updated">آخر تحديث: {doc.lastUpdated}</dd>
              <dd className="legal-status__meta">{page.statusMeta(doc.sections.length)}</dd>
            </dl>
          </div>
        </div>
      </section>

      <div className="legal-layout">
        <aside className="legal-layout__aside">
          <LegalToc
            documentId={documentId}
            sections={doc.sections}
            heading={page.tocHeading}
            withArrows={page.numberBadges}
            active={activeId}
            onSelect={selectSection}
          />
          <section className="legal-related legal-panel" aria-labelledby={`${documentId}-related`}>
            <p className="legal-related__label">وثيقة ذات صلة</p>
            <h2 id={`${documentId}-related`} className="legal-related__title">
              {page.related.title}
            </h2>
            <p className="legal-related__text">{page.related.text}</p>
            <Link {...legalLink(otherId)} className="site-button site-button--soft legal-related__action">
              <span>{page.related.action}</span>
              <Icon name="arrow_forward" size={18} />
            </Link>
          </section>
        </aside>

        <article className="legal-layout__content" aria-labelledby={`${documentId}-heading`}>
          <LegalSections documentId={documentId} sections={doc.sections} numberBadges={page.numberBadges} activeId={activeId} onSelect={selectSection} />
        </article>
      </div>
    </SiteLayout>
  );
}
