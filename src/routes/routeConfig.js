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
});

/** Public routes of the legal documents (they work when opened directly or refreshed). */
export const LEGAL_PATHS = Object.freeze({ terms: ROUTES.terms, privacy: ROUTES.privacy });
