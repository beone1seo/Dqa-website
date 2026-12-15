import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { requestsApi } from '../../api/requests/index.js';
import { fullTime, relativeTime } from '../../components/notifications/notificationFormat.js';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { messagePath, requestPath, ROUTES } from '../../routes/routeConfig.js';
import { AccountTabs, ActionLink } from '../documents/DocumentsBits.jsx';
import { StatusChip } from './RequestBits.jsx';

const PAGE_SIZE = 15;

const FILTERS = [
  { value: '', count: 'all', label: 'الكل' },
  { value: 'service', count: 'service', label: 'طلبات الخدمات' },
  { value: 'documents', count: 'documents', label: 'مراجعة المستندات' },
  { value: 'contact', count: 'contact', label: 'رسائل التواصل' },
];
const ICONS = { questionnaire: 'assignment', documents: 'folder_shared', contact: 'chat' };

/**
 * "طلباتي" (/requests, signed in): service requests, document reviews and contact messages of the
 * customer in one list, latest activity first (GET /api/my-requests). ?type= keeps the filter.
 */
export default function RequestsPage() {
  useSeoOverride({ title: 'طلباتي', noindex: true });
  const [params, setParams] = useSearchParams();
  const wanted = params.get('type') ?? '';
  const type = FILTERS.some((item) => item.value === wanted) ? wanted : '';
  const [counts, setCounts] = useState(null);
  return (
    <SiteLayout>
      <div className="mydocs">
        <AccountTabs
          end={
            <ActionLink to={ROUTES.services} icon="add" title="اختر خدمة لتقديم طلب جديد">
              طلب خدمة جديد
            </ActionLink>
          }
        />
        <header className="req-intro">
          <h1 className="mydocs-title">طلباتي</h1>
          <p className="mydocs-muted">كل طلباتك ورسائلك مع مكتب دقة في مكان واحد: تابع الحالة، الردود، والمواعيد.</p>
        </header>
        <div className="mydocs-filters" role="group" aria-label="نوع الطلب">
          {FILTERS.map((item) => (
            <button
              key={item.value || 'all'}
              type="button"
              className={`mydocs-chip${type === item.value ? ' is-active' : ''}`}
              aria-pressed={type === item.value}
              onClick={() => setParams(item.value ? { type: item.value } : {}, { replace: true, preventScrollReset: true })}>
              {item.label}
              {counts ? ` (${counts[item.count]})` : ''}
            </button>
          ))}
        </div>
        <RequestList key={type} type={type} onCounts={setCounts} />
      </div>
    </SiteLayout>
  );
}

function RequestList({ type, onCounts }) {
  const [state, setState] = useState({ status: 'loading', items: [], total: 0, page: 0, error: null });
  // A new notification can mean a request changed: the first page is read again.
  const latest = useInbox().items[0]?.id;

  const load = useCallback(
    (page) => {
      setState((s) => ({ ...s, status: 'loading', error: null }));
      return requestsApi
        .list({ ...(type && { type }), page, limit: PAGE_SIZE })
        .then((data) => {
          onCounts(data.counts);
          setState((s) => {
            const previous = page === 1 ? [] : s.items;
            const known = new Set(previous.map((item) => item.id));
            return { status: 'ready', items: [...previous, ...data.items.filter((item) => !known.has(item.id))], total: data.total, page, error: null };
          });
        })
        .catch((error) => setState((s) => ({ ...s, status: 'error', error })));
    },
    [type, onCounts],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load, latest]);

  const { status, items, total, page, error } = state;

  return (
    <>
      {status === 'loading' && !items.length ? (
        <SkeletonGroup label="جارٍ تحميل طلباتك" className="msg-list">
          {[0, 1, 2].map((key) => (
            <div key={key} className="msg-item">
              <Skeleton width={44} height={44} radius={12} />
              <div className="msg-item__copy">
                <SkeletonText lineHeight={24} width="45%" />
                <SkeletonText lineHeight={20} width="70%" />
              </div>
            </div>
          ))}
        </SkeletonGroup>
      ) : null}

      {items.length ? (
        <ul className="msg-list">
          {items.map((item) => (
            <li key={item.id}>
              <RequestCard item={item} />
            </li>
          ))}
        </ul>
      ) : null}

      {status === 'ready' && !items.length ? (
        <section className="mydocs-card mydocs-empty">
          <span className="mydocs-empty__icon" aria-hidden="true">
            <Icon name="assignment" size={36} />
          </span>
          <h2 className="mydocs-empty__title">{type ? 'لا توجد طلبات من هذا النوع' : 'لا توجد طلبات بعد'}</h2>
          <p className="mydocs-muted">اختر الخدمة المناسبة وجاوب على أسئلتها، وهتلاقي طلبك هنا بحالته وردود فريق دقة عليه.</p>
          <ActionLink to={ROUTES.services} icon="arrow_back" title="تصفح خدمات دقة لتقديم أول طلب">
            تصفح الخدمات
          </ActionLink>
        </section>
      ) : null}

      {status === 'error' ? (
        <section className="mydocs-card mydocs-state" role="alert">
          <Icon name="cloud_off" size={40} className="mydocs-state__icon" />
          <h2 className="mydocs-state__title">تعذر تحميل طلباتك</h2>
          <p className="mydocs-muted">{error?.message || 'تحقق من الاتصال بالإنترنت ثم أعد المحاولة.'}</p>
          <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => void load(page + 1)}>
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

function RequestCard({ item }) {
  return (
    <Link title={`فتح ${item.kind === 'contact' ? 'المحادثة' : 'الطلب'} رقم ${item.number}`} to={item.kind === 'contact' ? messagePath(item.id) : requestPath(item.id)} className="msg-item">
      <span className="msg-item__icon" aria-hidden="true">
        <Icon name={ICONS[item.source] ?? 'assignment'} size={22} />
      </span>
      <span className="msg-item__copy">
        <span className="msg-item__head">
          <strong>{item.title}</strong>
          <StatusChip status={item.status} label={item.statusLabel} />
          {item.awaitingCustomer ? (
            <span className="req-action">
              <Icon name="notification_important" size={14} />
              مطلوب إجراء منك
            </span>
          ) : null}
        </span>
        {item.appointment ? (
          <span className="req-line">
            <Icon name="event_available" size={16} />
            {`موعد: ${item.appointment.dateLabel} - ${item.appointment.timeLabel}`}
          </span>
        ) : null}
        <span className="msg-item__meta">
          <span>{item.sourceLabel}</span>
          <bdi dir="ltr">{item.number}</bdi>
          <time dateTime={item.lastActivityAt} title={fullTime(item.lastActivityAt)}>
            {`آخر تحديث ${relativeTime(item.lastActivityAt)}`}
          </time>
        </span>
      </span>
      <Icon name="chevron_left" size={20} className="msg-item__arrow" />
    </Link>
  );
}
