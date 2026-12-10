import { api, apiClient, ApiClientError, isApiClientError } from '../client.js';

/**
 * With `responseType: 'blob'` an error body arrives as a Blob: read its JSON envelope so the
 * dashboard shows the backend's Arabic message (e.g. "المستند غير موجود").
 * @param {unknown} error
 */
async function blobErrorToApiError(error) {
  if (!isApiClientError(error) || !(error.details instanceof Blob)) return error;
  try {
    const body = JSON.parse(await error.details.text());
    if (body && body.success === false && typeof body.message === 'string') {
      return new ApiClientError(body.message, error.kind, error.status, { code: body.code ?? null, fieldErrors: body.errors ?? {} });
    }
  } catch {
    /* not JSON: keep the generic error */
  }
  return error;
}

/**
 * Admin Dashboard endpoints (/api/admin). The backend only answers signed-in admins (role
 * checked on every request); everyone else gets 401 / 403.
 */
const json = { headers: { 'Content-Type': 'application/json' } };

export const adminApi = {
  overview: () => api.get('/admin/overview'),
  icons: () => api.get('/admin/icons'),

  /** @param {File} file */
  uploadImage: (file) => {
    const body = new FormData();
    body.append('image', file);
    // multipart: axios drops the JSON content type and the browser sets the boundary.
    return api.post('/admin/uploads/image', body, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60_000 });
  },

  // Services
  services: () => api.get('/admin/services'),
  createService: (body) => api.post('/admin/services', body, json),
  updateService: (id, body) => api.patch(`/admin/services/${encodeURIComponent(id)}`, body, json),
  reorderServices: (parentId, orderedIds) => api.put('/admin/services/reorder', { parentId, orderedIds }, json),
  serviceImpact: (id) => api.get(`/admin/services/${encodeURIComponent(id)}/impact`),
  deleteService: (id, force = false) => api.delete(`/admin/services/${encodeURIComponent(id)}${force ? '?force=true' : ''}`),

  // Quick health check
  healthCheck: () => api.get('/admin/health-check'),
  updateHealthCheckSettings: (body) => api.put('/admin/health-check/settings', body, json),
  createQuestion: (body) => api.post('/admin/health-check/questions', body, json),
  updateQuestion: (id, body) => api.patch(`/admin/health-check/questions/${encodeURIComponent(id)}`, body, json),
  reorderQuestions: (orderedIds) => api.put('/admin/health-check/questions/reorder', { orderedIds }, json),
  questionImpact: (id) => api.get(`/admin/health-check/questions/${encodeURIComponent(id)}/impact`),
  deleteQuestion: (id, force = false) => api.delete(`/admin/health-check/questions/${encodeURIComponent(id)}${force ? '?force=true' : ''}`),

  // Users (read-only, no internal ids: a user is addressed by email)
  users: (params) => api.get('/admin/users', { params }),
  userDetails: (email) => api.get('/admin/users/details', { params: { email } }),

  // Customer documents (read-only: view and download)
  documentsSummary: () => api.get('/admin/documents/summary'),
  documentCustomers: (params) => api.get('/admin/documents/customers', { params }),
  customerDocuments: (params) => api.get('/admin/documents/customers/documents', { params }),
  /**
   * The file as a Blob, fetched with the admin session (the API never exposes public file URLs).
   * @param {string} id @param {'inline' | 'attachment'} disposition @returns {Promise<Blob>}
   */
  documentFile: async (id, disposition = 'attachment') => {
    try {
      const response = await apiClient.get(`/admin/documents/${encodeURIComponent(id)}/file`, {
        params: { disposition },
        responseType: 'blob',
        timeout: 120_000,
      });
      return response.data;
    } catch (error) {
      throw await blobErrorToApiError(error);
    }
  },

  // Notification campaigns (saving never sends; send() queues the confirmed campaign)
  campaignConfig: () => api.get('/admin/notifications/config'),
  campaigns: (params) => api.get('/admin/notifications/campaigns', { params }),
  campaign: (id) => api.get(`/admin/notifications/campaigns/${encodeURIComponent(id)}`),
  createCampaign: (body) => api.post('/admin/notifications/campaigns', body, json),
  updateCampaign: (id, body) => api.patch(`/admin/notifications/campaigns/${encodeURIComponent(id)}`, body, json),
  deleteCampaign: (id) => api.delete(`/admin/notifications/campaigns/${encodeURIComponent(id)}`),
  sendCampaign: (id, body) => api.post(`/admin/notifications/campaigns/${encodeURIComponent(id)}/send`, body, json),

  // Website SEO per page
  seoPages: () => api.get('/admin/seo/pages'),
  saveSeoPage: (key, body) => api.put(`/admin/seo/pages/${encodeURIComponent(key)}`, body, json),
  resetSeoPage: (key) => api.delete(`/admin/seo/pages/${encodeURIComponent(key)}`),
};
