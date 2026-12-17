import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { useAuth } from '../context/auth/auth-context.js';
import { AdminDock } from '../layouts/AdminDock.jsx';
import { SeoProvider } from '../features/seo/SeoManager.jsx';
import AdminAppIconPage from '../pages/admin/AdminAppIconPage.jsx';
import AdminContactPage from '../pages/admin/AdminContactPage.jsx';
import AdminDocumentsPage from '../pages/admin/AdminDocumentsPage.jsx';
import AdminHealthCheckPage from '../pages/admin/AdminHealthCheckPage.jsx';
import AdminMessageDetailPage from '../pages/admin/AdminMessageDetailPage.jsx';
import AdminMessagesPage from '../pages/admin/AdminMessagesPage.jsx';
import AdminNotificationsPage from '../pages/admin/AdminNotificationsPage.jsx';
import AdminOverviewPage from '../pages/admin/AdminOverviewPage.jsx';
import AdminPagesPage from '../pages/admin/AdminPagesPage.jsx';
import AdminPricingPage from '../pages/admin/AdminPricingPage.jsx';
import AdminCalculatorsPage from '../pages/admin/AdminCalculatorsPage.jsx';
import AdminQuestionnairesPage from '../pages/admin/AdminQuestionnairesPage.jsx';
import AdminReviewRequestDetailPage from '../pages/admin/AdminReviewRequestDetailPage.jsx';
import AdminReviewRequestsPage from '../pages/admin/AdminReviewRequestsPage.jsx';
import AdminSeoPage from '../pages/admin/AdminSeoPage.jsx';
import AdminServicesPage from '../pages/admin/AdminServicesPage.jsx';
import AdminUsersPage from '../pages/admin/AdminUsersPage.jsx';
import AdminAdminsPage from '../pages/admin/AdminAdminsPage.jsx';
import AdminLogsPage from '../pages/admin/AdminLogsPage.jsx';
import AdminArticlesPage from '../pages/admin/AdminArticlesPage.jsx';
import AdminArticleEditorPage from '../pages/admin/AdminArticleEditorPage.jsx';
import AdminArticlePreviewPage from '../pages/admin/AdminArticlePreviewPage.jsx';
import ArticlesPage from '../pages/articles/ArticlesPage.jsx';
import ArticlePage from '../pages/articles/ArticlePage.jsx';
import AdminInvitationPage from '../pages/admin-invitation/AdminInvitationPage.jsx';
import ContactPage from '../pages/contact/ContactPage.jsx';
import DeleteAccountPage from '../pages/delete-account/DeleteAccountPage.jsx';
import MessagePage from '../pages/contact/MessagePage.jsx';
import MessagesPage from '../pages/contact/MessagesPage.jsx';
import AddDocumentPage from '../pages/documents/AddDocumentPage.jsx';
import MyDocumentsPage from '../pages/documents/MyDocumentsPage.jsx';
import { ContentPageModalRoute, ContentPageRoute, MissingAddress, PageKeyRoute } from '../features/content-pages/ContentPageRoute.jsx';
import ForgotPasswordPage from '../pages/forgot-password/ForgotPasswordPage.jsx';
import HealthCheckPage from '../pages/health-check/HealthCheckPage.jsx';
import PricingPage from '../pages/pricing/PricingPage.jsx';
import CalculatorSectionPage from '../pages/calculator/CalculatorSectionPage.jsx';
import HomePage from '../pages/home/HomePage.jsx';
import LoginPage from '../pages/login/LoginPage.jsx';
import NotificationsPage from '../pages/notifications/NotificationsPage.jsx';
import ChangePasswordPage from '../pages/profile/ChangePasswordPage.jsx';
import CompleteProfilePage from '../pages/profile/CompleteProfilePage.jsx';
import ProfilePage from '../pages/profile/ProfilePage.jsx';
import RegisterPage from '../pages/register/RegisterPage.jsx';
import RequestPage from '../pages/requests/RequestPage.jsx';
import RequestsPage from '../pages/requests/RequestsPage.jsx';
import ResetPasswordPage from '../pages/reset-password/ResetPasswordPage.jsx';
import ResetSuccessPage from '../pages/reset-success/ResetSuccessPage.jsx';
import ServiceDetailPage from '../pages/services/ServiceDetailPage.jsx';
import ServicesPage from '../pages/services/ServicesPage.jsx';
import VerifyEmailPage from '../pages/verify-email/VerifyEmailPage.jsx';
import VerifyResetOtpPage from '../pages/verify-reset-otp/VerifyResetOtpPage.jsx';
import { AdminOnly, SignedInOnly, SignedOutOnly } from './guards.jsx';
import { legalBackgroundLocation } from './legalNavigation.js';
import { ROUTES } from './routeConfig.js';
import { useServiceWorkerNavigation } from './useServiceWorkerNavigation.js';

