import { Navigate, useNavigate } from 'react-router-dom';

import { useAuth } from '../features/auth/auth-context.js';
import { InlineLink } from '../features/auth/components/AuthBits.jsx';
import { OtpVerificationView } from '../features/auth/components/OtpVerificationView.jsx';

/** Password-recovery code verification (separate endpoints and OTP purpose from registration). */
export default function VerifyResetOtpPage() {
  const navigate = useNavigate();
  const { recovery, verifyRecoveryOtp, resendRecovery } = useAuth();
  if (!recovery) return <Navigate to="/forgot-password" replace />;

  return (
    <OtpVerificationView
      subtitle="إذا كان البريد مسجلاً لدينا، فقد أرسلنا إليه رمز استعادة كلمة المرور"
      maskedEmail={recovery.maskedEmail}
      timers={recovery.timers}
      onVerify={async (otp) => {
        await verifyRecoveryOtp(otp);
        navigate('/reset-password', { replace: true });
      }}
      onResend={resendRecovery}
      footer={<InlineLink icon="arrow_forward" label="تعديل البريد الإلكتروني" onClick={() => navigate('/forgot-password', { replace: true })} />}
    />
  );
}
