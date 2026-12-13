import { blobErrorToApiError } from '../blobError.js';
import { api, apiClient } from '../client.js';

const requestUrl = (id, rest = '') => `/review-requests/${encodeURIComponent(id)}${rest}`;

/**
 * "طلباتي": the signed-in customer's own requests. The session decides whose records are read; no
 * user id is ever sent, and another customer's request answers 404 like a missing one.
 */
export const requestsApi = {
  /**
   * Every request of the customer in one list: questionnaires, document reviews and contact messages.
   * @param {{ type?: 'service' | 'documents' | 'contact', page?: number, limit?: number }} [params]
   */
  list: (params) => api.get('/my-requests', { params }),
  /** One service / document review request with its answers, messages, documents, offers, files and timeline. */
  request: (id) => api.get(requestUrl(id)),
  /** Details already known about the customer, offered in the booking form. */
  profileDefaults: () => api.get('/review-requests/profile-defaults'),
  /** Final step of a service's questions. `clientKey` makes a retry safe. */
  createFromQuestionnaire: (body) => api.post('/review-requests/questionnaire', body),
  /** @param {{ body?: string, documents?: { id: string }[] }} body */
  reply: (id, body) => api.post(requestUrl(id, '/messages'), body),
  addDocuments: (id, documentIds) => api.post(requestUrl(id, '/documents'), { documents: documentIds.map((documentId) => ({ id: documentId })) }),
  acceptOffer: (id, offerId) => api.post(requestUrl(id, `/offers/${encodeURIComponent(offerId)}/accept`), {}),
  rejectOffer: (id, offerId, reason) => api.post(requestUrl(id, `/offers/${encodeURIComponent(offerId)}/reject`), reason ? { reason } : {}),
  /** A file DQA added to the request, as a Blob read with the session (no public URL exists). */
  file: async (id, fileId, disposition = 'attachment') => {
    try {
      const response = await apiClient.get(requestUrl(id, `/files/${encodeURIComponent(fileId)}`), { params: { disposition }, responseType: 'blob', timeout: 120_000 });
      return response.data;
    } catch (error) {
      throw await blobErrorToApiError(error);
    }
  },
};
