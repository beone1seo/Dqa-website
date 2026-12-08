import { api } from '../client.js';

/** Email verification OTP (after registration, or login to an unverified account). */
export const verifyEmail = (verificationToken, otp) => api.post('/auth/verify-email', { verificationToken, otp });

export const resendVerification = (verificationToken) => api.post('/auth/resend-verification', { verificationToken });

export const getVerificationStatus = (verificationToken) => api.post('/auth/verification-status', { verificationToken });
