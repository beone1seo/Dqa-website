export const LEGAL_PAGE_DESIGN = {
  terms: { icon: 'description', numberBadges: false },
  privacy: { icon: 'verified_user', numberBadges: true },
};

/** Design of a legal-layout page: the system documents' own, a neutral one for pages added later. */
export const legalDesign = (key) => LEGAL_PAGE_DESIGN[key] ?? { icon: 'description', numberBadges: false };

/** The other registration document (related-document card), or null for any other page. */
export const relatedLegalDocument = (key) => (key === 'terms' ? 'privacy' : key === 'privacy' ? 'terms' : null);

/** DOM id of a section heading target (used by the table of contents). */
export const sectionId = (documentId, number) => `${documentId}-section-${number}`;

/** "آخر تحديث" of a published document (its publication date), in Arabic. */
export const formatUpdated = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
};

/** Line under the date in the status card: the page's own note, or its number of sections. */
export const statusLine = (page) => page.statusNote || `${page.sections?.length ?? 0} بندًا تنظيميًا`;
