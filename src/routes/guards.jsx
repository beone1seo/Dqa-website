import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { returnPathOf } from './notificationDestinations.js';
import { ROUTES } from './routeConfig.js';

/**
 * Auth pages: only while signed out. A signed-in user is sent to the page that asked for the
 * login (e.g. a notification deep link), or Home.
 */
export function SignedOutOnly({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  return status === 'authenticated' ? <Navigate to={returnPathOf(location)} replace /> : children;
}

/**
 * Pages that need an account (notification inbox). Guests and signed-out visitors go to Login,
 * which brings them back here (with the same query, e.g. ?open=<id>) after signing in.
 */
export function SignedInOnly({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'authenticated') return children;
  return <Navigate to={ROUTES.login} replace state={{ from: `${location.pathname}${location.search}` }} />;
}
