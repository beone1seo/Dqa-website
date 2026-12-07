import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './features/auth/auth-context.js';
import { LEGAL_PATHS } from './features/legal/legal.js';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LegalDocumentPage from './pages/LegalDocumentPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import ResetSuccessPage from './pages/ResetSuccessPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import VerifyResetOtpPage from './pages/VerifyResetOtpPage.jsx';

/** Home: guests and signed-in users. Everyone else goes to /login. */
function AppAccess({ children }) {
  const { status } = useAuth();
  return status === 'guest' || status === 'authenticated' ? children : <Navigate to="/login" replace />;
}

/** Auth pages: only while signed out (a signed-in user is sent home). */
function SignedOutOnly({ children }) {
  const { status } = useAuth();
  return status === 'authenticated' ? <Navigate to="/" replace /> : children;
}

export default function App() {
  const { status } = useAuth();
  if (status === 'loading') return <div className="app-loading" aria-busy="true" />;

  return (
    <Routes>
      <Route path="/" element={<AppAccess><HomePage /></AppAccess>} />
      <Route path="/login" element={<SignedOutOnly><LoginPage /></SignedOutOnly>} />
      <Route path="/register" element={<SignedOutOnly><RegisterPage /></SignedOutOnly>} />
      <Route path="/verify-email" element={<SignedOutOnly><VerifyEmailPage /></SignedOutOnly>} />
      <Route path="/forgot-password" element={<SignedOutOnly><ForgotPasswordPage /></SignedOutOnly>} />
      <Route path="/verify-reset-otp" element={<SignedOutOnly><VerifyResetOtpPage /></SignedOutOnly>} />
      <Route path="/reset-password" element={<SignedOutOnly><ResetPasswordPage /></SignedOutOnly>} />
      <Route path="/reset-success" element={<ResetSuccessPage />} />
      {/* Legal documents: public for everyone (guests, signed in, signed out). */}
      <Route path={LEGAL_PATHS.terms} element={<LegalDocumentPage documentId="terms" />} />
      <Route path={LEGAL_PATHS.privacy} element={<LegalDocumentPage documentId="privacy" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
