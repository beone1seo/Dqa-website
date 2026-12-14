import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { isApiClientError, setSessionRefresher, setUnauthorizedHandler } from '../../api/index.js';
import { authApi } from '../../api/auth/index.js';
import { AuthContext } from './auth-context.js';
import { clearAllDrafts } from '../../features/questionnaire/draft.js';
import { normalizeEmail } from '../../utils/validation.js';

/**
 * "Continue as guest" is a UI preference only (no account, no token, no permissions). It is kept
 * in sessionStorage; authentication itself lives exclusively in HttpOnly cookies.
 */
const GUEST_KEY = 'dqa.session.guest.v1';
const readGuest = () => {
  try {
    return sessionStorage.getItem(GUEST_KEY) === 'true';
  } catch {
    return false;
  }
};
const writeGuest = (enabled) => {
  try {
    if (enabled) sessionStorage.setItem(GUEST_KEY, 'true');
    else sessionStorage.removeItem(GUEST_KEY);
  } catch {
    /* storage unavailable */
  }
};

/**
 * Session states: 'loading' | 'signedOut' | 'guest' | 'authenticated'.
 * Flow state (pending verification ticket, recovery progress and the single-use reset token) is
 * kept in memory only, so a reload never exposes or reuses it.
 */
/** The page-load session restore, shared by every mount of the provider during this page load. */
let restoreRequest = null;
const restoreOnce = () => {
  restoreRequest ??= authApi.refresh().finally(() => {
    // Later mounts (e.g. after HMR) may restore again, but never concurrently.
    setTimeout(() => (restoreRequest = null), 0);
  });
  return restoreRequest;
};

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const [verification, setVerification] = useState(null);
  const [recovery, setRecovery] = useState(null);
  /**
   * One-shot "account created" welcome for the Home toast. Memory only: set by a successful email
   * verification, cleared once shown, so a refresh or a later visit never shows it again.
   */
  const [welcomePending, setWelcomePending] = useState(false);
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const applySession = useCallback((payload) => {
    writeGuest(false);
    setUser(payload.user);
    setVerification(null);
    setRecovery(null);
    setStatus('authenticated');
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const payload = await authApi.refresh();
      setUser(payload.user);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    setSessionRefresher(refreshSession);
    setUnauthorizedHandler(() => {
      if (statusRef.current === 'authenticated') {
        setUser(null);
        setStatus('signedOut');
      }
    });
    return () => {
      setSessionRefresher(null);
      setUnauthorizedHandler(null);
    };
  }, [refreshSession]);

  // Restore an existing cookie session on load (one request even when the effect runs twice, as in
  // React StrictMode: two concurrent refreshes of the same token would trip the server's
  // refresh-token reuse detection and revoke the session).
  useEffect(() => {
    let active = true;
    restoreOnce()
      .then((payload) => {
        if (!active) return;
        setUser(payload.user);
        setStatus('authenticated');
      })
      .catch(() => {
        if (active) setStatus(readGuest() ? 'guest' : 'signedOut');
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (identifier, password) => {
      try {
        const payload = await authApi.login(identifier.trim(), password);
        applySession(payload);
        return payload.user?.role === 'admin' ? 'signedInAdmin' : 'signedIn';
      } catch (error) {
        if (isApiClientError(error) && error.code === 'EMAIL_NOT_VERIFIED') {
          setVerification({ ...error.details, issuedAt: Date.now() });
          return 'verificationRequired';
        }
        throw error;
      }
    },
    [applySession],
  );

  const register = useCallback(async (body) => {
    const ticket = await authApi.register(body);
    setVerification({ ...ticket, issuedAt: Date.now() });
  }, []);

  const verifyEmail = useCallback(
    async (otp) => {
      if (!verification) throw new Error('No pending verification');
      applySession(await authApi.verifyEmail(verification.verificationToken, otp));
      setWelcomePending(true);
    },
    [verification, applySession],
  );

  const resendVerification = useCallback(async () => {
    if (!verification) throw new Error('No pending verification');
    const result = await authApi.resendVerification(verification.verificationToken);
    setVerification((current) => (current ? { ...current, ...result, issuedAt: Date.now() } : current));
    return result;
  }, [verification]);

  const cancelVerification = useCallback(() => setVerification(null), []);

  const continueAsGuest = useCallback(() => {
    writeGuest(true);
    setStatus('guest');
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* cookies are cleared server-side when reachable; local state is reset regardless */
    }
    writeGuest(false);
    setUser(null);
    setWelcomePending(false);
    setStatus('signedOut');
  }, []);

  /**
   * Deletes the signed-in account on the server (every session revoked, cookies cleared), then
   * forgets everything this tab kept for it. Throws when the server refused: nothing changes then.
   */
  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount();
    clearAllDrafts();
    writeGuest(false);
    setUser(null);
    setVerification(null);
    setRecovery(null);
    setWelcomePending(false);
    setStatus('signedOut');
  }, []);

  const startRecovery = useCallback(async (rawEmail) => {
    const email = normalizeEmail(rawEmail);
    const result = await authApi.forgotPassword(email);
    setRecovery({
      email,
      maskedEmail: result.maskedEmail,
      timers: { expiresInSeconds: result.expiresInSeconds, resendAvailableInSeconds: result.resendAvailableInSeconds, issuedAt: Date.now() },
      resetToken: null,
      completed: false,
    });
  }, []);

  const resendRecovery = useCallback(async () => {
    if (!recovery) throw new Error('No recovery in progress');
    const result = await authApi.resendResetOtp(recovery.email);
    const timers = { expiresInSeconds: result.expiresInSeconds, resendAvailableInSeconds: result.resendAvailableInSeconds };
    setRecovery((current) => (current ? { ...current, timers: { ...timers, issuedAt: Date.now() } } : current));
    return timers;
  }, [recovery]);

  const verifyRecoveryOtp = useCallback(
    async (otp) => {
      if (!recovery) throw new Error('No recovery in progress');
      const { resetToken } = await authApi.verifyResetOtp(recovery.email, otp);
      setRecovery((current) => (current ? { ...current, resetToken } : current));
    },
    [recovery],
  );

  const resetPassword = useCallback(
    async (newPassword, confirmNewPassword) => {
      if (!recovery?.resetToken) throw new Error('Recovery not authorized');
      await authApi.resetPassword(recovery.resetToken, newPassword, confirmNewPassword);
      setRecovery((current) => (current ? { ...current, resetToken: null, completed: true } : current));
      // Every session was revoked by the server (cookies cleared too).
      if (statusRef.current === 'authenticated') {
        setUser(null);
        setStatus('signedOut');
      }
    },
    [recovery],
  );

  /** The account after a profile change, as the server returned it (same signed-in user only). */
  const updateUser = useCallback((next) => setUser((current) => (current && current.id === next.id ? next : current)), []);

  const endRecovery = useCallback(() => setRecovery(null), []);
  const consumeWelcome = useCallback(() => setWelcomePending(false), []);

  const value = useMemo(
    () => ({
      status,
      user,
      verification,
      recovery,
      login,
      register,
      verifyEmail,
      resendVerification,
      cancelVerification,
      continueAsGuest,
      logout,
      deleteAccount,
      startRecovery,
      resendRecovery,
      verifyRecoveryOtp,
      resetPassword,
      endRecovery,
      updateUser,
      welcomePending,
      consumeWelcome,
    }),
    [welcomePending, consumeWelcome, status, user, verification, recovery, login, register, verifyEmail, resendVerification, cancelVerification, continueAsGuest, logout, deleteAccount, startRecovery, resendRecovery, verifyRecoveryOtp, resetPassword, endRecovery, updateUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
