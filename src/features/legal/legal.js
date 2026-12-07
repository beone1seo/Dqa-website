import documents from './legal-documents.json';

/**
 * Terms of Use and Privacy Policy.
 *
 * legal-documents.json is the shared source of both documents' text AND versions. The mobile app
 * holds a byte-identical copy (DQA mobile: src/features/legal/legal-documents.json); edit both
 * together so the platforms never diverge. The versions must equal the ones in force on the
 * backend (DQA Backend: src/modules/legal/legal-documents.ts), which refuses registrations that
 * accepted any other version.
 */
export const LEGAL_DOCUMENTS = documents;

/** Public routes of the documents (they work when opened directly or refreshed). */
export const LEGAL_PATHS = { terms: '/terms', privacy: '/privacy' };

/** Props of a <Link> to a legal document. `newTab` keeps the current page (and any form on it) intact. */
export const legalLinkProps = (id, newTab = false) => ({
  to: LEGAL_PATHS[id],
  ...(newTab && { target: '_blank', rel: 'noopener' }),
});

/** Registration body field proving the user accepted the documents displayed by this website. */
export const legalConsentBody = () => ({
  accepted: true,
  termsVersion: documents.terms.version,
  privacyVersion: documents.privacy.version,
});
