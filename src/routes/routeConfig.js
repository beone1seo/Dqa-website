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
  /** من نحن (content managed in the Dashboard, "إدارة الصفحات"). */
  about: '/about',
  terms: '/terms',
  privacy: '/privacy',
  /** The signed-in customer's documents, and adding one (designs dqa_web_my_documents / add_document). */
  myDocuments: '/documents',
  addDocument: '/documents/new',
  /** Notification inbox (signed in). ?open=<id> resolves a tapped push; ?focus=<id> highlights one. */
  notifications: '/notifications',
  /** Every service (references 12 / 13); a service or sub-service is /services/<slug>/<child-slug>/... */
  services: '/services',
  /** Quick health check (references 14 / 16). */
  healthCheck: '/health-check',
  /** Admin Dashboard (role admin only). */
  admin: '/admin',
  adminServices: '/admin/services',
  adminHealthCheck: '/admin/health-check',
  adminUsers: '/admin/users',
  /** Customers and their uploaded documents (read-only). */
  adminDocuments: '/admin/documents',
  /** Customer review requests (queue); one request is /admin/review-requests/<id>. */
  adminReviewRequests: '/admin/review-requests',
  /** Website SEO per page. */
  adminSeo: '/admin/seo',
  /** Managed content pages: من نحن, سياسة الخصوصية, الشروط والأحكام. */
  adminPages: '/admin/pages',
  /** Notification campaigns (compose, send, history). */
  adminNotifications: '/admin/notifications',
});

/** Admin page of one review request. */
export const adminReviewRequestPath = (id) => `${ROUTES.adminReviewRequests}/${encodeURIComponent(id)}`;

/** Public routes of the legal documents (they work when opened directly or refreshed). */
export const LEGAL_PATHS = Object.freeze({ terms: ROUTES.terms, privacy: ROUTES.privacy });
