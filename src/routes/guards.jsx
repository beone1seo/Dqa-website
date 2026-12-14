import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { useAdminAccess } from '../features/admin-access/admin-access-store.js';
import { ADMIN_NAV } from '../layouts/AdminSidebar.jsx';
import { AdminLayout } from '../layouts/AdminLayout.jsx';
import { CardsSkeleton, EmptyState, ErrorState } from '../pages/admin/components/AdminUi.jsx';
import { returnPathOf } from './notificationDestinations.js';
import { ROUTES } from './routeConfig.js';

/**
 * Auth pages: only while signed out. A signed-in user is sent to the page that asked for the
 * login (e.g. a notification deep link), or Home, the same destination as useLogin picks after
 * signing in. Admins see the public website there with the Dashboard sidebar (AdminDock).
 */
export function SignedOutOnly({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status !== 'authenticated') return children;
  return <Navigate to={returnPathOf(location)} replace />;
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
 *
 * `page`: the permission page the route belongs to ("إدارة المسؤولين والصلاحيات"). Without its
 * "view" permission the page shows "غير مصرح لك بالوصول" (a direct URL included). The overview
 * sends an administrator without access to it to its first permitted page instead.
 */
export function AdminOnly({ children, page }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'authenticated' && user?.role === 'admin') return page ? <PagePermission page={page}>{children}</PagePermission> : children;
  if (status === 'authenticated') return <Navigate to={ROUTES.home} replace />;
  return <Navigate to={ROUTES.login} replace state={{ from: `${location.pathname}${location.search}` }} />;
}

function PagePermission({ page, children }) {
  const { status, can, retry, error } = useAdminAccess();
  if (status === 'loading' || status === 'idle') {
    return (
      <AdminLayout title="لوحة التحكم">
        <CardsSkeleton count={2} />
      </AdminLayout>
    );
  }
  if (status === 'error') {
    return (
      <AdminLayout title="لوحة التحكم">
        <ErrorState error={error ?? { message: 'تعذر التحقق من صلاحياتك' }} onRetry={retry} />
      </AdminLayout>
    );
  }
  if (can(page)) return children;
  if (page === 'overview') {
    const first = ADMIN_NAV.find((item) => can(item.page));
    if (first) return <Navigate to={first.to} replace />;
  }
  return <NotAuthorized />;
}

/** Shown for a Dashboard page the administrator may not open (or after its access was removed). */
export function NotAuthorized() {
  return (
    <AdminLayout title="غير مصرح">
      <EmptyState icon="lock" title="غير مصرح لك بالوصول" text="لا تملك صلاحية فتح هذه الصفحة. تواصل مع المسؤول الرئيسي إذا كنت تحتاج إليها." />
    </AdminLayout>
  );
}
