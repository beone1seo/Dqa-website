import { api } from '../client.js';

export const deleteAccount = () => api.post('/auth/delete-account', { confirm: true });
