import { api } from '../client.js';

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
};
