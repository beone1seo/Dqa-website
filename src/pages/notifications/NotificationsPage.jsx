import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { isApiClientError } from '../../api/index.js';
import { notificationsApi } from '../../api/notifications/index.js';
import { NotificationList } from '../../components/notifications/NotificationList.jsx';
import { PushToggle } from '../../components/notifications/PushToggle.jsx';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { destinationPath } from '../../routes/notificationDestinations.js';
import { ROUTES } from '../../routes/routeConfig.js';

const OBJECT_ID = /^[a-f0-9]{24}$/i;

/**
 * Notification inbox page (/notifications, signed in only), also the deep-link entry point:
 *  - ?open=<id>  (a clicked browser push): the notification is loaded, marked as read and its
 *    destination opened (replacing this entry, so Back does not bounce here). If it was deleted,
 *    belongs to another account or does not exist, an explanation is shown instead.
 *  - ?focus=<id> highlights one notification of the list.
 * Works after a refresh or when opened directly; signed-out visitors log in first and return here.
 */
export default function NotificationsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const inbox = useInbox();
  const rawOpenId = params.get('open');
  const invalidLink = Boolean(rawOpenId) && !OBJECT_ID.test(rawOpenId);
  const openId = invalidLink ? null : rawOpenId;
  const focusId = params.get('focus');
  const [resolveError, setResolveError] = useState(null);
  const handled = useRef(null);

  useEffect(() => {
    if (!openId || handled.current === openId) return;
    handled.current = openId; // StrictMode / re-renders: resolve each link once
    (async () => {
      try {
        const { notification } = await notificationsApi.get(openId);
        if (!notification.read) await inbox.markRead(notification.id);
        navigate(destinationPath(notification.destination), { replace: true });
      } catch (error) {
        setResolveError(
          isApiClientError(error) && error.status === 404
            ? 'هذا الإشعار غير متاح: ربما تم حذفه أو أنه يخص حساباً آخر.'
            : 'تعذر فتح الإشعار حالياً، حاول مرة أخرى.',
        );
        setParams({}, { replace: true });
      }
    })();
  }, [openId, inbox, navigate, setParams]);

  return (
    <SiteLayout
      actions={
        <Link to={ROUTES.home} className="site-button site-button--primary">
          <Icon name="arrow_back" size={18} />
          <span>الرئيسية</span>
        </Link>
      }>
      <title>الإشعارات | دقة للحلول المالية والمراجعة</title>
      <div className="ntf-page">
        <header className="ntf-page__head">
          <h1 id="ntf-page-title" className="ntf-page__title">
            الإشعارات
          </h1>
          <p className="ntf-page__subtitle">تابع آخر التحديثات والطلبات الخاصة بي على الموقع والتطبيق.</p>
        </header>

        {openId && !resolveError ? (
          <div className="ntf-state" role="status">
            <span className="ntf-spinner" aria-hidden="true" />
            جارٍ فتح الإشعار...
          </div>
        ) : (
          <>
            {(resolveError || invalidLink) && (
              <p className="ntf-alert" role="alert">
                <Icon name="info" size={18} />
                <span>{resolveError ?? 'رابط الإشعار غير صالح.'}</span>
              </p>
            )}
            <section className="ntf-page__card" aria-labelledby="ntf-page-title">
              <NotificationList headingId="ntf-page-title" focusId={focusId && OBJECT_ID.test(focusId) ? focusId : null} />
            </section>
            <section className="ntf-page__card ntf-page__settings" aria-label="إعدادات الإشعارات">
              <PushToggle id="ntf-page-push" />
            </section>
          </>
        )}
      </div>
    </SiteLayout>
  );
}
