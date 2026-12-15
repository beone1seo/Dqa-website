import { api } from '../client.js';

export const profileApi = {
  get: () => api.get('/profile'),
  /** Only the fields sent are changed; null clears an optional one. */
  update: (changes) => api.patch('/profile', changes),
};
