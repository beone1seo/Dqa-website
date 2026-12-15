import { useCallback, useDeferredValue, useEffect, useState } from 'react';

import { AdminInput, AdminSelect } from '../../components/ui/AdminFields.jsx';
import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { Button, Chip, DetailsSkeleton, Dialog, EmptyState, ErrorState, SelectInput, TableSkeleton, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';

const STATUS_TONE = { active: 'success', pending: 'orange', locked: 'danger' };
const VOLUMES = [
  { value: 'just_starting', label: 'لسه ببدأ' },
  { value: 'under_1m', label: 'أقل من مليون' },
  { value: 'from_1m_to_20m', label: 'من 1 لـ 20 مليون' },
  { value: 'over_20m', label: 'أكتر من 20 مليون' },
  { value: 'none', label: 'لم يحدد' },
];
const INITIAL_FILTERS = { status: '', role: '', volume: '', push: '', from: '', to: '', sort: 'newest' };

/** Egyptian number for display: +201012345678 -> 0101 234 5678. */
const displayPhone = (phone) => {
  const local = String(phone ?? '').replace(/^\+20/, '0');
  return local.length === 11 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : local;
};

function Detail({ label, children }) {
  return (
    <div className="adm-detail">
      <dt>{label}</dt>
      <dd>{children ?? '—'}</dd>
    </div>
  );
}

function UserDetailsDialog({ email, onClose }) {
  const [state, setState] = useState({ status: 'loading', user: null, error: null });
  useEffect(() => {
    if (!email) return undefined;
    let active = true;
    const timer = window.setTimeout(() => setState({ status: 'loading', user: null, error: null }), 0);
    adminApi
      .userDetails(email)
      .then(({ user }) => active && setState({ status: 'success', user, error: null }))
      .catch((error) => active && setState({ status: 'error', user: null, error }));
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [email]);

  const user = state.user;
  return (
    <Dialog open={Boolean(email)} title={user?.fullName ?? 'بيانات المستخدم'} description={email} onClose={onClose} size="lg">
      {state.status === 'loading' ? <DetailsSkeleton rows={6} label="جارٍ تحميل بيانات المستخدم" /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} /> : null}
      {user ? (
        <div className="adm-stack">
          <div className="adm-row adm-row--wrap">
            <Chip tone={STATUS_TONE[user.status]}>{user.statusLabel}</Chip>
            {user.role === 'admin' ? <Chip tone="navy" icon="shield">مدير</Chip> : <Chip tone="neutral">مستخدم</Chip>}
            <Chip tone={user.pushEnabled ? 'success' : 'muted'} icon={user.pushEnabled ? 'notifications_active' : 'notifications_off'}>
              {user.pushEnabled ? 'الإشعارات مفعّلة' : 'الإشعارات متوقفة'}
            </Chip>
          </div>
          <section>
            <h3 className="adm-card__title">البيانات الشخصية</h3>
            <dl className="adm-details">
              <Detail label="الاسم الأول">{user.firstName}</Detail>
              <Detail label="الاسم الثاني">{user.secondName}</Detail>
              <Detail label="الاسم الثالث">{user.thirdName}</Detail>
              <Detail label="البريد الإلكتروني">
                <span dir="ltr">{user.email}</span>
              </Detail>
              <Detail label="رقم الموبايل">
                <span dir="ltr">{displayPhone(user.phone)}</span>
              </Detail>
              <Detail label="حجم التعاملات السنوية">{user.annualTransactionVolumeLabel ?? 'لم يحدد'}</Detail>
            </dl>
          </section>
          <section>
            <h3 className="adm-card__title">الحساب</h3>
            <dl className="adm-details">
              <Detail label="تاريخ التسجيل">{formatDate(user.createdAt, true)}</Detail>
              <Detail label="تأكيد البريد">{user.isEmailVerified ? formatDate(user.emailVerifiedAt, true) : 'لم يؤكَّد بعد'}</Detail>
              <Detail label="آخر تسجيل دخول">{formatDate(user.lastLoginAt, true)}</Detail>
              <Detail label="آخر تغيير لكلمة المرور">{formatDate(user.passwordChangedAt, true)}</Detail>
              <Detail label="الموافقة على الشروط والخصوصية">
                {user.legalConsent
                  ? `الشروط ${user.legalConsent.termsVersion} • الخصوصية ${user.legalConsent.privacyVersion} • ${formatDate(user.legalConsent.acceptedAt, true)}`
                  : 'غير مسجلة (حساب قديم)'}
              </Detail>
            </dl>
          </section>
          <section>
            <h3 className="adm-card__title">الجلسات النشطة ({user.activeSessions.length.toLocaleString('ar-EG')})</h3>
            {user.activeSessions.length === 0 ? (
              <p className="adm-muted">لا توجد جلسات نشطة.</p>
            ) : (
              <ul className="adm-simple-list">
                {user.activeSessions.map((session, index) => (
                  <li key={index}>
                    <Icon name={session.platform === 'mobile' ? 'smartphone' : 'computer'} size={18} />
                    {session.platform === 'mobile' ? 'التطبيق' : 'الموقع'} — دخول {formatDate(session.signedInAt)} • آخر نشاط {formatDate(session.lastUsedAt, true)}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h3 className="adm-card__title">أجهزة الإشعارات ({user.pushDevices.length.toLocaleString('ar-EG')})</h3>
            {user.pushDevices.length === 0 ? (
              <p className="adm-muted">لا توجد أجهزة مسجلة.</p>
            ) : (
              <ul className="adm-simple-list">
                {user.pushDevices.map((device, index) => (
                  <li key={index}>
                    <Icon name={device.platform === 'web' ? 'computer' : 'smartphone'} size={18} />
                    {device.platform === 'web' ? 'متصفح' : device.platform === 'ios' ? 'iPhone' : 'Android'} — آخر ظهور {formatDate(device.lastSeenAt, true)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </Dialog>
  );
}

/**
 * Users: every registered account with search (name, email, phone), filters, pagination and a
 * details popup. Readable information only: no internal ids, passwords, hashes or tokens.
 */
export default function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [selected, setSelected] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const load = useCallback(() => {
    const params = { page, limit, sort: filters.sort };
    if (deferredSearch) params.search = deferredSearch;
    for (const key of ['status', 'role', 'volume', 'push', 'from', 'to']) if (filters[key]) params[key] = filters[key];
    setState((s) => ({ ...s, status: 'loading', error: null }));
    let active = true;
    adminApi
      .users(params)
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    return () => {
      active = false;
    };
  }, [page, limit, filters, deferredSearch]);

  useEffect(() => {
    let cancel;
    const timer = window.setTimeout(() => {
      cancel = load();
    }, 250);
    return () => {
      window.clearTimeout(timer);
      cancel?.();
    };
  }, [load]);

  const setFilter = (key) => (event) => {
    setFilters((f) => ({ ...f, [key]: event.target.value }));
    setPage(1);
  };
  const activeFilterCount = ['status', 'role', 'volume', 'push', 'from', 'to'].filter((key) => filters[key]).length;
  const data = state.data;

  return (
    <AdminLayout title="المستخدمون" subtitle={data ? `${data.total.toLocaleString('ar-EG')} حساب مسجل حسب البحث الحالي` : 'جميع الحسابات المسجلة'}>
      <div className="adm-stack">
        <div className="adm-toolbar">
          <div className="adm-search">
            <Icon name="search" size={20} />
            <AdminInput
              type="search"
              placeholder="ابحث بالاسم أو البريد أو رقم الموبايل…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              aria-label="ابحث عن مستخدم"
            />
          </div>
          <div className="adm-row">
            <Button variant={activeFilterCount ? 'secondary' : 'ghost'} icon="filter_list" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              الفلاتر{activeFilterCount ? ` (${activeFilterCount.toLocaleString('ar-EG')})` : ''}
            </Button>
            {activeFilterCount ? (
              <Button
                variant="ghost"
                icon="close"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setPage(1);
                }}>
                مسح
              </Button>
            ) : null}
          </div>
        </div>

        {showFilters ? (
          <section className="adm-card adm-filters" aria-label="الفلاتر">
            <SelectInput label="حالة الحساب" value={filters.status} onChange={setFilter('status')}>
              <option value="">الكل</option>
              <option value="active">نشط</option>
              <option value="pending">بانتظار تأكيد البريد</option>
              <option value="locked">مقفل مؤقتاً</option>
            </SelectInput>
            <SelectInput label="الدور" value={filters.role} onChange={setFilter('role')}>
              <option value="">الكل</option>
              <option value="user">مستخدم</option>
              <option value="admin">مدير</option>
            </SelectInput>
            <SelectInput label="حجم التعاملات" value={filters.volume} onChange={setFilter('volume')}>
              <option value="">الكل</option>
              {VOLUMES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </SelectInput>
            <SelectInput label="الإشعارات" value={filters.push} onChange={setFilter('push')}>
              <option value="">الكل</option>
              <option value="enabled">مفعّلة</option>
              <option value="disabled">متوقفة</option>
            </SelectInput>
            <TextInput label="مسجل من" type="date" value={filters.from} onChange={setFilter('from')} max={filters.to || undefined} />
            <TextInput label="مسجل حتى" type="date" value={filters.to} onChange={setFilter('to')} min={filters.from || undefined} />
            <SelectInput label="الترتيب" value={filters.sort} onChange={setFilter('sort')}>
              <option value="newest">الأحدث تسجيلاً</option>
              <option value="oldest">الأقدم تسجيلاً</option>
              <option value="name">الاسم</option>
              <option value="lastLogin">آخر دخول</option>
            </SelectInput>
          </section>
        ) : null}

        {state.status === 'loading' && !data ? (
          <TableSkeleton label="جارٍ تحميل المستخدمين" columns={['الاسم', 'البريد الإلكتروني', 'الموبايل', 'تاريخ التسجيل', 'الحالة', 'آخر دخول', '']} />
        ) : null}
        {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={load} /> : null}
        {data ? (
          data.items.length === 0 ? (
            <EmptyState icon="person_search" title="لا يوجد مستخدمون مطابقون" text="غيّر البحث أو الفلاتر." />
          ) : (
            <div className={`adm-card adm-card--flush${state.status === 'loading' ? ' is-loading' : ''}`}>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--cards">
                  <thead>
                    <tr>
                      <th scope="col">الاسم</th>
                      <th scope="col">البريد الإلكتروني</th>
                      <th scope="col">الموبايل</th>
                      <th scope="col">تاريخ التسجيل</th>
                      <th scope="col">الحالة</th>
                      <th scope="col">آخر دخول</th>
                      <th scope="col">
                        <span className="adm-sr-only">تفاصيل</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((user) => (
                      <tr key={user.email} onClick={() => setSelected(user.email)}>
                        <td>
                          <span className="adm-table__name">
                            {user.fullName}
                            {user.role === 'admin' ? <Chip tone="navy" icon="shield">مدير</Chip> : null}
                          </span>
                        </td>
                        <td data-label="البريد الإلكتروني" dir="ltr" className="adm-table__ltr">{user.email}</td>
                        <td data-label="الموبايل" dir="ltr" className="adm-table__ltr">{displayPhone(user.phone)}</td>
                        <td data-label="تاريخ التسجيل">{formatDate(user.createdAt)}</td>
                        <td data-label="الحالة">
                          <Chip tone={STATUS_TONE[user.status]}>{user.statusLabel}</Chip>
                        </td>
                        <td data-label="آخر دخول">{formatDate(user.lastLoginAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="adm-link"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelected(user.email);
                            }}>
                            التفاصيل
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="adm-pagination">
                <span className="adm-muted">
                  صفحة {data.page.toLocaleString('ar-EG')} من {data.totalPages.toLocaleString('ar-EG')}
                </span>
                <div className="adm-row">
                  <label className="adm-pagination__size">
                    <span>لكل صفحة</span>
                    <AdminSelect size="sm"
                      value={limit}
                      onChange={(event) => {
                        setLimit(Number(event.target.value));
                        setPage(1);
                      }}>
                      {[10, 20, 50, 100].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </AdminSelect>
                  </label>
                  <Button variant="ghost" icon="chevron_left" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1}>
                    السابق
                  </Button>
                  <Button variant="ghost" onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))} disabled={data.page >= data.totalPages}>
                    التالي
                    <Icon name="chevron_right" size={18} />
                  </Button>
                </div>
              </div>
            </div>
          )
        ) : null}
      </div>
      <UserDetailsDialog email={selected} onClose={() => setSelected(null)} />
    </AdminLayout>
  );
}
