import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { returnPathOf } from './notificationDestinations.js';
import { ROUTES } from './routeConfig.js';

/**
 * Auth pages: only while signed out. A signed-in user is sent to the page that asked for the
 * login (e.g. a notification deep link), or Home. Admins (role from the backend session) go to
 * the Admin Dashboard instead of Home, the same destination as useLogin picks after signing in.
 */
export function SignedOutOnly({ children }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status !== 'authenticated') return children;
  const returnTo = returnPathOf(location);
  const destination = user?.role === 'admin' && returnTo === ROUTES.home ? ROUTES.admin : returnTo;
  return <Navigate to={destination} replace />;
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

/**
 * Admin Dashboard pages: signed-in admins only. Signed-out visitors and guests go to Login (and
 * come back here afterwards); signed-in normal users are sent to Home. The backend enforces the
 * same rule on every admin API call, so this guard is only the user-facing side of it.
 */
export function AdminOnly({ children }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'authenticated' && user?.role === 'admin') return children;
  if (status === 'authenticated') return <Navigate to={ROUTES.home} replace />;
  return <Navigate to={ROUTES.login} replace state={{ from: `${location.pathname}${location.search}` }} />;
}
