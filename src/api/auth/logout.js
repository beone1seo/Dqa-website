import { api } from '../client.js';

/** Ends the cookie session on the server (the refresh token is an HttpOnly cookie: nothing to send). */
export const logout = () => api.post('/auth/logout', {});
