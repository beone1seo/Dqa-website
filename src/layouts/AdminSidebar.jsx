import { Link, NavLink } from 'react-router-dom';

import { Icon } from '../design-system/Icon.jsx';
import { useAdminAccess } from '../features/admin-access/admin-access-store.js';
import { HomeLogo } from '../pages/home/components/HomeBits.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import { ADMIN_NAV } from './admin-nav.js';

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
          <NavLink title={`لوحة التحكم: ${item.label}`}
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
        <Link title="الخروج من لوحة التحكم إلى موقع دقة" to={ROUTES.home} className="adm-nav__link adm-nav__link--site" onClick={onNavigate}>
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
