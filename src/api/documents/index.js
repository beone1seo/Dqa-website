import { blobErrorToApiError } from '../blobError.js';
import { api, apiClient } from '../client.js';

/**
 * The signed-in customer's own documents (/api/documents). The session cookie identifies the
 * customer: no request ever carries an owner or user id, and another customer's document answers
 * 404 exactly like a missing one. Files are private: they are only read through the authenticated
 * file endpoint as a Blob (there is no public URL and no storage path in any response).
 */
export const documentsApi = {
  /** @param {{ category?: 'tax' | 'legal' | 'identity', search?: string, page?: number, limit?: number }} [params] */
  list: (params) => api.get('/documents', { params }),

  /** Counts per category, bytes used and the upload limits (max size, file types). */
  summary: () => api.get('/documents/summary'),

  /**
   * Uploads one file (multipart). `onProgress(0..100)` follows the upload; `signal` cancels it.
   * @param {{ file: File, name: string, category: string, notes?: string }} input
   * @param {{ onProgress?: (percent: number) => void, signal?: AbortSignal }} [options]
   */
  upload: ({ file, name, category, notes }, { onProgress, signal } = {}) => {
    const body = new FormData();
    body.append('name', name);
    body.append('category', category);
    if (notes) body.append('notes', notes);
    body.append('file', file);
    return api.post('/documents', body, {
      // multipart: axios drops the JSON content type and the browser sets the boundary.
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
      signal,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      },
    });
  },

  /**
   * Deletes a document the customer owns. The backend refuses documents attached to a review
   * request (409 DOCUMENT_LOCKED) and answers 404 for anything that is not the customer's.
   * @param {string} id
   */
  remove: (id) => api.delete(`/documents/${encodeURIComponent(id)}`),

  /**
   * The file as a Blob, read with the customer's session.
   * @param {string} id @param {'inline' | 'attachment'} [disposition] @returns {Promise<Blob>}
   */
  file: async (id, disposition = 'attachment') => {
    try {
      const response = await apiClient.get(`/documents/${encodeURIComponent(id)}/file`, {
        params: { disposition },
        responseType: 'blob',
        timeout: 120_000,
      });
      return response.data;
    } catch (error) {
      throw await blobErrorToApiError(error);
    }
  },
};
