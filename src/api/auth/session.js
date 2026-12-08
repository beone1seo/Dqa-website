import { api } from '../client.js';

/** Rotates the HttpOnly refresh cookie and returns the signed-in user. */
export const refreshSession = () => api.post('/auth/refresh', {});

/** Profile of the signed-in user. */
export const getCurrentUser = () => api.get('/auth/me');
