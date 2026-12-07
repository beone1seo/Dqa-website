import { Link } from 'react-router-dom';

import { LEGAL_DOCUMENTS, legalLinkProps } from '../legal.js';

/**
 * Links to the Terms of Use and the Privacy Policy, shown in the site footers. Pages holding a form
 * in progress (auth pages) pass `newTab`, so reading a document never discards what was typed.
 */
export function LegalLinks({ newTab = false }) {
  return (
    <nav className="legal-links" aria-label="المستندات القانونية">
      <Link {...legalLinkProps('terms', newTab)}>{LEGAL_DOCUMENTS.terms.title}</Link>
      <span className="legal-links__dot" aria-hidden="true">·</span>
      <Link {...legalLinkProps('privacy', newTab)}>{LEGAL_DOCUMENTS.privacy.title}</Link>
    </nav>
  );
}
