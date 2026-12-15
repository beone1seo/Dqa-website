import { useDeferredValue, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { Button, Chip, DetailsSkeleton, Dialog, EmptyState, ErrorState, SelectInput, TableSkeleton, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';

const MODULE_LABELS = {
  admins: 'المسؤولون والصلاحيات',
  auth: 'تسجيل الدخول',
  overview: 'نظرة عامة',
  services: 'الخدمات',
  'health-check': 'الفحص السريع',
  questionnaires: 'أسئلة الخدمات',
  users: 'المستخدمون',
  messages: 'رسائل التواصل',
  'review-requests': 'طلبات العملاء',
  documents: 'مستندات العملاء',
  notifications: 'الإشعارات',
  pages: 'الصفحات',
  articles: 'المقالات',
  pricing: 'الأسعار',
  calculators: 'الآلة الحاسبة',
  contact: 'بيانات التواصل',
  'app-icon': 'أيقونة التطبيق',
  seo: 'SEO',
  logs: 'Logs',
};

const ACTION_LABELS = {
  view: 'مشاهدة',
  create: 'إضافة',
  edit: 'تعديل',
  reply: 'رد',
  delete: 'حذف',
  publish: 'نشر أو اعتماد',
  export: 'تحميل',
  'access.denied': 'محاولة وصول مرفوضة',
  'auth.login': 'تسجيل دخول',
  'auth.logout': 'تسجيل خروج',
  'admins.invitation.create': 'إرسال دعوة',
  'admins.invitation.accept': 'قبول دعوة',
  'admins.invitation.reject': 'رفض دعوة',
  'admins.invitation.revoke': 'إلغاء دعوة',
  'admins.permissions.change': 'تغيير الصلاحيات',
  'admins.owner.change': 'تغيير المسؤول الرئيسي',
  'admins.activate': 'تفعيل مسؤول',
  'admins.deactivate': 'إيقاف مسؤول',
  'admins.remove': 'إزالة مسؤول',
  'admins.role.create': 'إنشاء دور',
  'admins.role.edit': 'تعديل دور',
  'admins.role.delete': 'حذف دور',
};

/** "services.edit" -> "الخدمات: تعديل"; known events have their own label. */
function actionLabel(action) {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const [module, verb] = action.split('.');
  return `${MODULE_LABELS[module] ?? module}: ${ACTION_LABELS[verb] ?? verb ?? ''}`;
}

const INITIAL = { email: '', module: '', action: '', result: '', from: '', to: '' };

function Json({ value }) {
  if (value === null || value === undefined) return <p className="adm-muted">—</p>;
  return (
    <pre className="adm-json" dir="ltr">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function LogDialog({ id, onClose }) {
  const [state, setState] = useState({ status: 'loading', log: null, error: null });
  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    adminApi
      .log(id)
      .then(({ log }) => active && setState({ status: 'success', log, error: null }))
      .catch((error) => active && setState({ status: 'error', log: null, error }));
    return () => {
      active = false;
    };
  }, [id]);
  const log = state.log?.id === id ? state.log : null;
  return (
    <Dialog open={Boolean(id)} title={log ? actionLabel(log.action) : 'تفاصيل السجل'} description={log ? formatDate(log.createdAt, true) : undefined} onClose={onClose} size="lg">
      {!log && state.status !== 'error' ? <DetailsSkeleton rows={6} /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} /> : null}
      {log ? (
        <div className="adm-stack">
          <dl className="adm-details">
            <div className="adm-detail">
              <dt>المسؤول</dt>
              <dd>
                {log.actorName || '—'}{' '}
                <span dir="ltr" className="adm-muted">
                  {log.actorEmail}
                </span>
              </dd>
            </div>
            <div className="adm-detail">
              <dt>القسم</dt>
              <dd>{MODULE_LABELS[log.module] ?? log.module}</dd>
            </div>
            <div className="adm-detail">
              <dt>النتيجة</dt>
              <dd>
                <Chip tone={log.result === 'success' ? 'success' : 'danger'}>{log.result === 'success' ? 'نجح' : 'فشل'}</Chip> {log.statusCode ?? ''}
              </dd>
            </div>
            <div className="adm-detail">
              <dt>السجل المتأثر</dt>
              <dd dir="ltr">{log.recordId || '—'}</dd>
            </div>
            <div className="adm-detail">
              <dt>الطلب</dt>
              <dd dir="ltr">
                {log.method} {log.path}
              </dd>
            </div>
            <div className="adm-detail">
              <dt>معرّف الطلب</dt>
              <dd dir="ltr">{log.requestId || '—'}</dd>
            </div>
          </dl>
          <section>
            <h3 className="adm-card__title">القيمة السابقة</h3>
            <Json value={log.before} />
          </section>
          <section>
            <h3 className="adm-card__title">القيمة الجديدة</h3>
            <Json value={log.after} />
          </section>
          <section>
            <h3 className="adm-card__title">تفاصيل إضافية</h3>
            <Json value={log.details} />
          </section>
        </div>
      ) : null}
    </Dialog>
  );
}

/**
 * "Logs": the append-only audit trail of the Dashboard (administrator, action, module, record,
 * result, request id, before / after). Read-only: entries can never be edited or deleted.
 */
export default function AdminLogsPage() {
  const [filters, setFilters] = useState(INITIAL);
  const email = useDeferredValue(filters.email.trim());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [options, setOptions] = useState({ modules: [], actions: [] });
  const [selected, setSelected] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const params = { page, limit };
    if (email) params.email = email;
    for (const key of ['module', 'action', 'result', 'from', 'to']) if (filters[key]) params[key] = filters[key];
    let active = true;
    const timer = window.setTimeout(() => {
      adminApi
        .logs(params)
        .then((data) => {
          if (!active) return;
          setState({ status: 'success', data, error: null });
          if (data.filters) setOptions(data.filters);
        })
        .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, limit, email, filters, retryKey]);

  const setFilter = (key) => (event) => {
    setFilters((f) => ({ ...f, [key]: event.target.value }));
    setPage(1);
  };
  const data = state.data;
  const filtered = Object.values(filters).some(Boolean);

  return (
    <AdminLayout title="Logs" subtitle={data ? `${data.total.toLocaleString('ar-EG')} عملية مسجلة حسب الفلاتر الحالية` : 'سجل عمليات المسؤولين في لوحة التحكم'}>
      <div className="adm-stack">
        <section className="adm-card adm-filters" aria-label="البحث والفلاتر">
          <TextInput label="البريد الإلكتروني للمسؤول" type="search" dir="ltr" value={filters.email} onChange={setFilter('email')} placeholder="name@example.com" />
          <SelectInput label="القسم" value={filters.module} onChange={setFilter('module')}>
            <option value="">الكل</option>
            {options.modules.map((module) => (
              <option key={module} value={module}>
                {MODULE_LABELS[module] ?? module}
              </option>
            ))}
          </SelectInput>
          <SelectInput label="الإجراء" value={filters.action} onChange={setFilter('action')}>
            <option value="">الكل</option>
            {options.actions.map((action) => (
              <option key={action} value={action}>
                {actionLabel(action)}
              </option>
            ))}
          </SelectInput>
          <SelectInput label="النتيجة" value={filters.result} onChange={setFilter('result')}>
            <option value="">الكل</option>
            <option value="success">نجح</option>
            <option value="failure">فشل</option>
          </SelectInput>
          <TextInput label="من تاريخ" type="date" value={filters.from} onChange={setFilter('from')} max={filters.to || undefined} />
          <TextInput label="إلى تاريخ" type="date" value={filters.to} onChange={setFilter('to')} min={filters.from || undefined} />
          {filtered ? (
            <Button
              variant="ghost"
              icon="close"
              onClick={() => {
                setFilters(INITIAL);
                setPage(1);
              }}>
              مسح الفلاتر
            </Button>
          ) : null}
        </section>

        {state.status === 'loading' && !data ? <TableSkeleton label="جارٍ تحميل السجل" columns={['التاريخ', 'المسؤول', 'الإجراء', 'القسم', 'النتيجة', '']} /> : null}
        {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={() => setRetryKey((k) => k + 1)} /> : null}
        {data && data.items.length === 0 ? <EmptyState icon="history" title="لا توجد عمليات مطابقة" text={filtered ? 'غيّر البحث أو الفلاتر.' : undefined} /> : null}
        {data && data.items.length > 0 ? (
          <div className="adm-card adm-card--flush">
            <div className="adm-table-wrap">
              <table className="adm-table adm-table--cards">
                <thead>
                  <tr>
                    <th scope="col">التاريخ</th>
                    <th scope="col">المسؤول</th>
                    <th scope="col">الإجراء</th>
                    <th scope="col">القسم</th>
                    <th scope="col">النتيجة</th>
                    <th scope="col">
                      <span className="adm-sr-only">تفاصيل</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id} onClick={() => setSelected(item.id)}>
                      <td>{formatDate(item.createdAt, true)}</td>
                      <td data-label="المسؤول" dir="ltr" className="adm-table__ltr">
                        {item.actorEmail || '—'}
                      </td>
                      <td data-label="الإجراء">{actionLabel(item.action)}</td>
                      <td data-label="القسم">{MODULE_LABELS[item.module] ?? item.module}</td>
                      <td data-label="النتيجة">
                        <Chip tone={item.result === 'success' ? 'success' : 'danger'}>{item.result === 'success' ? 'نجح' : 'فشل'}</Chip>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="adm-link"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelected(item.id);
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
                صفحة {data.page.toLocaleString('ar-EG')} من {data.pages.toLocaleString('ar-EG')}
              </span>
              <div className="adm-row">
                <SelectInput
                  label="لكل صفحة"
                  value={limit}
                  onChange={(event) => {
                    setLimit(Number(event.target.value));
                    setPage(1);
                  }}>
                  {[25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </SelectInput>
                <Button variant="ghost" icon="chevron_left" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1}>
                  السابق
                </Button>
                <Button variant="ghost" onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={data.page >= data.pages}>
                  التالي
                  <Icon name="chevron_right" size={18} />
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <LogDialog id={selected} onClose={() => setSelected(null)} />
    </AdminLayout>
  );
}
