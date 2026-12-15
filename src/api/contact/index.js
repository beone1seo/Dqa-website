import { api } from '../client.js';

export const contactApi = {
  info: () => api.get('/contact'),
  /** `clientKey` makes a retry safe. Returns { message: { number, id? } } (id for a signed-in sender). */
  send: (body) => api.post('/contact/messages', body),
  messages: (params) => api.get('/contact/messages', { params }),
  message: (id) => api.get(`/contact/messages/${encodeURIComponent(id)}`),
  reply: (id, body) => api.post(`/contact/messages/${encodeURIComponent(id)}/replies`, { body }),
};
