import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { AdminInput, AdminSelect } from '../../components/ui/AdminFields.jsx';
import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { Button, Chip, Dialog, EmptyState, ErrorState, SelectInput, StatsSkeleton, TableSkeleton } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

const CATEGORIES = [
  { value: '', label: 'الكل' },
  { value: 'tax', label: 'مستندات ضريبية' },
  { value: 'legal', label: 'مستندات قانونية' },
  { value: 'identity', label: 'هوية وتأسيس' },
];

/** Egyptian number for display: +201012345678 -> 0101 234 5678. */
const displayPhone = (phone) => {
  const local = String(phone ?? '').replace(/^\+20/, '0');
  return local.length === 11 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : local;
};

/** 1234567 -> "1.2 MB" (Latin, as on the app's document cards). */
function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const n = (value) => Number(value ?? 0).toLocaleString('ar-EG');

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
        صفحة {n(data.page)} من {n(data.totalPages)}
      </span>
      <div className="adm-row">
        {onLimit ? (
          <label className="adm-pagination__size">
            <span>لكل صفحة</span>
            <AdminSelect size="sm" value={limit} onChange={(event) => onLimit(Number(event.target.value))}>
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </AdminSelect>
          </label>
        ) : null}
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

/** File name for saving: the document's name with its real extension. */
const fileNameOf = (doc) => `${doc.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'document'}.${doc.extension}`;

/**
 * One customer's documents. Every row shows the owner (also in the dialog header), so an admin
 * always knows whose document it is. Files are fetched with the admin session as Blobs: no public
 * or reusable file URL exists.
 */
