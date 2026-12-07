import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import './design-system/fonts.css';
import './design-system/tokens.css';
import './index.css';
import './styles/auth.css';
import './styles/inputs.css';
import './styles/legal.css';
import './styles/notifications.css';
import App from './App.jsx';
import { AuthProvider } from './features/auth/AuthProvider.jsx';
import { NotificationsProvider } from './features/notifications/NotificationsProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <NotificationsProvider>
          <App />
        </NotificationsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
