import { api } from '../client.js';

export const pricingApi = {
  get: () => api.get('/pricing'),
};
