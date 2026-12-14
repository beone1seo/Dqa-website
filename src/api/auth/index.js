/**
 * Backend /api/auth endpoints (the same API and payloads the mobile app uses), one module per
 * operation. Import from here: `import { authApi } from '../../api/auth/index.js'`.
 */
import { changePassword } from './changePassword.js';
import { deleteAccount } from './deleteAccount.js';
import { getVerificationStatus, resendVerification, verifyEmail } from './emailVerification.js';
import { login } from './login.js';
import { logout } from './logout.js';
import { forgotPassword, resendResetOtp, resetPassword, verifyResetOtp } from './passwordRecovery.js';
import { register } from './register.js';
import { getCurrentUser, refreshSession } from './session.js';

export const authApi = {
  register,
  verifyEmail,
  resendVerification,
  verificationStatus: getVerificationStatus,
  login,
  refresh: refreshSession,
  logout,
  me: getCurrentUser,
  forgotPassword,
  resendResetOtp,
  verifyResetOtp,
  resetPassword,
  changePassword,
  deleteAccount,
};
