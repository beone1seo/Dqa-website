import { useLocation, useNavigate } from 'react-router-dom';

import { useLegalInfo, usePageHref } from '../features/content-pages/content-pages-store.js';
import { ROUTES } from './routeConfig.js';

/**
 * How the legal documents open, depending on where the user is:
 *
 *  - From Register: as an in-app modal over the Register page. The URL becomes the document's
 *    address (its slug, managed in the Dashboard: /terms, /privacy by default), but the page underneath stays the mounted Register page (React Router
 *    "background location"), so closing the modal returns to the exact form state: values,
 *    validation messages, password strength, consent box. Browser Back closes the modal too, and
 *    a refresh keeps the modal over Register (history state survives reloads).
 *  - Anywhere else: as a normal in-app page. Its back action returns to the previous in-app
 *    screen, or Home when there is none (direct visit, new tab, bookmark).
 *
 * Only Register may open the modal: a background location pointing anywhere else is ignored, so
 * crafted or stale history state can never render a page under a document.
 */
const MODAL_ORIGINS = new Set([ROUTES.register]);

/** A content page address (/<slug>): the modal route checks that it is a legal-layout page. */
const isPageAddress = (pathname) => /^\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(pathname);

/** The location rendered under a legal modal, or null when the document is shown as a page. */
export function legalBackgroundLocation(location) {
  const background = location.state?.backgroundLocation;
  return isPageAddress(location.pathname) && background && MODAL_ORIGINS.has(background.pathname) ? background : null;
}

/** Index of the current entry in this tab's in-app history (React Router keeps it in history.state). */
const historyIndex = () => (typeof window === 'undefined' ? 0 : (window.history.state?.idx ?? 0));

/** True when Back would stay inside the website (there is an earlier in-app entry). */
export const hasInAppHistory = () => historyIndex() > 0;

/**
 * Link props for a legal document. `presentation: 'modal'` is used by Register only.
 */
export function useLegalLinkProps() {
  const location = useLocation();
  const pageHref = usePageHref();
  const { data: legal } = useLegalInfo();
  // Addresses of the documents: from the API (their slugs), else the stable /pages/<key> address.
  const pathOf = (id) => legal?.documents?.find((doc) => doc.key === id)?.path ?? pageHref(id);
  // Switching from one document to the other replaces the entry, so Back still returns to the
  // screen that opened the first document.
  const onLegalPage = ['terms', 'privacy'].some((id) => pathOf(id) === location.pathname);
  return (id, { presentation = 'page', replace = false } = {}) => {
    const background = presentation === 'modal' ? (legalBackgroundLocation(location) ?? location) : null;
    return {
      to: pathOf(id),
      replace: replace || onLegalPage,
      ...(background && { state: { backgroundLocation: background } }),
    };
  };
}

/** Back from a legal document: the modal closes onto Register, a page goes back or Home. */
export function useLegalBack() {
  const navigate = useNavigate();
  const location = useLocation();
  const background = legalBackgroundLocation(location);

  if (background) {
    return {
      label: 'العودة إلى إنشاء الحساب',
      back: () => (hasInAppHistory() ? navigate(-1) : navigate(background, { replace: true })),
    };
  }
  const canGoBack = hasInAppHistory();
  return {
    label: canGoBack ? 'رجوع' : 'العودة للرئيسية',
    back: () => (canGoBack ? navigate(-1) : navigate(ROUTES.home)),
  };
}
