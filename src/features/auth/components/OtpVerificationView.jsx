import { Button } from '../../../components/ui/Button.jsx';
import { OtpInput } from '../../../components/ui/OtpInput.jsx';
import { Icon } from '../../../design-system/Icon.jsx';
import { useOtpVerification } from '../hooks/use-otp-verification.js';
import { OTP_LENGTH } from '../validation.js';
import { formatSeconds } from '../use-countdown.js';
import { AuthLayout } from './AuthLayout.jsx';
import { FormAlert, InlineLink } from './AuthBits.jsx';

/**
 * OTP verification page (design screen 9) used by both email verification and password recovery.
 * The flows remain separate: each passes its own verify/resend actions and endpoints.
 */
export function OtpVerificationView({ title = 'رمز التحقق', subtitle, maskedEmail, timers, onVerify, onResend, footer }) {
  const otp = useOtpVerification({ timers, onVerify, onResend });
  const resendLabel =
    otp.cooldownRemaining > 0 ? `إعادة الإرسال بعد ${formatSeconds(otp.cooldownRemaining)}` : otp.resending ? 'جارٍ الإرسال...' : 'إعادة إرسال الرمز';

  return (
    <AuthLayout hero="security" title={title} subtitle={subtitle} footer={footer}>
      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
          otp.submit();
        }}>
        <div className="email-chip">
          <Icon name="mail" size={16} />
          <bdi dir="ltr">{maskedEmail}</bdi>
        </div>

        <div className="otp-block">
          <span className="dqa-field__label">أدخل رمز التحقق المكون من 6 أرقام</span>
          <OtpInput length={OTP_LENGTH} value={otp.code} onChange={otp.changeCode} onComplete={otp.submit} error={!!otp.error} disabled={otp.submitting} />
          <div className="otp-timer">
            <span className={`otp-timer__validity${otp.expired ? ' is-expired' : ''}`}>
              <Icon name="schedule" size={16} />
              {otp.expired ? (
                <span className="text-caption">انتهت صلاحية الرمز، اطلب رمزاً جديداً</span>
              ) : (
                <>
                  <span className="text-caption">صالح لمدة</span>
                  <span className="text-code" dir="ltr">
                    {formatSeconds(otp.validityRemaining)}
                  </span>
                </>
              )}
            </span>
            <InlineLink label={resendLabel} onClick={otp.resend} disabled={otp.cooldownRemaining > 0 || otp.resending} />
          </div>
        </div>

        <FormAlert message={otp.error} />
        <FormAlert message={otp.info} tone="info" />
        <Button type="submit" label="تأكيد الرمز" trailingIcon="arrow_forward" loading={otp.submitting} disabled={!otp.canSubmit} />
      </form>
    </AuthLayout>
  );
}
