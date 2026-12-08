import { api } from '../client.js';

/** Signs in with an email or Egyptian mobile number. The session is set as HttpOnly cookies. */
export const login = (identifier, password) => api.post('/auth/login', { identifier, password });
