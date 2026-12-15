import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { adminMessagePath, ROUTES } from '../../routes/routeConfig.js';
import { ServicePicker } from './components/AdminPickers.jsx';
import { Button, Chip, EmptyState, ErrorState, SelectInput, StatsSkeleton, TableSkeleton, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { CONTACT_STATUSES, contactStatusTone } from './contactLabels.js';
import { displayPhone, n } from './reviewRequestLabels.js';

const LIMIT = 20;
const STATUSES = new Set(CONTACT_STATUSES.map((status) => status.value));
const OBJECT_ID = /^[a-f0-9]{24}$/i;

/** Filters live in the URL (?q=&status=&serviceId=&page=) so "back" from a message keeps them. */
function readFilters(params) {
  const page = Number.parseInt(params.get('page') ?? '', 10);
  const status = params.get('status') ?? '';
  const serviceId = params.get('serviceId') ?? '';
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    status: STATUSES.has(status) ? status : '',
    serviceId: OBJECT_ID.test(serviceId) ? serviceId : '',
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

function Stat({ icon, label, value, note, tone = 'navy' }) {
  return (
    <div className={`adm-stat adm-stat--${tone}`}>
      <span className="adm-stat__icon" aria-hidden="true">
        <Icon name={icon} size={22} />
      </span>
      <div className="adm-stat__copy">
        <span className="adm-stat__label">{label}</span>
        <strong className="adm-stat__value">{value}</strong>
        {note ? <span className="adm-stat__note">{note}</span> : null}
      </div>
    </div>
  );
}

/**
 * "رسائل التواصل": every message of the contact form (website and app, guests and customers),
 * newest activity first: counters, search (number, name, phone, email), filters by status and
 * requested service, backend pagination. A row opens the conversation.
 */
export default function AdminMessagesPage() {
  // A new notification (message, reply, request, documents) refreshes what is on screen.
  const latest = useInbox().items[0]?.id;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const [search, setSearch] = useState(filters.q);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [services, setServices] = useState(null);

  /** Updates some filters in the URL; any filter change goes back to page 1. */
  const update = useCallback(
    (changes) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete('page');
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, String(value));
            else next.delete(key);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Debounced search: the URL (and the request) follow the typed text after a short pause.
  useEffect(() => {
    const text = search.trim();
    if (text === filters.q) return undefined;
    const timer = window.setTimeout(() => update({ q: text }), 350);
    return () => window.clearTimeout(timer);
  }, [search, filters.q, update]);

  const load = useCallback(() => {
    const query = { page: filters.page, limit: LIMIT };
    if (filters.q) query.search = filters.q;
    if (filters.status) query.status = filters.status;
    if (filters.serviceId) query.serviceId = filters.serviceId;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    let active = true;
    adminApi
      .contactMessages(query)
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    return () => {
      active = false;
    };
  }, [filters]);

  useEffect(() => {
    let cancel;
    const timer = window.setTimeout(() => {
      cancel = load();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      cancel?.();
    };
  }, [load, latest]);

  // Services catalogue (real data) for the service filter; the filter is hidden if it fails.
  useEffect(() => {
    let active = true;
    adminApi
      .services()
      .then(({ services: list }) => active && setServices(list))
      .catch(() => active && setServices([]));
    return () => {
      active = false;
    };
  }, []);

  const { data } = state;
  const counters = data?.counters;
  const filtered = Boolean(filters.q || filters.status || filters.serviceId);

  return (
    <AdminLayout
      title="رسائل التواصل"
      subtitle="الرسائل المرسلة من نموذج «تواصل معانا» على الموقع والتطبيق"
      actions={
        <>
          <Link title="تعديل أرقام وعناوين التواصل الظاهرة في الموقع" to={ROUTES.adminContact} className="adm-btn adm-btn--secondary">
            <Icon name="call" size={18} />
            بيانات التواصل
          </Link>
          <Button variant="ghost" icon="refresh" onClick={load} busy={state.status === 'loading' && Boolean(data)}>
            تحديث
          </Button>
        </>
      }>
      <div className="adm-stack">
        {!counters && state.status === 'loading' ? <StatsSkeleton count={4} label="جارٍ تحميل أرقام الرسائل" /> : null}
        {counters ? (
          <section className="adm-stats" aria-label="أرقام رسائل التواصل">
            <Stat icon="mail" label="إجمالي الرسائل" value={n(counters.total)} />
            <Stat icon="fiber_new" label="رسائل جديدة" value={n(counters.byStatus.new)} tone="orange" />
            <Stat icon="pending_actions" label="بانتظار رد دقة" value={n(counters.needsReply)} note="آخر رسالة فيها من العميل" tone="orange" />
            <Stat icon="check_circle" label="تم الرد" value={n(counters.byStatus.replied)} />
          </section>
        ) : null}

        <div className="adm-card adm-stack adm-stack--sm">
          <div className="adm-search adm-rr-search">
            <Icon name="search" size={20} />
            <TextInput
              type="search"
              placeholder="ابحث برقم الرسالة أو اسم العميل أو الموبايل أو البريد…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="ابحث في رسائل التواصل"
              maxLength={100}
            />
          </div>
          <div className="adm-filters">
            <SelectInput label="الحالة" value={filters.status} onChange={(event) => update({ status: event.target.value })}>
              <option value="">كل الحالات{counters ? ` (${n(counters.total)})` : ''}</option>
              {CONTACT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                  {counters ? ` (${n(counters.byStatus[status.value])})` : ''}
                </option>
              ))}
            </SelectInput>
            {services?.length ? (
              <ServicePicker label="الخدمة المطلوبة" services={services} value={filters.serviceId || null} onChange={(value) => update({ serviceId: value })} allowNone noneLabel="كل الخدمات" />
            ) : null}
          </div>
          {filtered ? (
            <div>
              <Button
                variant="ghost"
                icon="filter_alt_off"
                onClick={() => {
                  setSearch('');
                  update({ q: '', status: '', serviceId: '' });
                }}>
                مسح الفلاتر
              </Button>
            </div>
          ) : null}
        </div>

        {state.status === 'loading' && !data ? (
          <TableSkeleton label="جارٍ تحميل الرسائل" columns={['رقم الرسالة', 'العميل', 'الموبايل', 'الخدمة المطلوبة', 'الرسالة', 'الحالة', 'تاريخ الإرسال']} />
        ) : null}
        {state.status === 'error' ? <ErrorState error={state.error} onRetry={load} /> : null}
        {data && !data.items.length ? (
          <EmptyState
            icon="mail"
            title={filtered ? 'لا توجد رسائل مطابقة' : 'لا توجد رسائل بعد'}
            text={filtered ? 'غيّر نص البحث أو الفلاتر.' : 'ستظهر هنا الرسائل المرسلة من صفحة «تواصل معانا».'}
          />
        ) : null}
        {data?.items.length ? (
          <div className={`adm-card adm-card--flush${state.status === 'loading' ? ' is-loading' : ''}`}>
            <div className="adm-table-wrap">
              <table className="adm-table adm-table--cards">
                <thead>
                  <tr>
                    <th scope="col">رقم الرسالة</th>
                    <th scope="col">العميل</th>
                    <th scope="col">الموبايل</th>
                    <th scope="col">الخدمة المطلوبة</th>
                    <th scope="col">آخر رسالة</th>
                    <th scope="col">الحالة</th>
                    <th scope="col">تاريخ الإرسال</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id} onClick={() => navigate(adminMessagePath(item.id))}>
                      <td>
                        <Link title={`فتح الرسالة رقم ${item.number}`} to={adminMessagePath(item.id)} className="adm-link adm-table__ltr" dir="ltr" onClick={(event) => event.stopPropagation()}>
                          {item.number}
                        </Link>
                      </td>
                      <td data-label="العميل">
                        <div>
                          <span className="adm-table__name">{item.customer.name}</span>
                          {item.customer.registered ? null : <div className="adm-muted">زائر</div>}
                          {item.customer.email ? (
                            <div className="adm-muted adm-table__ltr" dir="ltr">
                              {item.customer.email}
                            </div>
                          ) : null}
                        </div>
                      </td>
                      <td data-label="الموبايل" dir="ltr" className="adm-table__ltr">
                        {displayPhone(item.customer.phone) || '—'}
                      </td>
                      <td data-label="الخدمة المطلوبة">{item.service?.title ?? item.topicLabel}</td>
                      <td data-label="آخر رسالة">
                        <div>
                          <span className="adm-muted">{item.lastAuthor === 'team' ? 'دقة: ' : ''}</span>
                          {item.preview.length > 80 ? `${item.preview.slice(0, 80)}…` : item.preview}
                        </div>
                      </td>
                      <td data-label="الحالة">
                        <Chip tone={contactStatusTone(item.status)}>{item.statusLabel}</Chip>
                      </td>
                      <td data-label="تاريخ الإرسال">{formatDate(item.createdAt, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="adm-pagination">
              <span className="adm-muted">
                صفحة {n(data.page)} من {n(data.totalPages)} • {n(data.total)} رسالة
              </span>
              <div className="adm-row adm-row--wrap">
                <Button variant="ghost" icon="chevron_left" onClick={() => update({ page: data.page - 1 })} disabled={data.page <= 1}>
                  السابق
                </Button>
                <Button variant="ghost" onClick={() => update({ page: data.page + 1 })} disabled={data.page >= data.totalPages}>
                  التالي
                  <Icon name="chevron_right" size={18} />
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
}
