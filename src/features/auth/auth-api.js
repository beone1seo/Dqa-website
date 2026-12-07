import { api } from '../../api/index.js';

/** Typed wrappers around the backend /api/auth endpoints (the same API the mobile app uses). */
export const authApi = {
  register: (body) => api.post('/auth/register', body),
  verifyEmail: (verificationToken, otp) => api.post('/auth/verify-email', { verificationToken, otp }),
  resendVerification: (verificationToken) => api.post('/auth/resend-verification', { verificationToken }),
  verificationStatus: (verificationToken) => api.post('/auth/verification-status', { verificationToken }),

  login: (identifier, password) => api.post('/auth/login', { identifier, password }),
  /** The refresh token is an HttpOnly cookie: nothing to send. */
  refresh: () => api.post('/auth/refresh', {}),
  logout: () => api.post('/auth/logout', {}),
  me: () => api.get('/auth/me'),

  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resendResetOtp: (email) => api.post('/auth/resend-reset-otp', { email }),
  verifyResetOtp: (email, otp) => api.post('/auth/verify-reset-otp', { email, otp }),
  resetPassword: (resetToken, newPassword, confirmNewPassword) =>
    api.post('/auth/reset-password', { resetToken, newPassword, confirmNewPassword }),

  /** For the future Change Password page (requires a signed-in session). */
  changePassword: (currentPassword, newPassword, confirmNewPassword) =>
    api.post('/auth/change-password', { currentPassword, newPassword, confirmNewPassword }),
};
