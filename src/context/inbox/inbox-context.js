import { createContext, use } from 'react';

export const InboxContext = createContext(null);

/** Notification inbox of the signed-in user (see InboxProvider). */
export function useInbox() {
  const value = use(InboxContext);
  if (!value) throw new Error('useInbox must be used inside <InboxProvider>');
  return value;
}