export default function AppRoutes() {
  const location = useLocation();
  const { status } = useAuth();
  useServiceWorkerNavigation();
  if (status === 'loading') return <div className="app-loading" aria-busy="true" />;

  const background = legalBackgroundLocation(location);

  return (
    <SeoProvider>
      <Routes location={background ?? location}>
        {/* Public landing page: the first page every visitor sees (signed out, guest or signed in). */}
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route path={ROUTES.login} element={<SignedOutOnly><LoginPage /></SignedOutOnly>} />
        <Route path={ROUTES.register} element={<SignedOutOnly><RegisterPage /></SignedOutOnly>} />
        <Route path={ROUTES.verifyEmail} element={<SignedOutOnly><VerifyEmailPage /></SignedOutOnly>} />
        {/* Password recovery: from Login, and from "تغيير كلمة المرور" while signed in (same flow). */}
        <Route path={ROUTES.forgotPassword} element={<ForgotPasswordPage />} />
        <Route path={ROUTES.verifyResetOtp} element={<VerifyResetOtpPage />} />
        <Route path={ROUTES.resetPassword} element={<ResetPasswordPage />} />
        <Route path={ROUTES.resetSuccess} element={<ResetSuccessPage />} />
        {/* Account deletion: public (signed out, it explains how to delete an account). */}
        <Route path={ROUTES.deleteAccount} element={<DeleteAccountPage />} />
        {/* Content pages (من نحن, legal documents, custom pages): public, address and content from the Dashboard. */}
        <Route path={`${ROUTES.pages}/:key`} element={<PageKeyRoute />} />
        <Route path="/:slug" element={<ContentPageRoute />} />
        {/* Notification inbox and push deep links (signed in; others log in first, then return). */}
        <Route path={ROUTES.notifications} element={<SignedInOnly><NotificationsPage /></SignedInOnly>} />
        {/* The customer's own documents (signed in; the backend scopes every call to the session). */}
        <Route path={ROUTES.myDocuments} element={<SignedInOnly><MyDocumentsPage /></SignedInOnly>} />
        <Route path={ROUTES.addDocument} element={<SignedInOnly><AddDocumentPage /></SignedInOnly>} />
        {/* The customer's own profile (signed in; GET / PATCH /api/profile use the session's account). */}
        <Route path={ROUTES.profile} element={<SignedInOnly><ProfilePage /></SignedInOnly>} />
        <Route path={ROUTES.completeProfile} element={<SignedInOnly><CompleteProfilePage /></SignedInOnly>} />
        <Route path={ROUTES.changePassword} element={<SignedInOnly><ChangePasswordPage /></SignedInOnly>} />
        {/* Services catalogue and quick health check: public, content from the backend. */}
        <Route path={ROUTES.services} element={<ServicesPage />} />
        <Route path={`${ROUTES.services}/*`} element={<ServiceDetailPage />} />
        <Route path={ROUTES.healthCheck} element={<HealthCheckPage />} />
        {/* "أسعارنا": public, prices managed in "إدارة الأسعار". */}
        <Route path={ROUTES.pricing} element={<PricingPage />} />
        {/* "المقالات": public, published articles only (prerendered HTML is served for crawlers, see public/.htaccess). */}
        <Route path={ROUTES.articles} element={<ArticlesPage />} />
        <Route path={`${ROUTES.articles}/:slug`} element={<ArticlePage />} />
        {/* "الآلة الحاسبة": signed-in users only (the API answers guests 401); Login brings them back here. */}
        {/* /calculator opens the tax calculator directly; المستشار المالي and المراجع المالية والضريبية are
            their own pages (/calculator/advisor, /calculator/references), each with its managed header. */}
        <Route path={ROUTES.calculator} element={<SignedInOnly><Navigate to={ROUTES.calculatorTax} replace /></SignedInOnly>} />
        <Route path={`${ROUTES.calculator}/:pageKey`} element={<SignedInOnly><CalculatorSectionPage /></SignedInOnly>} />
        {/* "تواصل معانا": public; the conversations belong to the signed-in customer (scoped by the backend). */}
        <Route path={ROUTES.contact} element={<ContactPage />} />
        <Route path={ROUTES.messages} element={<SignedInOnly><MessagesPage /></SignedInOnly>} />
        <Route path={`${ROUTES.messages}/:id`} element={<SignedInOnly><MessagePage /></SignedInOnly>} />
        {/* "طلباتي": the customer's requests, from the questionnaires, document reviews and the contact form. */}
        <Route path={ROUTES.requests} element={<SignedInOnly><RequestsPage /></SignedInOnly>} />
        <Route path={`${ROUTES.requests}/:id`} element={<SignedInOnly><RequestPage /></SignedInOnly>} />
        {/* Admin Dashboard: admins only, each page needs its "view" permission (the backend authorizes every admin API call too). */}
        <Route path={ROUTES.admin} element={<AdminOnly page="overview"><AdminOverviewPage /></AdminOnly>} />
        <Route path={ROUTES.adminServices} element={<AdminOnly page="services"><AdminServicesPage /></AdminOnly>} />
        <Route path={ROUTES.adminHealthCheck} element={<AdminOnly page="health-check"><AdminHealthCheckPage /></AdminOnly>} />
        <Route path={ROUTES.adminQuestionnaires} element={<AdminOnly page="questionnaires"><AdminQuestionnairesPage /></AdminOnly>} />
        <Route path={ROUTES.adminUsers} element={<AdminOnly page="users"><AdminUsersPage /></AdminOnly>} />
        <Route path={ROUTES.adminDocuments} element={<AdminOnly page="documents"><AdminDocumentsPage /></AdminOnly>} />
        <Route path={ROUTES.adminReviewRequests} element={<AdminOnly page="review-requests"><AdminReviewRequestsPage /></AdminOnly>} />
        <Route path={`${ROUTES.adminReviewRequests}/:id`} element={<AdminOnly page="review-requests"><AdminReviewRequestDetailPage /></AdminOnly>} />
        <Route path={ROUTES.adminMessages} element={<AdminOnly page="messages"><AdminMessagesPage /></AdminOnly>} />
        <Route path={`${ROUTES.adminMessages}/:id`} element={<AdminOnly page="messages"><AdminMessageDetailPage /></AdminOnly>} />
        <Route path={ROUTES.adminContact} element={<AdminOnly page="contact"><AdminContactPage /></AdminOnly>} />
        <Route path={ROUTES.adminAppIcon} element={<AdminOnly page="app-icon"><AdminAppIconPage /></AdminOnly>} />
        <Route path={ROUTES.adminSeo} element={<AdminOnly page="seo"><AdminSeoPage /></AdminOnly>} />
        <Route path={ROUTES.adminPages} element={<AdminOnly page="pages"><AdminPagesPage /></AdminOnly>} />
        <Route path={ROUTES.adminPricing} element={<AdminOnly page="pricing"><AdminPricingPage /></AdminOnly>} />
        <Route path={ROUTES.adminCalculators} element={<AdminOnly page="calculators"><AdminCalculatorsPage /></AdminOnly>} />
        <Route path={ROUTES.adminNotifications} element={<AdminOnly page="notifications"><AdminNotificationsPage /></AdminOnly>} />
        <Route path={ROUTES.adminAdmins} element={<AdminOnly page="admins"><AdminAdminsPage /></AdminOnly>} />
        <Route path={ROUTES.adminLogs} element={<AdminOnly page="logs"><AdminLogsPage /></AdminOnly>} />
        <Route path={ROUTES.adminArticles} element={<AdminOnly page="articles"><AdminArticlesPage /></AdminOnly>} />
        <Route path={`${ROUTES.adminArticles}/:id`} element={<AdminOnly page="articles"><AdminArticleEditorPage /></AdminOnly>} />
        <Route path={`${ROUTES.adminArticles}/:id/preview`} element={<AdminOnly page="articles"><AdminArticlePreviewPage /></AdminOnly>} />
        {/* An invitation to join the Dashboard administrators: any signed-in account answers its own. */}
        <Route path={ROUTES.adminInvitation} element={<SignedInOnly><AdminInvitationPage /></SignedInOnly>} />
        {/* Anything else: an old address is replaced by the current one, otherwise the not-found page. */}
        <Route path="*" element={<MissingAddress />} />
      </Routes>

      {/* Signed-in admins: Dashboard navigation over the public website (none on the Dashboard pages). */}
      <AdminDock />

      {background && (
        <Routes>
          <Route path="/:slug" element={<ContentPageModalRoute />} />
        </Routes>
      )}
    </SeoProvider>
  );
}
