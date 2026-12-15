import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { contactApi } from '../../api/contact/index.js';
import { fullTime, relativeTime } from '../../components/notifications/notificationFormat.js';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { messagePath, ROUTES } from '../../routes/routeConfig.js';
import { ActionLink } from '../documents/DocumentsBits.jsx';

const PAGE_SIZE = 20;

/**
 * "طلباتي" -> "المحادثات والرسائل": the customer's own conversations with DQA, newest activity first
 * (GET /api/contact/messages). This was the page "رسائلي مع دقة" (/messages, which now redirects here).
 * Read again when a notification arrives (a reply from the team).
 */
export function ConversationList() {
  const [state, setState] = useState({ status: 'loading', items: [], total: 0, page: 0, error: null });
  const latest = useInbox().items[0]?.id;

  const load = useCallback((page) => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    return contactApi
      .messages({ page, limit: PAGE_SIZE })
      .then((data) =>
        setState((s) => {
          const previous = page === 1 ? [] : s.items;
          const known = new Set(previous.map((item) => item.id));
          return { status: 'success', items: [...previous, ...data.items.filter((item) => !known.has(item.id))], total: data.total, page, error: null };
        }),
      )
      .catch((error) => setState((s) => ({ ...s, status: 'error', error })));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load, latest]);

  const { status, items, total, page, error } = state;

  return (
    <>
      {status === 'loading' && !items.length ? (
        <SkeletonGroup label="جارٍ تحميل رسائلك" className="msg-list">
          {[0, 1, 2].map((key) => (
            <div key={key} className="msg-item">
              <Skeleton width={44} height={44} radius={12} />
              <div className="msg-item__copy">
                <SkeletonText lineHeight={24} width="40%" />
                <SkeletonText lineHeight={20} width="75%" />
              </div>
            </div>
          ))}
        </SkeletonGroup>
      ) : null}

      {items.length ? (
        <ul className="msg-list">
          {items.map((item) => (
            <li key={item.id}>
              <Link title={`فتح المحادثة رقم ${item.number}`} to={messagePath(item.id)} className="msg-item">
                <span className="msg-item__icon" aria-hidden="true">
                  <Icon name={item.lastAuthor === 'team' ? 'support_agent' : 'chat'} size={22} />
                </span>
                <span className="msg-item__copy">
                  <span className="msg-item__head">
                    <strong>{item.service?.title ?? item.topicLabel}</strong>
                    <span className={`msg-status msg-status--${item.status}`}>{item.statusLabel}</span>
                  </span>
                  <span className="msg-item__preview">
                    {item.lastAuthor === 'team' ? 'فريق دقة: ' : 'أنت: '}
                    {item.preview}
                  </span>
                  <span className="msg-item__meta">
                    <bdi dir="ltr">{item.number}</bdi>
                    <time dateTime={item.lastMessageAt} title={fullTime(item.lastMessageAt)}>
                      {relativeTime(item.lastMessageAt)}
                    </time>
                  </span>
                </span>
                <Icon name="chevron_left" size={20} className="msg-item__arrow" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {status === 'success' && !items.length ? (
        <section className="mydocs-card mydocs-empty">
          <span className="mydocs-empty__icon" aria-hidden="true">
            <Icon name="chat" size={36} />
          </span>
          <h2 className="mydocs-empty__title">لا توجد رسائل بعد</h2>
          <p className="mydocs-muted">ابعت استفسارك لفريق دقة وهتلاقي الرد هنا وفي إشعاراتك.</p>
          <ActionLink to={ROUTES.contact} icon="edit_note" title="ابدأ أول محادثة مع فريق دقة">
            تواصل معانا
          </ActionLink>
        </section>
      ) : null}

      {status === 'error' ? (
        <section className="mydocs-card mydocs-state" role="alert">
          <Icon name="cloud_off" size={40} className="mydocs-state__icon" />
          <h2 className="mydocs-state__title">تعذر تحميل رسائلك</h2>
          <p className="mydocs-muted">{error?.message || 'تحقق من الاتصال بالإنترنت ثم أعد المحاولة.'}</p>
          <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => void load(Math.max(1, page + 1))}>
            إعادة المحاولة
          </button>
        </section>
      ) : null}

      {page > 0 && items.length < total && status !== 'error' ? (
        <button type="button" className="mydocs-btn mydocs-btn--outline mydocs-more" onClick={() => void load(page + 1)} disabled={status === 'loading'}>
          {status === 'loading' ? 'جارٍ التحميل...' : 'عرض المزيد'}
        </button>
      ) : null}
    </>
  );
}
