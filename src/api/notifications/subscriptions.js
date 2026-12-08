import { api } from '../client.js';

/** Registers / refreshes a browser subscription (attached to the user when signed in, else guest). */
export const registerWebSubscription = (installationId, subscription) =>
  api.put('/notifications/subscriptions', { channel: 'web', installationId, subscription });

export const removeSubscription = (installationId, key) => api.post('/notifications/subscriptions/remove', { installationId, key });
