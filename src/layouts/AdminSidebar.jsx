import { Link, NavLink } from 'react-router-dom';

import { Icon } from '../design-system/Icon.jsx';
import { HomeLogo } from '../pages/home/components/HomeBits.jsx';
import { ROUTES } from '../routes/routeConfig.js';

/** Every Admin Dashboard page (the routes and their AdminOnly guards are in routes/index.jsx). */
export const ADMIN_NAV = [
  { to: ROUTES.admin, label: 'نظرة عامة', icon: 'home', end: true },
  { to: ROUTES.adminServices, label: 'إدارة الخدمات', icon: 'account_tree' },
  { to: ROUTES.adminHealthCheck, label: 'الفحص السريع', icon: 'fact_check' },
  { to: ROUTES.adminQuestionnaires, label: 'أسئلة الخدمات', icon: 'quiz' },
  { to: ROUTES.adminUsers, label: 'المستخدمون', icon: 'group' },
  { to: ROUTES.adminMessages, label: 'رسائل التواصل', icon: 'mail' },
  { to: ROUTES.adminReviewRequests, label: 'طلبات العملاء', icon: 'rate_review' },
  { to: ROUTES.adminDocuments, label: 'مستندات العملاء', icon: 'folder_shared' },
  { to: ROUTES.adminNotifications, label: 'إدارة الإشعارات', icon: 'campaign' },
  { to: ROUTES.adminPages, label: 'إدارة الصفحات', icon: 'article' },
  { to: ROUTES.adminPricing, label: 'إدارة الأسعار', icon: 'payments' },
  { to: ROUTES.adminCalculators, label: 'إدارة الآلة الحاسبة', icon: 'calculate' },
  { to: ROUTES.adminContact, label: 'بيانات التواصل', icon: 'call' },
  { to: ROUTES.adminSeo, label: 'إدارة SEO', icon: 'travel_explore' },
];

/**
 * Admin Dashboard navigation (navy sidebar on the right; a drawer on small screens): every
 * Dashboard page, "اتجه للموقع" (the public website, the session stays signed in) and sign out.
 * Used by the Dashboard pages (AdminLayout) and on the public website for admins (AdminDock).
 */
export function AdminSidebar({ id, open, onSignOut, onNavigate }) {
  return (
    <aside id={id} className={`adm-sidebar${open ? ' is-open' : ''}`} aria-label="قائمة لوحة التحكم">
      <div className="adm-sidebar__brand">
        <HomeLogo tone="light" size={30} />
        <span className="adm-sidebar__caption">لوحة التحكم</span>
      </div>
      <nav className="adm-nav" aria-label="صفحات لوحة التحكم">
        {ADMIN_NAV.map((item) => (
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
