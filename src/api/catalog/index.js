import { api } from '../client.js';

/**
 * Public content managed from the Admin Dashboard (the same endpoints the mobile app uses).
 *   services:     active service tree, main services -> sub-services at any depth
 *   healthCheck:  quick health check flow; every answer's destination is already resolved
 */
export const catalogApi = {
  /** @returns {Promise<{ services: import('../../features/catalog/types.js').ServiceNode[] }>} */
  services: () => api.get('/services'),
  /** @returns {Promise<import('../../features/catalog/types.js').HealthCheckFlow>} */
  healthCheck: () => api.get('/health-check'),
  /** Guided questions of a service: messages, answers and where each answer leads, all resolved by the backend. */
  questionnaire: (serviceId) => api.get(`/services/${encodeURIComponent(serviceId)}/questionnaire`),
  /**
   * "السعر الاسترشادي" of the final step for the answers given (decided by the backend).
   * @returns {Promise<{ price: { amount: number, currency: string, period: string, label: string, note: string } | null }>}
   */
  questionnairePrice: (serviceId, answers) => api.post(`/services/${encodeURIComponent(serviceId)}/questionnaire/price`, { answers }),
};
