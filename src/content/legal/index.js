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

/** @typedef {'terms' | 'privacy'} LegalDocumentId */
export const LEGAL_DOCUMENT_IDS = /** @type {const} */ (['terms', 'privacy']);

export const otherLegalDocument = (id) => (id === 'terms' ? 'privacy' : 'terms');

/** Registration body field proving the user accepted the documents displayed by this website. */
export const legalConsentBody = () => ({
  accepted: true,
  termsVersion: documents.terms.version,
  privacyVersion: documents.privacy.version,
});
