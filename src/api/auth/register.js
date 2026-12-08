import { api } from '../client.js';

/**
 * Creates an account and starts email verification.
 * @param {object} body registration payload (names, email, phone, passwords, optional volume, legalConsent)
 * @returns {Promise<{ email: string, maskedEmail: string, verificationToken: string, expiresInSeconds: number, resendAvailableInSeconds: number }>}
 */
export const register = (body) => api.post('/auth/register', body);
