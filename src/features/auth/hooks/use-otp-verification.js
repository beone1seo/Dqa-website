import { useState } from 'react';

import { useAsyncTask } from '../../../hooks/use-async-task.js';
import { retryAfterSeconds, splitApiError } from '../form-errors.js';
import { useCountdown } from '../use-countdown.js';
import { OTP_LENGTH } from '../validation.js';

const elapsed = (issuedAt) => Math.floor((Date.now() - issuedAt) / 1000);
const remainingOf = (seconds, issuedAt) => Math.max(0, seconds - elapsed(issuedAt));
const messageOf = (error) => splitApiError(error, []).formError;

/**
 * OTP entry, verification and resend, shared by email verification and password recovery.
 * The flows stay separate: each passes its own verify/resend actions (different endpoints and
 * OTP purposes on the server).
 */
export function useOtpVerification({ timers, onVerify, onResend }) {
  const [code, setCode] = useState('');
  /** Last outcome message: `{ tone: 'error' | 'info', message }`. */
  const [notice, setNotice] = useState(null);
  const validity = useCountdown(remainingOf(timers.expiresInSeconds, timers.issuedAt));
  const cooldown = useCountdown(remainingOf(timers.resendAvailableInSeconds, timers.issuedAt));

  const [verify, submitting] = useAsyncTask(async (value) => {
    setNotice(null);
    try {
      await onVerify(value);
    } catch (error) {
      setNotice({ tone: 'error', message: messageOf(error) });
      setCode('');
    }
  });

  const [resendCode, resending] = useAsyncTask(async () => {
    setNotice(null);
    try {
      const next = await onResend();
      validity.restart(next.expiresInSeconds);
      cooldown.restart(next.resendAvailableInSeconds);
      setCode('');
      setNotice({ tone: 'info', message: 'تم إرسال رمز جديد إلى بريدك الإلكتروني' });
    } catch (error) {
      const wait = retryAfterSeconds(error);
      if (wait) cooldown.restart(wait);
      setNotice({ tone: 'error', message: messageOf(error) });
    }
  });

  const submit = (value = code) => {
    if (value.length === OTP_LENGTH) void verify(value);
  };

  const resend = () => {
    if (cooldown.remaining === 0) void resendCode();
  };

  /** Typing again clears a stale error (an info message stays). */
  const changeCode = (next) => {
    setCode(next);
    if (next && notice?.tone === 'error') setNotice(null);
  };

  return {
    code,
    changeCode,
    submit,
    resend,
    submitting,
    resending,
    canSubmit: code.length === OTP_LENGTH,
    error: notice?.tone === 'error' ? notice.message : null,
    info: notice?.tone === 'info' ? notice.message : null,
    expired: validity.remaining === 0,
    validityRemaining: validity.remaining,
    cooldownRemaining: cooldown.remaining,
  };
}
