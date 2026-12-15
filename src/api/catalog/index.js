import { api } from '../client.js';

export const catalogApi = {
  /** @returns {Promise<{ services: import('../../features/catalog/types.js').ServiceNode[] }>} */
  services: () => api.get('/services'),
  /** @returns {Promise<import('../../features/catalog/types.js').HealthCheckFlow>} */
  healthCheck: () => api.get('/health-check'),
  /** Guided questions of a service: messages, answers and where each answer leads, all resolved by the backend. */
  questionnaire: (serviceId) => api.get(`/services/${encodeURIComponent(serviceId)}/questionnaire`),
  questionnairePrice: (serviceId, answers) => api.post(`/services/${encodeURIComponent(serviceId)}/questionnaire/price`, { answers }),
};
