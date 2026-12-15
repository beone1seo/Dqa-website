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
import { ConversationList } from './ConversationList.jsx';
import { StatusChip } from './RequestBits.jsx';

const PAGE_SIZE = 15;

/** Filters of "الطلبات المقدمة" (contact messages have their own section, "المحادثات والرسائل"). */
const FILTERS = [
  { value: '', count: 'requests', label: 'الكل' },
  { value: 'service', count: 'service', label: 'طلبات الخدمات' },
  { value: 'documents', count: 'documents', label: 'مراجعة المستندات' },
];
const SECTIONS = [
  { value: 'requests', icon: 'assignment', label: 'الطلبات المقدمة', title: 'طلبات الخدمات ومراجعة المستندات التي أرسلتها' },
  { value: 'messages', icon: 'chat', label: 'المحادثات والرسائل', title: 'محادثاتك ورسائلك مع فريق دقة' },
];
const ICONS = { questionnaire: 'assignment', documents: 'folder_shared', contact: 'chat' };

/**
 * "طلباتي" (/requests, signed in): everything the customer has with DQA, in two clearly separated
 * sections (same as the mobile app):
 *  - "الطلبات المقدمة": service requests and document reviews (GET /api/my-requests), ?type= filter;
 *  - "المحادثات والرسائل" (?section=messages): the conversations with the team (what the page
 *    "رسائلي مع دقة" was; /messages redirects here).
 */
export default function RequestsPage() {
  useSeoOverride({ title: 'طلباتي', noindex: true });
  const [params, setParams] = useSearchParams();
  const section = params.get('section') === 'messages' ? 'messages' : 'requests';
  const wanted = params.get('type') ?? '';
  const type = FILTERS.some((item) => item.value === wanted) ? wanted : '';
  const [counts, setCounts] = useState(null);
  const sectionCount = { requests: counts?.requests, messages: counts?.contact };
  return (
    <SiteLayout>
      <div className="mydocs">
        <AccountTabs
          end={
            section === 'messages' ? (
              <ActionLink to={ROUTES.contact} icon="add" title="إرسال رسالة جديدة إلى فريق دقة">
                رسالة جديدة
              </ActionLink>
            ) : (
              <ActionLink to={ROUTES.services} icon="add" title="اختر خدمة لتقديم طلب جديد">
                طلب خدمة جديد
              </ActionLink>
            )
          }
        />
        <header className="req-intro">
          <h1 className="mydocs-title">طلباتي</h1>
          <p className="mydocs-muted">طلباتك ومحادثاتك مع مكتب دقة في مكان واحد: تابع الحالة، الردود، والمواعيد.</p>
        </header>
        <div className="req-sections" role="tablist" aria-label="أقسام طلباتي">
          {SECTIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              title={item.title}
              aria-selected={section === item.value}
              className={`req-section${section === item.value ? ' is-active' : ''}`}
              onClick={() => setParams(item.value === 'messages' ? { section: 'messages' } : {}, { replace: true, preventScrollReset: true })}>
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
              {sectionCount[item.value] != null ? <span className="req-section__count">{sectionCount[item.value]}</span> : null}
            </button>
          ))}
        </div>
        {/* Both sections read the counts, so each tab shows its number whichever is open. */}
        {section === 'messages' ? (
          <>
            <CountsLoader onCounts={setCounts} />
            <ConversationList />
          </>
        ) : (
          <>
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
          </>
        )}
      </div>
    </SiteLayout>
  );
}

/** Counts of both sections ("الطلبات المقدمة" / "المحادثات والرسائل") while the conversations are shown. */
function CountsLoader({ onCounts }) {
  const latest = useInbox().items[0]?.id;
  useEffect(() => {
    let alive = true;
    requestsApi
      .list({ page: 1, limit: 1 })
      .then((data) => alive && onCounts(withRequests(data.counts)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [onCounts, latest]);
  return null;
}

/** Backend counts plus `requests`: the submitted requests only (contact messages excluded). */
const withRequests = (counts) => (counts ? { ...counts, requests: (counts.service ?? 0) + (counts.documents ?? 0) } : counts);

/**
 * "الطلبات المقدمة". "الكل" is read without a type (every kind) and the contact messages are left
 * out here, so the list works with every backend version; "عرض المزيد" stays while pages remain.
 */
function RequestList({ type, onCounts }) {
  const [state, setState] = useState({ status: 'loading', items: [], totalPages: 1, page: 0, error: null });
  // A new notification can mean a request changed: the first page is read again.
  const latest = useInbox().items[0]?.id;

  const load = useCallback(
    (page) => {
      setState((s) => ({ ...s, status: 'loading', error: null }));
      return requestsApi
        .list({ ...(type && { type }), page, limit: PAGE_SIZE })
        .then((data) => {
          onCounts(withRequests(data.counts));
          setState((s) => {
            const previous = page === 1 ? [] : s.items;
            const known = new Set(previous.map((item) => item.id));
            const fresh = data.items.filter((item) => item.kind !== 'contact' && !known.has(item.id));
            return { status: 'ready', items: [...previous, ...fresh], totalPages: data.totalPages ?? 1, page, error: null };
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

  const { status, items, totalPages, page, error } = state;

  // A page made only of contact messages: read the next one, so the list never looks empty too early.
  useEffect(() => {
    if (status !== 'ready' || items.length || page >= totalPages) return undefined;
    const timer = window.setTimeout(() => void load(page + 1), 0);
    return () => window.clearTimeout(timer);
  }, [status, items.length, page, totalPages, load]);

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

      {status === 'ready' && !items.length && page >= totalPages ? (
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
          <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => void load(Math.max(1, page + 1))}>
            إعادة المحاولة
          </button>
        </section>
      ) : null}

      {page > 0 && page < totalPages && items.length > 0 && status !== 'error' ? (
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
