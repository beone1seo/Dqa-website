/**
 * Website page chrome of the legal documents (design references: ش / شش / ششش for the terms,
 * سس / سسس / سسسس for the privacy policy, "س وش" for both at phone width). Only the framing copy
 * lives here: page heading, introduction, status card, table-of-contents heading and the related
 * document card. The legal text itself (sections) and its version come from the shared
 * content/legal/legal-documents.json, identical to the mobile app and accepted at registration.
 */
export const LEGAL_PAGE_CONTENT = {
  terms: {
    heading: 'الشروط والأحكام المنظمة للخدمة',
    intro:
      'توضح هذه الوثيقة الضوابط القانونية والمهنية لاستخدام الموقع الإلكتروني وطلب الخدمات المحاسبية والضريبية والقانونية من مكتب دقة.',
    icon: 'description',
    statusMeta: (sectionCount) => `${sectionCount} بندًا تنظيميًا`,
    tocHeading: 'بنود الشروط والأحكام',
    numberBadges: false,
    related: {
      title: 'سياسة الخصوصية',
      text: 'تعرف على كيفية جمع وحماية واستخدام بياناتك ومستنداتك المالية داخل منصة دقة.',
      action: 'قراءة سياسة الخصوصية',
    },
  },
  privacy: {
    heading: 'سياسة الخصوصية وحماية البيانات',
    intro:
      'نلتزم في مكتب دقة للحلول المالية والمراجعة بأعلى معايير السرية المهنية وحماية البيانات الشخصية والمستندات المالية لعملائنا وزوار موقعنا.',
    icon: 'verified_user',
    statusMeta: () => 'تطبق على الموقع والتطبيق',
    tocHeading: 'محتويات السياسة',
    numberBadges: true,
    related: {
      title: 'الشروط والأحكام',
      text: 'اطلع على الضوابط المنظمة لاستخدام الموقع وطلب الخدمات المحاسبية والقانونية من مكتب دقة.',
      action: 'قراءة الشروط والأحكام',
    },
  },
};

/** DOM id of a section heading target (used by the table of contents). */
export const sectionId = (documentId, number) => `${documentId}-section-${number}`;
