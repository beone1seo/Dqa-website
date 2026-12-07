import { createContext, use } from 'react';

/** @type {import('react').Context<any>} */
export const AuthContext = createContext(null);

/** Session state and auth actions (see AuthProvider). */
export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
