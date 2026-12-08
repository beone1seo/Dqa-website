import { createContext, use } from 'react';

export const NotificationsContext = createContext(null);

/** Browser push notification state and actions (see NotificationsProvider). */
export function useWebNotifications() {
  const value = use(NotificationsContext);
  if (!value) throw new Error('useWebNotifications must be used inside <NotificationsProvider>');
  return value;
}
