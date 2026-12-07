import { api } from '../../api/index.js';

/** Backend push-destination endpoints (/api/notifications). */
export const notificationsApi = {
  /** @returns {Promise<{ publicKey: string }>} */
  webPushPublicKey: () => api.get('/notifications/web-push/public-key'),
  /** Registers / refreshes a browser subscription (attached to the user when signed in, else guest). */
  register: (installationId, subscription) => api.put('/notifications/subscriptions', { channel: 'web', installationId, subscription }),
  remove: (installationId, key) => api.post('/notifications/subscriptions/remove', { installationId, key }),
};