function CustomerDocumentsDialog({ email, highlightId = null, onClose }) {
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();

  const load = useCallback(() => {
    if (!email) return undefined;
    let active = true;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    const params = { email, page, limit: 20 };
    if (category) params.category = category;
    adminApi
      .customerDocuments(params)
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    return () => {
      active = false;
    };
  }, [email, page, category]);

  useEffect(() => {
    let cancel;
    const timer = window.setTimeout(() => {
      cancel = load();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      cancel?.();
    };
  }, [load]);

  const open = async (doc, disposition) => {
    // Opened synchronously (inside the click) so the browser does not block it as a pop-up.
    const preview = disposition === 'inline' ? window.open('', '_blank') : null;
    setBusyId(`${doc.id}:${disposition}`);
    try {
      const blob = await adminApi.documentFile(doc.id, disposition);
      const url = URL.createObjectURL(new Blob([blob], { type: doc.mimeType }));
      if (preview) {
        preview.location.href = url;
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = fileNameOf(doc);
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      preview?.close();
      toast.error(error?.message || 'تعذر فتح المستند');
    } finally {
      setBusyId(null);
    }
  };

  const data = state.data;
  const customer = data?.customer;
  return (
    <Dialog
      open={Boolean(email)}
      title={customer ? `مستندات ${customer.fullName}` : 'مستندات العميل'}
      description={email}
      onClose={onClose}
      size="lg">
      {toast.element}
      {state.status === 'loading' && !data ? (
        <TableSkeleton label="جارٍ تحميل مستندات العميل" rows={4} columns={['المستند', 'النوع', 'الحجم', 'تاريخ الرفع', '']} />
      ) : null}
      {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={load} /> : null}
      {customer ? (
        <div className="adm-stack">
          <dl className="adm-details">
            <div className="adm-detail">
              <dt>العميل</dt>
              <dd>{customer.fullName}</dd>
            </div>
            <div className="adm-detail">
              <dt>البريد الإلكتروني</dt>
              <dd>
                <span dir="ltr">{customer.email}</span>
              </dd>
            </div>
            <div className="adm-detail">
              <dt>رقم الموبايل</dt>
              <dd>
                <span dir="ltr">{displayPhone(customer.phone)}</span>
              </dd>
            </div>
            <div className="adm-detail">
              <dt>عدد المستندات</dt>
              <dd>
                {n(customer.documentsCount)} • {formatBytes(customer.totalBytes)}
              </dd>
            </div>
            <div className="adm-detail">
              <dt>آخر رفع</dt>
              <dd>{formatDate(customer.lastUploadedAt, true)}</dd>
            </div>
          </dl>

          <div className="adm-segmented" role="group" aria-label="نوع المستند">
            {CATEGORIES.map((item) => {
              const count = item.value ? customer.byCategory[item.value] : customer.documentsCount;
              return (
                <button
                  key={item.value || 'all'}
                  type="button"
                  className={`adm-segmented__item${category === item.value ? ' is-active' : ''}`}
                  aria-pressed={category === item.value}
                  onClick={() => {
                    setCategory(item.value);
                    setPage(1);
                  }}>
                  {item.label} ({n(count)})
                </button>
              );
            })}
          </div>

          {data.items.length === 0 ? (
            <EmptyState
              icon="folder_open"
              title={customer.documentsCount === 0 ? 'لم يرفع هذا العميل أي مستندات بعد' : 'لا توجد مستندات من هذا النوع'}
              text={customer.documentsCount === 0 ? 'ستظهر هنا المستندات التي يرفعها العميل من التطبيق أو الموقع.' : 'اختر نوعاً آخر لعرض باقي المستندات.'}
            />
          ) : (
            <div className={`adm-card adm-card--flush${state.status === 'loading' ? ' is-loading' : ''}`}>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--cards">
                  <thead>
                    <tr>
                      <th scope="col">المستند</th>
                      <th scope="col">المالك</th>
                      <th scope="col">النوع</th>
                      <th scope="col">الحجم</th>
                      <th scope="col">تاريخ الرفع</th>
                      <th scope="col">
                        <span className="adm-sr-only">الإجراءات</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((doc) => (
                      <tr key={doc.id} className={doc.id === highlightId ? 'is-highlighted' : undefined}>
                        <td>
                          <span className="adm-table__name">
                            <Icon name={doc.extension === 'pdf' ? 'picture_as_pdf' : 'image'} size={18} />
                            {doc.name}
                          </span>
                          <div className="adm-muted">
                            <Chip tone={doc.category === 'legal' ? 'navy' : 'orange'}>{doc.categoryLabel}</Chip>
                            {doc.notes ? <span title={doc.notes}> {doc.notes.length > 60 ? `${doc.notes.slice(0, 60)}…` : doc.notes}</span> : null}
                          </div>
                        </td>
                        <td data-label="المالك">
                          <div>
                            {doc.owner.fullName}
                            <div className="adm-muted adm-table__ltr" dir="ltr">
                              {doc.owner.email}
                            </div>
                          </div>
                        </td>
                        <td data-label="النوع" dir="ltr" className="adm-table__ltr">{doc.fileType}</td>
                        <td data-label="الحجم" dir="ltr" className="adm-table__ltr">{formatBytes(doc.size)}</td>
                        <td data-label="تاريخ الرفع">{formatDate(doc.uploadedAt, true)}</td>
                        <td>
                          <div className="adm-row">
                            <Button variant="ghost" icon="visibility" busy={busyId === `${doc.id}:inline`} onClick={() => void open(doc, 'inline')}>
                              معاينة
                            </Button>
                            <Button variant="ghost" icon="download" busy={busyId === `${doc.id}:attachment`} onClick={() => void open(doc, 'attachment')}>
                              تحميل
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.totalPages > 1 ? <Pagination data={data} onPage={setPage} /> : null}
            </div>
          )}
        </div>
      ) : null}
    </Dialog>
  );
}

/**
 * Customer documents: how many customers and documents exist (database counts), every customer
 * with their document count and last upload, search / sort / pagination, and each customer's
 * documents with secure preview and download. Read-only: admins never edit or delete documents.
 */
export default function AdminDocumentsPage() {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [summary, setSummary] = useState({ status: 'loading', data: null, error: null });
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [selected, setSelected] = useState(null);
  const toast = useToast();
  const { error: showError } = toast;

  // Upload notification link: find the document's customer and open their documents.
  const [params, setParams] = useSearchParams();
  const linkedDocument = params.get('document');
  useEffect(() => {
    if (!linkedDocument) return undefined;
    let active = true;
    adminApi
      .documentCustomer(linkedDocument)
      .then(({ customer }) => active && setSelected(customer.email))
      .catch((error) => active && showError(error?.message || 'تعذر فتح مستندات العميل'));
    return () => {
      active = false;
    };
  }, [linkedDocument, showError]);
  const closeCustomer = useCallback(() => {
    setSelected(null);
    if (linkedDocument) setParams({}, { replace: true });
  }, [linkedDocument, setParams]);

  const loadSummary = useCallback(() => {
    setSummary((s) => ({ ...s, status: 'loading', error: null }));
    adminApi
      .documentsSummary()
      .then((data) => setSummary({ status: 'success', data, error: null }))
      .catch((error) => setSummary((s) => ({ status: 'error', data: s.data, error })));
  }, []);

  const load = useCallback(() => {
    const params = { page, limit, sort };
    if (deferredSearch) params.search = deferredSearch;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    let active = true;
    adminApi
      .documentCustomers(params)
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    return () => {
      active = false;
    };
  }, [page, limit, sort, deferredSearch]);

  useEffect(() => {
    const timer = window.setTimeout(loadSummary, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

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

  const refresh = () => {
    loadSummary();
    load();
  };

  const totals = summary.data;
  const data = state.data;
  return (
    <AdminLayout
      title="مستندات العملاء"
      subtitle="العملاء ومستنداتهم المرفوعة من التطبيق والموقع"
      actions={
        <Button variant="ghost" icon="refresh" onClick={refresh} busy={(summary.status === 'loading' && Boolean(totals)) || (state.status === 'loading' && Boolean(data))}>
          تحديث
        </Button>
      }>
      <div className="adm-stack">
        {summary.status === 'loading' && !totals ? <StatsSkeleton label="جارٍ تحميل أرقام المستندات" /> : null}
        {summary.status === 'error' && !totals ? <ErrorState error={summary.error} onRetry={loadSummary} /> : null}
        {totals ? (
          <section className="adm-stats" aria-label="أرقام المستندات">
            <Stat icon="group" label="العملاء المسجلون" value={n(totals.totalCustomers)} note="جميع الحسابات عدا مديري النظام" />
            <Stat icon="folder_shared" label="إجمالي المستندات المرفوعة" value={n(totals.totalDocuments)} note="لكل العملاء" tone="orange" />
            <Stat icon="how_to_reg" label="عملاء رفعوا مستندات" value={n(totals.customersWithDocuments)} />
            <Stat icon="cloud" label="المساحة المستخدمة" value={<span dir="ltr">{formatBytes(totals.totalBytes)}</span>} tone="orange" />
          </section>
        ) : null}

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
              aria-label="ابحث عن عميل"
            />
          </div>
          <SelectInput
            label="الترتيب"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}>
            <option value="newest">الأحدث تسجيلاً</option>
            <option value="name">الاسم</option>
            <option value="documents">الأكثر مستندات</option>
            <option value="lastUpload">آخر رفع</option>
          </SelectInput>
        </div>

        {state.status === 'loading' && !data ? (
          <TableSkeleton label="جارٍ تحميل العملاء" columns={['العميل', 'البريد الإلكتروني', 'الموبايل', 'عدد المستندات', 'آخر رفع', '']} />
        ) : null}
        {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={load} /> : null}
        {data ? (
          data.items.length === 0 ? (
            <EmptyState icon="person_search" title={deferredSearch ? 'لا يوجد عملاء مطابقون' : 'لا يوجد عملاء مسجلون بعد'} text={deferredSearch ? 'غيّر نص البحث.' : undefined} />
          ) : (
            <div className={`adm-card adm-card--flush${state.status === 'loading' ? ' is-loading' : ''}`}>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--cards">
                  <thead>
                    <tr>
                      <th scope="col">العميل</th>
                      <th scope="col">البريد الإلكتروني</th>
                      <th scope="col">الموبايل</th>
                      <th scope="col">عدد المستندات</th>
                      <th scope="col">آخر رفع</th>
                      <th scope="col">
                        <span className="adm-sr-only">المستندات</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((customer) => (
                      <tr key={customer.email} onClick={() => setSelected(customer.email)}>
                        <td>
                          <span className="adm-table__name">
                            {customer.fullName}
                            {!customer.isEmailVerified ? <Chip tone="orange">بانتظار تأكيد البريد</Chip> : null}
                          </span>
                        </td>
                        <td data-label="البريد الإلكتروني" dir="ltr" className="adm-table__ltr">{customer.email}</td>
                        <td data-label="الموبايل" dir="ltr" className="adm-table__ltr">{displayPhone(customer.phone)}</td>
                        <td data-label="عدد المستندات">
                          <Chip tone={customer.documentsCount ? 'navy' : 'muted'} icon="description">
                            {n(customer.documentsCount)}
                          </Chip>
                        </td>
                        <td data-label="آخر رفع">{formatDate(customer.lastUploadedAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="adm-link"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelected(customer.email);
                            }}>
                            المستندات
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                data={data}
                limit={limit}
                onPage={setPage}
                onLimit={(size) => {
                  setLimit(size);
                  setPage(1);
                }}
              />
            </div>
          )
        ) : null}
      </div>
      {/* Remounted per customer: each one opens on the first page of every category. */}
      <CustomerDocumentsDialog key={selected ?? 'none'} email={selected} highlightId={linkedDocument} onClose={closeCustomer} />
      {toast.element}
    </AdminLayout>
  );
}
