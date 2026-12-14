import { Link, NavLink } from 'react-router-dom';

import { Icon } from '../design-system/Icon.jsx';
import { useAdminAccess } from '../features/admin-access/admin-access-store.js';
import { HomeLogo } from '../pages/home/components/HomeBits.jsx';
import { ROUTES } from '../routes/routeConfig.js';

/**
 * Every Admin Dashboard page (the routes and their AdminOnly guards are in routes/index.jsx).
 * `page`: the permission page key (backend admin-access/permissions.ts); an administrator sees only
 * the pages it may view.
 */
export const ADMIN_NAV = [
  { to: ROUTES.admin, page: 'overview', label: 'نظرة عامة', icon: 'home', end: true },
  { to: ROUTES.adminServices, page: 'services', label: 'إدارة الخدمات', icon: 'account_tree' },
  { to: ROUTES.adminHealthCheck, page: 'health-check', label: 'الفحص السريع', icon: 'fact_check' },
  { to: ROUTES.adminQuestionnaires, page: 'questionnaires', label: 'أسئلة الخدمات', icon: 'quiz' },
  { to: ROUTES.adminUsers, page: 'users', label: 'المستخدمون', icon: 'group' },
  { to: ROUTES.adminMessages, page: 'messages', label: 'رسائل التواصل', icon: 'mail' },
  { to: ROUTES.adminReviewRequests, page: 'review-requests', label: 'طلبات العملاء', icon: 'rate_review' },
  { to: ROUTES.adminDocuments, page: 'documents', label: 'مستندات العملاء', icon: 'folder_shared' },
  { to: ROUTES.adminNotifications, page: 'notifications', label: 'إدارة الإشعارات', icon: 'campaign' },
  { to: ROUTES.adminPages, page: 'pages', label: 'إدارة الصفحات', icon: 'article' },
  { to: ROUTES.adminArticles, page: 'articles', label: 'المقالات', icon: 'newspaper' },
  { to: ROUTES.adminPricing, page: 'pricing', label: 'إدارة الأسعار', icon: 'payments' },
  { to: ROUTES.adminCalculators, page: 'calculators', label: 'إدارة الآلة الحاسبة', icon: 'calculate' },
  { to: ROUTES.adminContact, page: 'contact', label: 'بيانات التواصل', icon: 'call' },
  { to: ROUTES.adminSeo, page: 'seo', label: 'إدارة SEO', icon: 'travel_explore' },
  { to: ROUTES.adminAdmins, page: 'admins', label: 'إدارة المسؤولين والصلاحيات', icon: 'admin_panel_settings' },
  { to: ROUTES.adminLogs, page: 'logs', label: 'Logs', icon: 'history' },
];

/**
 * Admin Dashboard navigation (navy sidebar on the right; a drawer on small screens): every
 * Dashboard page, "اتجه للموقع" (the public website, the session stays signed in) and sign out.
 * Used by the Dashboard pages (AdminLayout) and on the public website for admins (AdminDock).
 */
export function AdminSidebar({ id, open, onSignOut, onNavigate }) {
  const { can } = useAdminAccess();
  const items = ADMIN_NAV.filter((item) => can(item.page));
  return (
    <aside id={id} className={`adm-sidebar${open ? ' is-open' : ''}`} aria-label="قائمة لوحة التحكم">
      <div className="adm-sidebar__brand">
        <HomeLogo tone="light" size={30} />
        <span className="adm-sidebar__caption">لوحة التحكم</span>
      </div>
      <nav className="adm-nav" aria-label="صفحات لوحة التحكم">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => `adm-nav__link${isActive ? ' is-active' : ''}`}>
            <Icon name={item.icon} size={20} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="adm-sidebar__foot">
        <Link to={ROUTES.home} className="adm-nav__link adm-nav__link--site" onClick={onNavigate}>
          <Icon name="language" size={20} />
          اتجه للموقع
        </Link>
        <button type="button" className="adm-nav__link" onClick={onSignOut}>
          <Icon name="logout" size={20} />
          تسجيل الخروج
        </button>
      </div>
    </aside>
  );
}
