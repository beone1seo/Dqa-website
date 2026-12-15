import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { adminReviewRequestPath } from '../../routes/routeConfig.js';
import { ServicePicker } from './components/AdminPickers.jsx';
import { Button, Chip, EmptyState, ErrorState, SelectInput, StatsSkeleton, TableSkeleton, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { ASSIGNED_OPTIONS, REQUEST_SOURCES, REVIEW_STATUSES, SORT_OPTIONS, displayPhone, n, statusTone, waitingFor } from './reviewRequestLabels.js';

const LIMITS = [10, 20, 50, 100];
const SORTS = new Set(SORT_OPTIONS.map((o) => o.value));
const STATUSES = new Set(REVIEW_STATUSES.map((s) => s.value));
const ASSIGNED = new Set(['me', 'unassigned']);
const SOURCES = new Set(REQUEST_SOURCES.map((s) => s.value));
const OBJECT_ID = /^[a-f0-9]{24}$/i;

/** Filters live in the URL (?q=&status=&source=&serviceId=&sort=&assigned=&page=&limit=) so "back" from a request keeps them. */
function readFilters(params) {
  const page = Number.parseInt(params.get('page') ?? '', 10);
  const limit = Number.parseInt(params.get('limit') ?? '', 10);
  const status = params.get('status') ?? '';
  const serviceId = params.get('serviceId') ?? '';
  const sort = params.get('sort') ?? '';
  const assigned = params.get('assigned') ?? '';
  const source = params.get('source') ?? '';
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    status: STATUSES.has(status) ? status : '',
    source: SOURCES.has(source) ? source : '',
    serviceId: OBJECT_ID.test(serviceId) ? serviceId : '',
    sort: SORTS.has(sort) ? sort : 'newest',
    assigned: ASSIGNED.has(assigned) ? assigned : '',
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: LIMITS.includes(limit) ? limit : 20,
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

function Pagination({ data, limit, onPage, onLimit }) {
  return (
    <div className="adm-pagination">
      <span className="adm-muted">
        صفحة {n(data.page)} من {n(data.totalPages)} • {n(data.total)} طلب
      </span>
      <div className="adm-row adm-row--wrap">
        <SelectInput aria-label="عدد الطلبات في الصفحة" size="sm" value={limit} onChange={(event) => onLimit(Number(event.target.value))}>
          {LIMITS.map((size) => (
            <option key={size} value={size}>
              {size} لكل صفحة
            </option>
          ))}
        </SelectInput>
        <Button variant="ghost" icon="chevron_left" onClick={() => onPage(Math.max(1, data.page - 1))} disabled={data.page <= 1}>
          السابق
        </Button>
        <Button variant="ghost" onClick={() => onPage(Math.min(data.totalPages, data.page + 1))} disabled={data.page >= data.totalPages}>
          التالي
          <Icon name="chevron_right" size={18} />
        </Button>
      </div>
    </div>
  );
}

/**
 * Review requests queue: counters, search (number, customer name / phone / email), filters by
 * status, service and reviewer, sort, backend pagination. A row opens the request's page.
 */
export default function AdminReviewRequestsPage() {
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
    (changes, { keepPage = false } = {}) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || value === null || value === undefined) next.delete(key);
            else next.set(key, String(value));
          }
          if (!keepPage) next.delete('page');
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
    const query = { page: filters.page, limit: filters.limit, sort: filters.sort };
    if (filters.q) query.search = filters.q;
    if (filters.status) query.status = filters.status;
    if (filters.source) query.source = filters.source;
    if (filters.serviceId) query.serviceId = filters.serviceId;
    if (filters.assigned) query.assigned = filters.assigned;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    let active = true;
    adminApi
      .reviewRequests(query)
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

  const data = state.data;
  const counters = data?.counters;
  const filtered = Boolean(filters.q || filters.status || filters.source || filters.serviceId || filters.assigned);

  return (
    <AdminLayout
      title="طلبات العملاء"
      subtitle="طلبات الخدمات من أسئلة الخدمات، وطلبات مراجعة المستندات"
      actions={
        <Button variant="ghost" icon="refresh" onClick={load} busy={state.status === 'loading' && Boolean(data)}>
          تحديث
        </Button>
      }>
      <div className="adm-stack">
        {!counters && state.status === 'loading' ? <StatsSkeleton count={5} label="جارٍ تحميل أرقام الطلبات" /> : null}
        {counters ? (
          <section className="adm-stats adm-stats--five" aria-label="أرقام طلبات المراجعة">
            <Stat icon="inbox" label="إجمالي الطلبات" value={n(counters.total)} />
            <Stat icon="fiber_new" label="طلبات جديدة" value={n(counters.new)} note="تم الاستلام ولم تبدأ المراجعة" tone="orange" />
            <Stat icon="manage_search" label="قيد المراجعة" value={n(counters.underReview)} />
            <Stat icon="pending_actions" label="بحاجة لإجراء من دقة" value={n(counters.needsAction)} note="طلبات جديدة وعروض تمت الموافقة عليها" tone="orange" />
            <Stat icon="hourglass_top" label="بانتظار العميل" value={n(counters.awaitingCustomer)} note="استكمال مستندات أو قرار على عرض سعر" />
          </section>
        ) : null}

        <div className="adm-card adm-stack adm-stack--sm">
          <div className="adm-search adm-rr-search">
            <Icon name="search" size={20} />
            <TextInput
              type="search"
              placeholder="ابحث برقم الطلب أو اسم العميل أو الموبايل أو البريد…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="ابحث في طلبات المراجعة"
              maxLength={100}
            />
          </div>
          <div className="adm-filters">
            <SelectInput label="الحالة" value={filters.status} onChange={(event) => update({ status: event.target.value })}>
              <option value="">كل الحالات{counters ? ` (${n(counters.total)})` : ''}</option>
              {REVIEW_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                  {counters?.byStatus ? ` (${n(counters.byStatus[status.value])})` : ''}
                </option>
              ))}
            </SelectInput>
            <SelectInput label="نوع الطلب" value={filters.source} onChange={(event) => update({ source: event.target.value })}>
              <option value="">كل الأنواع</option>
              {REQUEST_SOURCES.map((source) => (
                <option key={source.value} value={source.value}>
                  {source.label}
                </option>
              ))}
            </SelectInput>
            {services && services.length ? (
              <ServicePicker label="الخدمة" services={services} value={filters.serviceId || null} onChange={(value) => update({ serviceId: value ?? '' })} allowNone noneLabel="كل الخدمات" />
            ) : null}
            <SelectInput label="المراجع" value={filters.assigned} onChange={(event) => update({ assigned: event.target.value })}>
              {ASSIGNED_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectInput>
            <SelectInput label="الترتيب" value={filters.sort} onChange={(event) => update({ sort: event.target.value })}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectInput>
          </div>
          {filtered ? (
            <div>
              <Button
                variant="ghost"
                icon="filter_alt_off"
                onClick={() => {
                  setSearch('');
                  update({ q: '', status: '', source: '', serviceId: '', assigned: '' });
                }}>
                مسح الفلاتر
              </Button>
            </div>
          ) : null}
        </div>

        {state.status === 'loading' && !data ? (
          <TableSkeleton label="جارٍ تحميل الطلبات" columns={['رقم الطلب', 'العميل', 'الموبايل', 'الخدمة', 'الحالة', 'تاريخ التقديم', 'في الحالة منذ', 'المراجع']} />
        ) : null}
        {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={load} /> : null}
        {state.status === 'error' && data ? <ErrorState error={state.error} onRetry={load} /> : null}
        {data ? (
          data.items.length === 0 ? (
            <EmptyState
              icon="rate_review"
              title={filtered ? 'لا توجد طلبات مطابقة' : 'لا توجد طلبات بعد'}
              text={filtered ? 'غيّر نص البحث أو الفلاتر.' : 'ستظهر هنا الطلبات التي يرسلها العملاء من الموقع والتطبيق.'}
            />
          ) : (
            <div className={`adm-card adm-card--flush${state.status === 'loading' ? ' is-loading' : ''}`}>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--cards">
                  <thead>
                    <tr>
                      <th scope="col">رقم الطلب</th>
                      <th scope="col">العميل</th>
                      <th scope="col">الموبايل</th>
                      <th scope="col">الخدمة</th>
                      <th scope="col">الحالة</th>
                      <th scope="col">تاريخ التقديم</th>
                      <th scope="col">في الحالة منذ</th>
                      <th scope="col">المراجع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.id} onClick={() => navigate(adminReviewRequestPath(item.id))}>
                        <td>
                          <Link title={`فتح الطلب رقم ${item.number}`} to={adminReviewRequestPath(item.id)} className="adm-link adm-table__ltr" dir="ltr" onClick={(event) => event.stopPropagation()}>
                            {item.number}
                          </Link>
                        </td>
                        <td data-label="العميل">
                          <div>
                            <span className="adm-table__name">{item.customer?.name || '—'}</span>
                            {item.customer?.email ? (
                              <div className="adm-muted adm-table__ltr" dir="ltr">
                                {item.customer.email}
                              </div>
                            ) : null}
                          </div>
                        </td>
                        <td data-label="الموبايل" dir="ltr" className="adm-table__ltr">
                          {displayPhone(item.customer?.phone) || '—'}
                        </td>
                        <td data-label="الخدمة">
                          <div>
                            {item.service?.title ?? <span className="adm-muted">مراجعة عامة</span>}
                            <div className="adm-muted">{item.sourceLabel}</div>
                          </div>
                        </td>
                        <td data-label="الحالة">
                          <Chip tone={statusTone(item.status)}>{item.statusLabel}</Chip>
                        </td>
                        <td data-label="تاريخ التقديم">{formatDate(item.submittedAt, true)}</td>
                        <td data-label="في الحالة منذ" title={formatDate(item.waitingSince, true)}>{waitingFor(item.waitingSince)}</td>
                        <td data-label="المراجع">{item.assignedAdmin ? item.assignedAdmin.name || '—' : <span className="adm-muted">غير مسند</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                data={data}
                limit={filters.limit}
                onPage={(page) => update({ page: page > 1 ? page : '' }, { keepPage: true })}
                onLimit={(size) => update({ limit: size === 20 ? '' : size })}
              />
            </div>
          )
        ) : null}
      </div>
    </AdminLayout>
  );
}
