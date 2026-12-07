import { Navigate, useNavigate } from 'react-router-dom';

import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../design-system/Icon.jsx';
import { useAuth } from '../features/auth/auth-context.js';
import { AuthLayout } from '../features/auth/components/AuthLayout.jsx';

/** Password changed. No automatic sign-in: the user logs in with the new password. */
export default function ResetSuccessPage() {
  const navigate = useNavigate();
  const { recovery, endRecovery } = useAuth();
  if (!recovery?.completed) return <Navigate to="/login" replace />;

  return (
    <AuthLayout hero="security" title="تم تغيير كلمة المرور بنجاح" subtitle="يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.">
      <div className="auth-form">
        <div className="success-badge">
          <Icon name="check_circle" size={44} label="تم بنجاح" />
        </div>
        <Button
          label="العودة إلى تسجيل الدخول"
          onClick={() => {
            endRecovery();
            navigate('/login', { replace: true });
          }}
        />
      </div>
    </AuthLayout>
  );
}
