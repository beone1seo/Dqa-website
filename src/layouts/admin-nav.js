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
  { to: ROUTES.adminAppIcon, page: 'app-icon', label: 'أيقونة التطبيق', icon: 'smartphone' },
  { to: ROUTES.adminSeo, page: 'seo', label: 'إدارة SEO', icon: 'travel_explore' },
  { to: ROUTES.adminAdmins, page: 'admins', label: 'إدارة المسؤولين والصلاحيات', icon: 'admin_panel_settings' },
  { to: ROUTES.adminLogs, page: 'logs', label: 'Logs', icon: 'history' },
];
