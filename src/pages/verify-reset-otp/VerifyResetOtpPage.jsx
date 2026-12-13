import { Navigate, useNavigate } from 'react-router-dom';

import { InlineLink } from '../../components/shared/AuthBits.jsx';
import { OtpVerificationView } from '../../components/shared/OtpVerificationView.jsx';
import { useAuth } from '../../context/auth/auth-context.js';
import { ROUTES } from '../../routes/routeConfig.js';

/** Password-recovery code verification (separate endpoints and OTP purpose from registration). */
export default function VerifyResetOtpPage() {
  const navigate = useNavigate();
  const { status, recovery, verifyRecoveryOtp, resendRecovery } = useAuth();
  // Signed in, the code is for the account's own email, which is not editable.
  const signedIn = status === 'authenticated';
  if (!recovery) return <Navigate to={ROUTES.forgotPassword} replace />;

  return (
    <OtpVerificationView
      subtitle="إذا كان البريد مسجلاً لدينا، فقد أرسلنا إليه رمز استعادة كلمة المرور"
      maskedEmail={recovery.maskedEmail}
      timers={recovery.timers}
      onVerify={async (otp) => {
        await verifyRecoveryOtp(otp);
        navigate(ROUTES.resetPassword, { replace: true });
      }}
      onResend={resendRecovery}
      footer={
        <InlineLink
          icon="arrow_forward"
          label={signedIn ? 'العودة لتغيير كلمة المرور' : 'تعديل البريد الإلكتروني'}
          onClick={() => navigate(signedIn ? ROUTES.changePassword : ROUTES.forgotPassword, { replace: true })}
        />
      }
    />
  );
}
