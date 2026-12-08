import { api } from '../client.js';

/**
 * Signed-in user's notification inbox and account-wide preference (/api/notifications).
 * Every action is persisted by the backend; the UI only reflects its answers.
 */

/** @returns {Promise<{ items: Array<object>, nextCursor: string | null, unreadCount: number }>} */
export const listNotifications = ({ cursor, limit } = {}) =>
  api.get('/notifications', { params: { ...(cursor && { cursor }), ...(limit && { limit }) } });

/** @returns {Promise<{ unreadCount: number }>} */
export const getUnreadCount = () => api.get('/notifications/unread-count');

/** @returns {Promise<{ notification: object }>} */
export const getNotification = (id) => api.get(`/notifications/${encodeURIComponent(id)}`);

export const markNotificationRead = (id) => api.post(`/notifications/${encodeURIComponent(id)}/read`, {});
export const markAllNotificationsRead = () => api.post('/notifications/read-all', {});
export const deleteNotification = (id) => api.delete(`/notifications/${encodeURIComponent(id)}`);
export const deleteAllNotifications = () => api.delete('/notifications');

/** @returns {Promise<{ pushEnabled: boolean, updatedAt: string | null }>} */
export const getNotificationPreferences = () => api.get('/notifications/preferences');
export const updateNotificationPreferences = (pushEnabled) => api.put('/notifications/preferences', { pushEnabled });
