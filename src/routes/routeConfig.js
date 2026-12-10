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
  terms: '/terms',
  privacy: '/privacy',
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
  /** Website SEO per page. */
  adminSeo: '/admin/seo',
  /** Notification campaigns (compose, send, history). */
  adminNotifications: '/admin/notifications',
});

/** Public routes of the legal documents (they work when opened directly or refreshed). */
export const LEGAL_PATHS = Object.freeze({ terms: ROUTES.terms, privacy: ROUTES.privacy });
