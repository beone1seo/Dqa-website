import { api } from '../client.js';

/**
 * "تواصل معانا" (/api/contact). Guests can read the contact details and send the form; the
 * conversations are the signed-in customer's own (the session decides, no user id is ever sent).
 */
export const contactApi = {
  /**
   * @returns {Promise<{ phones: Channel[], whatsapp: Channel[], emails: Channel[],
   *   address: { text: string, mapUrl: string | null } | null,
   *   socialLinks: { id: string, label: string, icon: string, url: string }[],
   *   topics: { value: string, label: string }[] }>} Channel: { id, label, value, href }
   */
  info: () => api.get('/contact'),
  /** `clientKey` makes a retry safe. Returns { message: { number, id? } } (id for a signed-in sender). */
  send: (body) => api.post('/contact/messages', body),
  messages: (params) => api.get('/contact/messages', { params }),
  message: (id) => api.get(`/contact/messages/${encodeURIComponent(id)}`),
  reply: (id, body) => api.post(`/contact/messages/${encodeURIComponent(id)}/replies`, { body }),
};
