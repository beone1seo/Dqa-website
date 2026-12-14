import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './design-system/fonts.css';
import './design-system/tokens.css';
import './index.css';
import './styles/auth.css';
import './styles/home.css';
import './styles/inputs.css';
import './styles/legal.css';
import './styles/notifications.css';
import './styles/services.css';
import './styles/service-detail.css';
import './styles/services-directory.css';
import './styles/admin.css';
import './styles/navigation.css';
import './styles/health-check.css';
import './styles/skeleton.css';
import './styles/documents.css';
import './styles/content-pages.css';
import './styles/pricing.css';
import './styles/calculator.css';
import './styles/profile.css';
import './styles/not-found.css';
import './styles/contact.css';
import './styles/questionnaire.css';
import './styles/requests.css';
import './styles/articles.css';
import { NotificationToasts } from './components/notifications/NotificationToasts.jsx';
import { AuthProvider } from './context/auth/AuthProvider.jsx';
import { InboxProvider } from './context/inbox/InboxProvider.jsx';
import { NotificationsProvider } from './context/notifications/NotificationsProvider.jsx';
import AppRoutes from './routes/index.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <InboxProvider>
          <NotificationsProvider>
            <AppRoutes />
            <NotificationToasts />
          </NotificationsProvider>
        </InboxProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
