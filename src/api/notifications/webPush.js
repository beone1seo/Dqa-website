import { api } from '../client.js';

/** VAPID public key used to create a browser push subscription. @returns {Promise<{ publicKey: string }>} */
export const getWebPushPublicKey = () => api.get('/notifications/web-push/public-key');
