/**
 * Every website URL, in one place. Pages, links and redirects use these constants; the route
 * table itself is in routes/index.jsx.
 */
export const ROUTES = Object.freeze({
  home: '/',
  login: '/login',
  register: '/register',
  verifyEmail: '/verify-email',
  forgotPassword: '/forgot-password',
  verifyResetOtp: '/verify-reset-otp',
  resetPassword: '/reset-password',
  resetSuccess: '/reset-success',
  /**
   * Content pages (من نحن, the legal documents, pages added in the Dashboard) have no fixed address:
   * each lives at /<slug>, slug managed in the Dashboard ("إدارة الصفحات") and read from the API.
   * /pages/<key> is the stable address of a page by key: it redirects to the current slug.
   */
  pages: '/pages',
  /** The signed-in customer's documents, and adding one (designs dqa_web_my_documents / add_document). */
  myDocuments: '/documents',
  addDocument: '/documents/new',
  /** The signed-in customer's profile, its missing data, and changing the password (designs dqa_web_profile_*). */
  profile: '/profile',
  completeProfile: '/profile/complete',
  changePassword: '/profile/change-password',
  /** Notification inbox (signed in). ?open=<id> resolves a tapped push; ?focus=<id> highlights one. */
  notifications: '/notifications',
  /** Every service (references 12 / 13); a service or sub-service is /services/<slug>/<child-slug>/... */
  services: '/services',
  /** Quick health check (references 14 / 16). */
  healthCheck: '/health-check',
  /** "أسعارنا" (designs dqa_web_pricing_desktop_responsive / dqa_pricing), prices from GET /api/pricing. */
  pricing: '/pricing',
  /** "الآلة الحاسبة" (DQA_Dynamic_Client_System_v13.xlsx); its pages are /calculator/<tax|advisor|references>. */
  calculator: '/calculator',
  /** Admin Dashboard (role admin only). */
  admin: '/admin',
  adminServices: '/admin/services',
  adminHealthCheck: '/admin/health-check',
  /** Questions and answers of the services (?service=<id> opens one service's questions). */
  adminQuestionnaires: '/admin/questionnaires',
  adminUsers: '/admin/users',
  /** Customers and their uploaded documents (read-only). */
  adminDocuments: '/admin/documents',
  /** Customer review requests (queue); one request is /admin/review-requests/<id>. */
  adminReviewRequests: '/admin/review-requests',
  /** Website SEO per page. */
  adminSeo: '/admin/seo',
  /** Managed content pages: system pages and pages added by admins. */
  adminPages: '/admin/pages',
  /** "تواصل معانا": contact details and form (?service=<id> / ?topic=<subject> preselect the request). */
  contact: '/contact',
  /** One conversation of the customer with DQA is /messages/<id>; /messages redirects to "طلباتي" (?section=messages). */
  messages: '/messages',
  /**
   * "طلباتي": the customer's submitted requests and (?section=messages) conversations with DQA; one
   * request is /requests/<id> (?focus=documents opens its documents).
   */
  requests: '/requests',
  /** Contact form messages (inbox); one conversation is /admin/messages/<id>. */
  adminMessages: '/admin/messages',
  /** Contact details and social links. */
  adminContact: '/admin/contact',
  /** "إدارة الأسعار": pricing sections and items. */
  adminPricing: '/admin/pricing',
  /** "إدارة الآلة الحاسبة": pages, calculators, advisor rules and their approval, references. */
  adminCalculators: '/admin/calculators',
  /** "أيقونة التطبيق": the app's seasonal launcher icon (default, Ramadan, Eid). */
  adminAppIcon: '/admin/app-icon',
  /** Notification campaigns (compose, send, history). */
  adminNotifications: '/admin/notifications',
  /** "إدارة المسؤولين والصلاحيات": administrators, invitations, roles. */
  adminAdmins: '/admin/admins',
  /** "Logs": the append-only audit trail of the Dashboard. */
  adminLogs: '/admin/logs',
  /** An invitation to join the Dashboard administrators (?invitation=<reference>), any signed-in account. */
  adminInvitation: '/admin-invitation',
  /** "المقالات": published articles (public), /articles/<slug> for one article. */
  articles: '/articles',
  /** "المقالات" in the Dashboard: list, /new, /<id> (editor), /<id>/preview. */
  adminArticles: '/admin/articles',
});

/**
 * Contact form, opened for a request: a service (by its stable id) or a subject
 * ("consultation", "appointment", "quote").
 * @param {{ serviceId?: string, topic?: string }} [request]
 */
export function contactPath({ serviceId, topic } = {}) {
  if (serviceId) return `${ROUTES.contact}?service=${encodeURIComponent(serviceId)}`;
  return topic ? `${ROUTES.contact}?topic=${encodeURIComponent(topic)}` : ROUTES.contact;
}

/** One page of "الآلة الحاسبة": 'tax' | 'advisor' | 'references'. */
export const calculatorPagePath = (key) => `${ROUTES.calculator}/${encodeURIComponent(key)}`;

/** @param {string} id @param {'documents'} [focus] */
export const requestPath = (id, focus) => `${ROUTES.requests}/${encodeURIComponent(id)}${focus ? `?focus=${focus}` : ''}`;
export const messagePath = (id) => `${ROUTES.messages}/${encodeURIComponent(id)}`;
export const articlePath = (slug) => `${ROUTES.articles}/${encodeURIComponent(slug)}`;
export const adminArticlePath = (id) => `${ROUTES.adminArticles}/${encodeURIComponent(id)}`;
export const adminArticlePreviewPath = (id) => `${ROUTES.adminArticles}/${encodeURIComponent(id)}/preview`;
export const adminMessagePath = (id) => `${ROUTES.adminMessages}/${encodeURIComponent(id)}`;
/** The documents of the customer who uploaded this document. */
export const adminUploadedDocumentPath = (id) => `${ROUTES.adminDocuments}?document=${encodeURIComponent(id)}`;

/** Admin page of one review request. */
export const adminReviewRequestPath = (id) => `${ROUTES.adminReviewRequests}/${encodeURIComponent(id)}`;
