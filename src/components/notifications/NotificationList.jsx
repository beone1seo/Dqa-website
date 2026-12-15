import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useInbox } from '../../context/inbox/inbox-context.js';
import { Skeleton, SkeletonGroup, SkeletonText } from '../shared/Skeleton.jsx';
import { Icon } from '../../design-system/Icon.jsx';
import { openDestination } from '../../routes/notificationDestinations.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { fullTime, iconOf, relativeTime } from './notificationFormat.js';

/**
 * The notification inbox (newest first), shared by the navbar dropdown and the notifications
 * page: header actions (mark all read, delete all with confirmation), one card per notification
 * (open = mark read + go to its destination; mark read; delete), paging, and the loading / empty /
 * error states. Signed-out visitors and guests see an invitation to log in instead.
 *
 * @param {{ focusId?: string | null, onNavigate?: () => void, headingId: string, compact?: boolean }} props
 */
export function NotificationList({ focusId = null, onNavigate, headingId, compact = false }) {
  const inbox = useInbox();
  const navigate = useNavigate();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const focusRef = useRef(null);

  useEffect(() => {
    if (focusId && focusRef.current) focusRef.current.scrollIntoView({ block: 'nearest' });
  }, [focusId, inbox.items.length]);

  if (!inbox.available) {
    return (
      <div className="ntf-empty">
        <span className="ntf-empty__icon" aria-hidden="true">
          <Icon name="notifications" size={26} />
        </span>
        <p className="ntf-empty__title">سجّل الدخول لعرض إشعاراتك</p>
        <p className="ntf-empty__text">إشعارات حسابك وتنبيهات الأمان بتظهر هنا بعد تسجيل الدخول.</p>
        <Link title="سجّل الدخول لعرض إشعاراتك" to={ROUTES.login} state={{ from: ROUTES.notifications }} className="home-btn home-btn--accent ntf-empty__action" onClick={onNavigate}>
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  const open = async (notification) => {
    if (!notification.read) await inbox.markRead(notification.id);
    onNavigate?.();
    openDestination(navigate, notification.destination);
  };

  const busyAll = inbox.pending.has('all:read') || inbox.pending.has('all:delete');
  const hasItems = inbox.items.length > 0;

  return (
    <div className={`ntf-list${compact ? ' ntf-list--compact' : ''}`}>
      <div className="ntf-list__toolbar">
        <button type="button" className="ntf-link" onClick={() => void inbox.markAllRead()} disabled={!inbox.unreadCount || busyAll}>
          <Icon name="done_all" size={18} />
          تحديد الكل كمقروء
        </button>
        <button type="button" className="ntf-link ntf-link--danger" onClick={() => setConfirmingClear(true)} disabled={!hasItems || busyAll}>
          <Icon name="delete_sweep" size={18} />
          حذف الكل
        </button>
      </div>

      {confirmingClear && (
        <div className="ntf-confirm" role="alertdialog" aria-labelledby={`${headingId}-confirm`} aria-describedby={`${headingId}-confirm-text`}>
          <p id={`${headingId}-confirm`} className="ntf-confirm__title">حذف كل الإشعارات؟</p>
          <p id={`${headingId}-confirm-text`} className="ntf-confirm__text">سيتم حذف كل الإشعارات من حسابك على الموقع والتطبيق، ولا يمكن التراجع عن ذلك.</p>
          <div className="ntf-confirm__actions">
            <button
              type="button"
              className="home-btn ntf-btn-danger"
              autoFocus
              disabled={busyAll}
              onClick={async () => {
                const done = await inbox.removeAll();
                if (done) setConfirmingClear(false);
              }}>
              {inbox.pending.has('all:delete') ? 'جارٍ الحذف...' : 'حذف الكل'}
            </button>
            <button type="button" className="home-btn home-btn--outline" onClick={() => setConfirmingClear(false)} disabled={busyAll}>
              إلغاء
            </button>
          </div>
        </div>
      )}

      {inbox.actionError && (
        <p className="ntf-alert" role="alert">
          <Icon name="error" size={18} />
          <span>{inbox.actionError}</span>
          <button type="button" className="ntf-alert__close" onClick={inbox.clearActionError} aria-label="إخفاء الرسالة">
            <Icon name="close" size={16} />
          </button>
        </p>
      )}

      {/* First load only (the inbox never drops loaded items while refreshing): item-shaped placeholders. */}
      {inbox.status === 'loading' && !hasItems && (
        <SkeletonGroup label="جارٍ تحميل الإشعارات" className="ntf-items">
          {Array.from({ length: compact ? 3 : 5 }, (_, index) => (
            <div key={index} className="ntf-item">
              <div className="ntf-item__main">
                <Skeleton width={38} height={38} radius={12} />
                <span className="ntf-item__text" style={{ flex: 1 }}>
                  <SkeletonText lineHeight={22} width="50%" />
                  <SkeletonText lineHeight={21} lines={2} lastWidth="70%" />
                  <SkeletonText lineHeight={18} width="20%" />
                </span>
              </div>
            </div>
          ))}
        </SkeletonGroup>
      )}

      {inbox.status === 'error' && (
        <div className="ntf-state" role="alert">
          تعذر تحميل الإشعارات.
          <button type="button" className="ntf-link" onClick={() => void inbox.reload()}>
            إعادة المحاولة
          </button>
        </div>
      )}

      {inbox.status === 'ready' && !hasItems && (
        <div className="ntf-empty">
          <span className="ntf-empty__icon" aria-hidden="true">
            <Icon name="notifications_off" size={26} />
          </span>
          <p className="ntf-empty__title">مفيش إشعارات جديدة</p>
          <p className="ntf-empty__text">أي تحديثات أو إشعارات جديدة هتظهر هنا.</p>
        </div>
      )}

      {hasItems && (
        <ul className="ntf-items" aria-labelledby={headingId}>
          {inbox.items.map((notification) => {
            const busy = inbox.pending.has(notification.id);
            const focused = notification.id === focusId;
            return (
              <li
                key={notification.id}
                ref={focused ? focusRef : undefined}
                className={`ntf-item${notification.read ? '' : ' is-unread'}${notification.category === 'security' ? ' is-security' : ''}${focused ? ' is-focused' : ''}`}>
                <button type="button" className="ntf-item__main" onClick={() => void open(notification)} disabled={busy}>
                  <span className="ntf-item__icon" aria-hidden="true">
                    <Icon name={iconOf(notification)} size={20} />
                  </span>
                  <span className="ntf-item__text">
                    <span className="ntf-item__title">
                      {!notification.read && <span className="ntf-dot" aria-hidden="true" />}
                      {notification.title}
                      <span className="visually-hidden">{notification.read ? ' (مقروء)' : ' (غير مقروء)'}</span>
                    </span>
                    <span className="ntf-item__body">{notification.body}</span>
                    <time className="ntf-item__time" dateTime={notification.createdAt} title={fullTime(notification.createdAt)}>
                      {relativeTime(notification.createdAt)}
                    </time>
                  </span>
                </button>
                {notification.link ? (
                  <a className="ntf-icon-btn ntf-item__link" href={notification.link.url} target="_blank" rel="noopener noreferrer" aria-label={notification.link.label} title={notification.link.label}>
                    <Icon name="map" size={18} />
                  </a>
                ) : null}
                <span className="ntf-item__actions">
                  {!notification.read && (
                    <button type="button" className="ntf-icon-btn" onClick={() => void inbox.markRead(notification.id)} disabled={busy} aria-label={`تحديد "${notification.title}" كمقروء`} title="تحديد كمقروء">
                      <Icon name="done" size={18} />
                    </button>
                  )}
                  <button type="button" className="ntf-icon-btn ntf-icon-btn--danger" onClick={() => void inbox.remove(notification.id)} disabled={busy} aria-label={`حذف "${notification.title}"`} title="حذف">
                    <Icon name="delete" size={18} />
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {inbox.nextCursor && (
        <button type="button" className="home-btn home-btn--outline ntf-more" onClick={() => void inbox.loadMore()} disabled={inbox.loadingMore}>
          {inbox.loadingMore ? 'جارٍ التحميل...' : 'عرض المزيد'}
        </button>
      )}
    </div>
  );
}
