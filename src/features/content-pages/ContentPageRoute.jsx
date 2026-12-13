import { Navigate, useParams } from 'react-router-dom';

import AboutPage from '../../pages/about/AboutPage.jsx';
import LegalDocumentModal from '../../pages/legal/LegalDocumentModal.jsx';
import LegalDocumentPage from '../../pages/legal/LegalDocumentPage.jsx';
import NotFoundPage from '../../pages/not-found/NotFoundPage.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { useOldAddressRedirect } from '../../routes/useOldAddressRedirect.js';
import { ContentPageStatus } from './ContentBlocks.jsx';
import { usePagesList } from './content-pages-store.js';

/** The published page at /<slug> in the list (null while unknown). */
const pageAt = (pages, slug) => pages?.find((page) => page.slug === String(slug ?? '').toLowerCase()) ?? null;

/**
 * An address that matches no current page or route: an old address is replaced by the current one
 * (useOldAddressRedirect); anything else shows the not-found page.
 */
export function MissingAddress() {
  const status = useOldAddressRedirect(true);
  if (status === 'none') return <NotFoundPage />;
  return (
    <SiteLayout>
      <ContentPageStatus resource={{ loading: true }} label="الصفحة" />
    </SiteLayout>
  );
}

/**
 * /<slug>: any published content page (من نحن, the legal documents, pages added in the Dashboard),
 * drawn with the design of its layout: "sections" = the من نحن design, "legal" = the legal document
 * design. The address and the layout come from the API (GET /api/pages), never from the code.
 */
export function ContentPageRoute() {
  const { slug } = useParams();
  const list = usePagesList();
  const page = pageAt(list.data, slug);

  if (!page) {
    if (!list.data) {
      return (
        <SiteLayout>
          <ContentPageStatus resource={list} label="الصفحة" />
        </SiteLayout>
      );
    }
    return <MissingAddress />;
  }
  return page.layout === 'legal' ? <LegalDocumentPage key={page.key} documentId={page.key} /> : <AboutPage key={page.key} pageKey={page.key} />;
}

/** /pages/<key>: stable address of a page by its key (internal links), replaced by its current address. */
export function PageKeyRoute() {
  const { key } = useParams();
  const list = usePagesList();
  const page = list.data?.find((item) => item.key === key);
  if (page) return <Navigate to={page.path} replace />;
  if (!list.data) {
    return (
      <SiteLayout>
        <ContentPageStatus resource={list} label="الصفحة" />
      </SiteLayout>
    );
  }
  return <NotFoundPage />;
}

/** A legal-layout page opened from Register, as a modal over the form (see routes/legalNavigation.js). */
export function ContentPageModalRoute() {
  const { slug } = useParams();
  const { data } = usePagesList();
  const page = pageAt(data, slug);
  if (data && (!page || page.layout !== 'legal')) return null;
  return page ? <LegalDocumentModal key={page.key} documentId={page.key} /> : null;
}
