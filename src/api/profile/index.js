import { api } from '../client.js';

/**
 * The signed-in user's own profile (/api/profile). The session cookie identifies the account: no
 * user id is ever sent. Both calls return `{ user, profile, completion: { complete, missingFields } }`.
 */
export const profileApi = {
  get: () => api.get('/profile'),
  /** Only the fields sent are changed; null clears an optional one. */
  update: (changes) => api.patch('/profile', changes),
};
