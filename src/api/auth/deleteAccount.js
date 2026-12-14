import { api } from '../client.js';

/**
 * Deletes the signed-in account (POST /api/auth/delete-account, the same endpoint the mobile app uses).
 * The server revokes every session and clears the session cookies.
 */
export const deleteAccount = () => api.post('/auth/delete-account', { confirm: true });
