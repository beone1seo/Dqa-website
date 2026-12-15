import { Navigate } from 'react-router-dom';

import { ROUTES } from '../../routes/routeConfig.js';

export default function MessagesPage() {
  return <Navigate to={`${ROUTES.requests}?section=messages`} replace />;
}
