import { blobErrorToApiError } from '../blobError.js';
import { api, apiClient } from '../client.js';

export const documentsApi = {
  /** @param {{ category?: 'tax' | 'legal' | 'identity', search?: string, page?: number, limit?: number }} [params] */
  list: (params) => api.get('/documents', { params }),

  /** Counts per category, bytes used and the upload limits (max size, file types). */
  summary: () => api.get('/documents/summary'),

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

  remove: (id) => api.delete(`/documents/${encodeURIComponent(id)}`),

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
