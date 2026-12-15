import { Navigate } from 'react-router-dom';

import { ROUTES } from '../../routes/routeConfig.js';

/**
 * Old address of "رسائلي مع دقة" (/messages). Conversations are now a section of "طلباتي", next to
 * the submitted requests; links, bookmarks and notifications that still open /messages land there.
 * One conversation keeps its address (/messages/<id>).
 */
export default function MessagesPage() {
  return <Navigate to={`${ROUTES.requests}?section=messages`} replace />;
}
