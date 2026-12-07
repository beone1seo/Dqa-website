import { useNavigate } from 'react-router-dom';

import { Button } from '../components/ui/Button.jsx';
import logo from '../assets/brand/dqa-symbol-white-orange.png';
import { useAuth } from '../features/auth/auth-context.js';
import { LegalLinks } from '../features/legal/components/LegalLinks.jsx';
import { NotificationPrompt } from '../features/notifications/components/NotificationPrompt.jsx';
import { NotificationSettings } from '../features/notifications/components/NotificationSettings.jsx';

/**
 * Website home. The website had no home page yet, so this is a minimal shell: it shows who is
 * browsing (guest or signed-in user, loaded from the protected /api/auth/me data) and offers
 * sign-in / sign-out. Product content will be added here later.
 */
export default function HomePage() {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();
  const isGuest = status === 'guest';

  return (
    <div className="home" dir="rtl" lang="ar">
      <header className="home__bar">
        <div className="brand-lockup" dir="ltr">
          <img src={logo} alt="" width={30} height={30} />
          <span className="text-brand">DQA</span>
        </div>
        <span className="text-caption">دقة للحلول المالية والمراجعة</span>
      </header>
      <main className="home__main">
        <h1 className="text-title">{isGuest ? 'مرحباً بك في DQA' : `مرحباً، ${user?.firstName ?? ''}`}</h1>
        <p className="text-body muted">
          {isGuest ? 'أنت تتصفح كزائر. سجّل الدخول للوصول إلى خدماتك المالية الخاصة.' : 'تم تسجيل دخولك بنجاح.'}
        </p>
        <div className="home__actions">
          {isGuest ? (
            <Button label="تسجيل الدخول / إنشاء حساب" onClick={() => void logout().then(() => navigate('/login'))} />
          ) : (
            <Button variant="secondary" icon="logout" label="تسجيل الخروج" onClick={() => void logout().then(() => navigate('/login', { replace: true }))} />
          )}
        </div>
        <NotificationPrompt />
        <NotificationSettings />
      </main>
      <footer className="home__footer">
        <LegalLinks />
      </footer>
    </div>
  );
}
