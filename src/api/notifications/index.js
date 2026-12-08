/** Backend notification endpoints (/api/notifications). */
import {
  deleteAllNotifications,
  deleteNotification,
  getNotification,
  getNotificationPreferences,
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from './inbox.js';
import { registerWebSubscription, removeSubscription } from './subscriptions.js';
import { getWebPushPublicKey } from './webPush.js';

export const notificationsApi = {
  // Push destinations of this browser (guests and signed-in users)
  webPushPublicKey: getWebPushPublicKey,
  register: registerWebSubscription,
  remove: removeSubscription,
  // Inbox and account-wide preference (signed-in users)
  list: listNotifications,
  unreadCount: getUnreadCount,
  get: getNotification,
  markRead: markNotificationRead,
  markAllRead: markAllNotificationsRead,
  deleteOne: deleteNotification,
  deleteAll: deleteAllNotifications,
  preferences: getNotificationPreferences,
  updatePreferences: updateNotificationPreferences,
};
