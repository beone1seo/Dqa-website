import { api } from '../client.js';

export const register = (body) => api.post('/auth/register', body);
