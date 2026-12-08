import { Navigate, useNavigate } from 'react-router-dom';

import { InlineLink } from '../../components/shared/AuthBits.jsx';
import { OtpVerificationView } from '../../components/shared/OtpVerificationView.jsx';
import { useAuth } from '../../context/auth/auth-context.js';
import { ROUTES } from '../../routes/routeConfig.js';

/** Email verification after registration. Only reachable with a pending verification ticket. */
export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const { verification, verifyEmail, resendVerification, cancelVerification } = useAuth();
  if (!verification) return <Navigate to={ROUTES.login} replace />;

  return (
    <OtpVerificationView
      subtitle="تم إرسال رمز التحقق إلى بريدك الإلكتروني"
      maskedEmail={verification.maskedEmail}
      timers={verification}
      onVerify={async (otp) => {
        await verifyEmail(otp);
        navigate(ROUTES.home, { replace: true });
      }}
      onResend={resendVerification}
      footer={
        <InlineLink
          icon="arrow_forward"
          label="تعديل البريد الإلكتروني"
          onClick={() => {
            cancelVerification();
            navigate(ROUTES.register, { replace: true });
          }}
        />
      }
    />
  );
}
