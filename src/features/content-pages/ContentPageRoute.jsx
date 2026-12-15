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

export function MissingAddress() {
  const status = useOldAddressRedirect(true);
  if (status === 'none') return <NotFoundPage />;
  return (
    <SiteLayout>
      <ContentPageStatus resource={{ loading: true }} label="الصفحة" />
    </SiteLayout>
  );
}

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
