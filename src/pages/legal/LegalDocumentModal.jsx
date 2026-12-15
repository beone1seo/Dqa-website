import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { Icon } from '../../design-system/Icon.jsx';
import { ContentPageStatus } from '../../features/content-pages/ContentBlocks.jsx';
import { useContentPage } from '../../features/content-pages/content-pages-store.js';
import { useLegalBack, useLegalLinkProps } from '../../routes/legalNavigation.js';
import { LegalSections } from './components/LegalSections.jsx';
import { formatUpdated, legalDesign, relatedLegalDocument, sectionId } from './legalPageContent.js';
import { useActiveSection } from './useActiveSection.js';

/**
 * Terms of Use / Privacy Policy opened from Register: an in-app modal dialog over the Register
 * page, which stays mounted underneath (see routes/legalNavigation.js), so closing it returns to
 * the exact form state.
 *
 * Native <dialog> + showModal(): focus is moved into the dialog and kept there, the page behind is
 * inert, Escape closes it. Close, Escape, a click on the backdrop and browser Back all return to
 * Register. The sections are the same component as the full page; the content is the published
 * document (GET /api/pages/:key), the same one whose version the registration accepts.
 *
 * @param {{ documentId: string }} props page key
 */
export default function LegalDocumentModal({ documentId }) {
  const dialogRef = useRef(null);
  const resource = useContentPage(documentId);
  const doc = resource.data;
  const design = legalDesign(documentId);
  const otherId = relatedLegalDocument(documentId);
  const other = useContentPage(otherId).data;
  const title = doc?.title ?? '';
  const legalLink = useLegalLinkProps();
  const { label: backLabel, back } = useLegalBack();
  const titleId = `${documentId}-modal-title`;
  const bodyRef = useRef(null);
  const sectionsKey = `${documentId}-modal`;
  const sections = doc?.sections ?? [];
  const ids = sections.map((_, index) => sectionId(sectionsKey, index + 1));
  const [activeId, selectSection] = useActiveSection(ids, { containerRef: bodyRef });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    // The page behind must not scroll while the document is open.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="legal-modal"
      dir="rtl"
      lang="ar"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape: leave through the router, so the URL and history stay consistent.
        event.preventDefault();
        back();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) back();
      }}>
      <div className="legal-modal__panel">
        <header className="legal-modal__header">
          <span className="legal-modal__icon" aria-hidden="true">
            <Icon name={design.icon} size={20} />
          </span>
          <div className="legal-modal__heading">
            <h2 id={titleId} className="legal-modal__title">
              {title || 'جارٍ التحميل…'}
            </h2>
            {doc?.publishedAt ? <p className="legal-modal__updated">آخر تحديث: {formatUpdated(doc.publishedAt)}</p> : null}
          </div>
          <button type="button" className="icon-button legal-modal__close" onClick={back} aria-label={`إغلاق ${title || 'المستند'} والعودة إلى إنشاء الحساب`}>
            <Icon name="close" size={22} />
          </button>
        </header>

        <div className="legal-modal__body" ref={bodyRef}>
          {doc ? (
            <LegalSections documentId={sectionsKey} sections={sections} numberBadges={design.numberBadges} activeId={activeId} onSelect={selectSection} />
          ) : (
            <ContentPageStatus resource={resource} label="المستند" />
          )}
        </div>

        <footer className="legal-modal__footer">
          {other ? (
            <Link title={`قراءة ${other.title} في نفس النافذة`} {...legalLink(otherId, { presentation: 'modal' })} className="site-button site-button--soft">
              <span>{`قراءة ${other.title}`}</span>
              <Icon name="arrow_forward" size={18} />
            </Link>
          ) : null}
          <button type="button" className="site-button site-button--primary" onClick={back} autoFocus>
            <Icon name="arrow_back" size={18} />
            <span>{backLabel}</span>
          </button>
        </footer>
      </div>
    </dialog>
  );
}
