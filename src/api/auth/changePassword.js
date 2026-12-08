import { api } from '../client.js';

/** For the future Change Password page (requires a signed-in session). */
export const changePassword = (currentPassword, newPassword, confirmNewPassword) =>
  api.post('/auth/change-password', { currentPassword, newPassword, confirmNewPassword });
