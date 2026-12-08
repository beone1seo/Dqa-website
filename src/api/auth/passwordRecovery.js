import { api } from '../client.js';

/** Password recovery: request a code, re-send it, verify it, then set the new password. */
export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });

export const resendResetOtp = (email) => api.post('/auth/resend-reset-otp', { email });

/** @returns {Promise<{ resetToken: string, expiresInSeconds: number }>} single-use reset authorization */
export const verifyResetOtp = (email, otp) => api.post('/auth/verify-reset-otp', { email, otp });

export const resetPassword = (resetToken, newPassword, confirmNewPassword) =>
  api.post('/auth/reset-password', { resetToken, newPassword, confirmNewPassword });
