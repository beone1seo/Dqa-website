import { useCallback, useEffect, useRef, useState } from 'react';

import { documentsApi } from '../../api/documents/index.js';
import { isApiClientError } from '../../api/index.js';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { SearchInput } from '../../components/ui/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { AccountTabs, ActionLink, Modal, Toast } from './DocumentsBits.jsx';
import { DOCUMENT_CATEGORIES, categoryLabel, downloadName, fileVisual, formatBytes, formatDate } from './documentFormat.js';
import { useMyDocuments } from './useMyDocuments.js';

const TOAST_MS = 3500;

/** Saves a Blob under the given name (no public URL: the object URL lives only in this tab). */
function saveBlob(blob, name, type) {
  const url = URL.createObjectURL(new Blob([blob], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * My Documents (/documents, signed-in customers). Design: dqa_web_my_documents_desktop.html, empty
 * state: م1.png. Everything comes from the customer's own documents API: summary metrics,
 * category filters with counts, server-side name search, secure preview / download (Blob read
 * with the session), and deletion with confirmation. Documents attached to a review request are
 * locked by the backend; the page explains why instead of offering to delete them.
 */
export default function MyDocumentsPage() {
  const docs = useMyDocuments();
  const { list, summary } = docs;

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const showToast = useCallback((text, tone = 'success') => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), TOAST_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const [preview, setPreview] = useState(null); // document being previewed
  const [toDelete, setToDelete] = useState(null); // { doc, deleting, error }
  const [downloading, setDownloading] = useState(null);

  const download = async (doc) => {
    if (downloading) return;
    setDownloading(doc.id);
    try {
      saveBlob(await documentsApi.file(doc.id, 'attachment'), downloadName(doc), doc.mimeType);
    } catch (error) {
      showToast(error?.message || 'تعذر تحميل المستند، حاول مرة أخرى', 'error');
    } finally {
      setDownloading(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete || toDelete.deleting) return;
    const { doc } = toDelete;
    setToDelete((s) => ({ ...s, deleting: true, error: null }));
    try {
      await documentsApi.remove(doc.id);
      setToDelete(null);
      docs.removeLocally(doc.id);
      showToast(`تم حذف المستند "${doc.name}"`);
    } catch (error) {
      const locked = isApiClientError(error) && error.code === 'DOCUMENT_LOCKED';
      const missing = isApiClientError(error) && error.status === 404;
      setToDelete((s) => ({ ...s, deleting: false, error: error?.message || 'تعذر حذف المستند، حاول مرة أخرى', locked }));
      // The list was out of date (attached elsewhere meanwhile, or already gone): reload it.
      if (locked || missing) docs.refresh();
    }
  };

  const total = summary.data?.total ?? 0;
  const countOf = (value) => (value === 'all' ? total : (summary.data?.byCategory?.[value] ?? 0));
  const firstLoad = list.status === 'loading' && list.items.length === 0;
  const noDocumentsAtAll = summary.status !== 'loading' && summary.data && total === 0;
  const filtered = docs.category !== 'all' || docs.query;

  return (
    <SiteLayout>
      <div className="mydocs" id="my-documents">
        <AccountTabs end={<ActionLink to={ROUTES.addDocument} icon="add_circle" title="رفع مستند جديد إلى حسابك">إضافة مستند جديد</ActionLink>} />

        {noDocumentsAtAll ? (
          <EmptyLibrary />
        ) : (
          <>
            <section className="mydocs-intro" aria-label="ملخص المستندات">
              <div className="mydocs-card mydocs-intro__text">
                <div className="mydocs-intro__title-row">
                  <h1 className="mydocs-title">مستنداتي</h1>
                  <span className="mydocs-badge">مؤمّن ومشفّر</span>
                </div>
                <p className="mydocs-muted">احتفظ بمستندات شركتك وملفاتك الضريبية والقانونية في مكان واحد للوصول السريع ومشاركتها مع فريق دقة.</p>
              </div>
              <Metric dark label="إجمالي المستندات" icon="folder_managed" value={summary.data ? String(total) : null} />
              <Metric label="المساحة المستخدمة" icon="cloud_done" value={summary.data ? formatBytes(summary.data.totalBytes ?? 0) : null} />
            </section>
            {summary.status === 'error' && !summary.data ? (
              <p className="mydocs-alert" role="alert">
                <Icon name="error" size={18} />
                <span>{summary.error?.message || 'تعذر تحميل ملخص المستندات'}</span>
                <button type="button" className="mydocs-link" onClick={docs.refresh}>إعادة المحاولة</button>
              </p>
            ) : null}

            <section className="mydocs-card mydocs-library" aria-label="قائمة المستندات">
              <div className="mydocs-library__bar">
                <div className="mydocs-filters" role="group" aria-label="تصنيف المستندات">
                  {[{ value: 'all', label: 'الكل' }, ...DOCUMENT_CATEGORIES].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      className={`mydocs-chip${docs.category === item.value ? ' is-active' : ''}`}
                      aria-pressed={docs.category === item.value}
                      onClick={() => docs.setCategory(item.value)}>
                      {item.label}
                      {summary.data ? ` (${countOf(item.value)})` : ''}
                    </button>
                  ))}
                </div>
                <div className="mydocs-search">
                  <SearchInput aria-label="ابحث في مستنداتك" placeholder="ابحث باسم المستند..." value={docs.search} onChange={(event) => docs.setSearch(event.target.value)} maxLength={80} />
                </div>
              </div>

              {firstLoad ? (
                <SkeletonGroup label="جارٍ تحميل المستندات" className="mydocs-grid">
                  {Array.from({ length: 6 }, (_, index) => (
                    <div key={index} className="mydocs-doc mydocs-doc--skeleton">
                      <Skeleton width={44} height={44} radius={12} />
                      <span className="mydocs-doc__info">
                        <SkeletonText lineHeight={24} width="70%" />
                        <SkeletonText lineHeight={18} width="50%" />
                      </span>
                    </div>
                  ))}
                </SkeletonGroup>
              ) : list.status === 'error' && list.items.length === 0 ? (
                <div className="mydocs-state" role="alert">
                  <Icon name="cloud_off" size={36} className="mydocs-state__icon" />
                  <p className="mydocs-state__title">تعذر تحميل مستنداتك</p>
                  <p className="mydocs-muted">{list.error?.message || 'حدث خطأ غير متوقع، حاول مرة أخرى'}</p>
                  <button type="button" className="mydocs-btn mydocs-btn--outline" onClick={docs.refresh}>
                    <Icon name="refresh" size={20} />
                    <span>إعادة المحاولة</span>
                  </button>
                </div>
              ) : list.items.length === 0 ? (
                <div className="mydocs-state" role="status">
                  <Icon name="search_off" size={36} className="mydocs-state__icon" />
                  <p className="mydocs-state__title">{filtered ? 'لا توجد مستندات مطابقة' : 'لا توجد مستندات'}</p>
                  <p className="mydocs-muted">{docs.query ? 'جرّب اسماً آخر أو امسح البحث.' : 'لا توجد مستندات في هذا التصنيف بعد.'}</p>
                </div>
              ) : (
                <>
                  <div className={`mydocs-grid${list.status === 'refreshing' ? ' is-refreshing' : ''}`} aria-busy={list.status === 'refreshing' || undefined}>
                    {list.items.map((doc) => (
                      <DocumentCard
                        key={doc.id}
                        doc={doc}
                        downloading={downloading === doc.id}
                        onPreview={() => setPreview(doc)}
                        onDownload={() => void download(doc)}
                        onDelete={() => setToDelete({ doc, deleting: false, error: null, locked: doc.locked })}
                      />
                    ))}
                  </div>
                  {list.error ? (
                    <p className="mydocs-alert" role="alert">
                      <Icon name="error" size={18} />
                      <span>{list.error.message || 'تعذر تحميل المزيد'}</span>
                    </p>
                  ) : null}
                  {docs.hasMore ? (
                    <button type="button" className="mydocs-btn mydocs-btn--outline mydocs-more" onClick={() => void docs.loadMore()} disabled={docs.loadingMore}>
                      {docs.loadingMore ? <span className="dqa-spinner" aria-label="جارٍ التحميل" /> : <Icon name="expand_more" size={20} />}
                      <span>عرض المزيد</span>
                    </button>
                  ) : null}
                </>
              )}
            </section>
          </>
        )}
      </div>

      <PreviewDialog doc={preview} onClose={() => setPreview(null)} onDownload={download} downloading={Boolean(preview && downloading === preview.id)} />
      <DeleteDialog state={toDelete} onCancel={() => setToDelete(null)} onConfirm={() => void confirmDelete()} />
      <Toast toast={toast} />
    </SiteLayout>
  );
}

function Metric({ label, icon, value, dark = false }) {
  return (
    <div className={`mydocs-metric${dark ? ' mydocs-metric--dark' : ''}`}>
      <div className="mydocs-metric__text">
        <span className="mydocs-metric__label">{label}</span>
        {value === null ? <Skeleton width={72} height={30} radius={8} /> : <span className="mydocs-metric__value">{value}</span>}
      </div>
      <span className="mydocs-metric__icon">
        <Icon name={icon} size={24} />
      </span>
    </div>
  );
}

/** Empty library (design م1.png): navy banner with the count, then the first-document call to action. */
function EmptyLibrary() {
  return (
    <>
      <section className="mydocs-banner" aria-label="ملخص المستندات">
        <span className="mydocs-banner__icon">
          <Icon name="folder_open" size={26} />
        </span>
        <div>
          <p className="mydocs-banner__count">
            <strong>0</strong> مستند محفوظ
          </p>
          <p className="mydocs-banner__text">مساحتك الخاصة جاهزة لحفظ ملفاتك</p>
        </div>
      </section>
      <section className="mydocs-card mydocs-empty">
        <span className="mydocs-empty__icon">
          <Icon name="note_add" size={34} />
        </span>
        <h1 className="mydocs-empty__title">لسه مفيش مستندات</h1>
        <p className="mydocs-muted">ابدأ بإضافة مستنداتك (مثل البطاقة الضريبية، السجل التجاري، وعقد التأسيس) علشان تقدر ترجع لها بسهولة في أي وقت.</p>
        <ActionLink to={ROUTES.addDocument} icon="add_circle" title="رفع أول مستند إلى حسابك في دقة">إضافة أول مستند</ActionLink>
      </section>
    </>
  );
}

function DocumentCard({ doc, downloading, onPreview, onDownload, onDelete }) {
  const visual = fileVisual(doc);
  // A request under active review locks deletion; otherwise show the latest request it belongs to.
  const request = doc.requests?.find((r) => r.locksDeletion) ?? doc.requests?.[0];
  return (
    <article className="mydocs-doc">
      <div className="mydocs-doc__main">
        <span className={`mydocs-doc__icon mydocs-doc__icon--${visual.tone}`}>
          <Icon name={visual.icon} size={24} />
        </span>
        <div className="mydocs-doc__info">
          <h2 className="mydocs-doc__title" title={doc.name}>{doc.name}</h2>
          <div className="mydocs-doc__meta">
            <span className="mydocs-tag">{doc.categoryLabel || categoryLabel(doc.category)}</span>
            <span className="mydocs-doc__size">{`${doc.fileType} • ${formatBytes(doc.size)}`}</span>
          </div>
          <p className="mydocs-doc__date">
            <Icon name="calendar_today" size={12} />
            <span>{formatDate(doc.uploadedAt)}</span>
          </p>
          {request ? (
            <p className={`mydocs-doc__lock${doc.locked ? '' : ' is-free'}`}>
              <Icon name={doc.locked ? 'lock' : 'link'} size={12} />
              <span>{doc.locked ? `قيد المراجعة في الطلب ${request.number}` : `مرفق بطلب ${request.number} · ${request.statusLabel}`}</span>
            </p>
          ) : null}
        </div>
      </div>
      <div className="mydocs-doc__actions">
        <button type="button" className="mydocs-icon-btn" aria-label={`عرض ${doc.name}`} title="عرض" onClick={onPreview}>
          <Icon name="visibility" size={18} />
        </button>
        <button type="button" className="mydocs-icon-btn" aria-label={`تحميل ${doc.name}`} title="تحميل" onClick={onDownload} disabled={downloading} aria-busy={downloading || undefined}>
          {downloading ? <span className="dqa-spinner mydocs-icon-btn__spinner" aria-hidden="true" /> : <Icon name="download" size={18} />}
        </button>
        <button
          type="button"
          className={`mydocs-icon-btn mydocs-icon-btn--danger${doc.locked ? ' is-locked' : ''}`}
          aria-label={doc.locked ? `${doc.name}: لا يمكن حذفه أثناء المراجعة` : `حذف ${doc.name}`}
          title={doc.locked ? 'لا يمكن حذفه أثناء مرحلة المراجعة' : 'حذف'}
          onClick={onDelete}>
          <Icon name={doc.locked ? 'lock' : 'delete'} size={18} />
        </button>
      </div>
    </article>
  );
}

/** Preview (design's preview modal) with the real file, read as a Blob with the session. */
function PreviewDialog({ doc, onClose, onDownload, downloading }) {
  const [file, setFile] = useState({ status: 'idle', url: null, error: null });

  useEffect(() => {
    if (!doc) return undefined;
    let active = true;
    let url = null;
    const timer = window.setTimeout(() => {
      setFile({ status: 'loading', url: null, error: null });
      documentsApi
        .file(doc.id, 'inline')
        .then((blob) => {
          if (!active) return;
          url = URL.createObjectURL(new Blob([blob], { type: doc.mimeType }));
          setFile({ status: 'ready', url, error: null });
        })
        .catch((error) => active && setFile({ status: 'error', url: null, error }));
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc]);

  return (
    <Modal open={Boolean(doc)} onClose={onClose} labelledBy="mydocs-preview-title" wide>
      {doc ? (
        <>
          <div className="mydocs-modal__head">
            <h2 id="mydocs-preview-title" className="mydocs-modal__title">{doc.name}</h2>
            <button type="button" className="mydocs-close" aria-label="إغلاق المعاينة" onClick={onClose}>
              <Icon name="close" size={18} />
            </button>
          </div>
          <div className="mydocs-preview">
            {file.status === 'ready' ? (
              doc.extension === 'pdf' ? (
                <iframe className="mydocs-preview__frame" src={file.url} title={`معاينة ${doc.name}`} />
              ) : (
                <img className="mydocs-preview__image" src={file.url} alt={doc.name} />
              )
            ) : file.status === 'error' ? (
              <div className="mydocs-preview__state" role="alert">
                <Icon name="error" size={40} />
                <p>{file.error?.message || 'تعذر عرض المستند'}</p>
              </div>
            ) : (
              <div className="mydocs-preview__state" role="status">
                <span className="dqa-spinner" aria-hidden="true" />
                <p>جارٍ تحميل المعاينة...</p>
              </div>
            )}
          </div>
          <div className="mydocs-preview__meta">
            <p className="mydocs-preview__line">{`${doc.categoryLabel || categoryLabel(doc.category)} • ${doc.fileType} • ${formatBytes(doc.size)}`}</p>
            <p className="mydocs-muted">{`تاريخ الرفع: ${formatDate(doc.uploadedAt)}`}</p>
            {doc.notes ? <p className="mydocs-preview__notes">{doc.notes}</p> : null}
          </div>
          <div className="mydocs-modal__actions">
            <button type="button" className="mydocs-btn mydocs-btn--outline" onClick={onClose}>إغلاق</button>
            <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => void onDownload(doc)} disabled={downloading}>
              {downloading ? <span className="dqa-spinner" aria-label="جارٍ التحميل" /> : <Icon name="download" size={20} />}
              <span>تحميل الملف</span>
            </button>
          </div>
        </>
      ) : null}
    </Modal>
  );
}

/**
 * Delete confirmation. Names the document; Cancel never calls the API. A document locked by a request
 * under active review gets an explanation instead of a delete button; one attached only to requests
 * outside that stage can be deleted (the request keeps its name in its history).
 */
function DeleteDialog({ state, onCancel, onConfirm }) {
  const doc = state?.doc;
  const locked = Boolean(state?.locked);
  const requests = doc?.requests ?? [];
  const lockingNumbers = requests.filter((r) => r.locksDeletion).map((r) => r.number);
  const otherNumbers = requests.filter((r) => !r.locksDeletion).map((r) => r.number);
  return (
    <Modal open={Boolean(state)} onClose={onCancel} labelledBy="mydocs-delete-title" busy={Boolean(state?.deleting)}>
      {doc ? (
        <>
          <div className="mydocs-confirm">
            <span className={`mydocs-confirm__icon${locked ? ' is-locked' : ''}`}>
              <Icon name={locked ? 'lock' : 'delete'} size={28} />
            </span>
            <h2 id="mydocs-delete-title" className="mydocs-modal__title">{locked ? 'لا يمكن حذف هذا المستند' : 'حذف المستند؟'}</h2>
            <p className="mydocs-confirm__doc">
              <Icon name={fileVisual(doc).icon} size={18} />
              <span>{doc.name}</span>
            </p>
            {locked ? (
              <p className="mydocs-muted">
                {state.error ||
                  (lockingNumbers.length
                    ? `هذا المستند قيد المراجعة الآن ضمن الطلب ${lockingNumbers.join('، ')}، لذلك لا يمكن حذفه حالياً. يمكنك حذفه بعد انتهاء مرحلة المراجعة.`
                    : 'هذا المستند قيد المراجعة الآن، لذلك لا يمكن حذفه حالياً. يمكنك حذفه بعد انتهاء مرحلة المراجعة.')}
              </p>
            ) : (
              <>
                <p className="mydocs-muted">سيتم حذف المستند وملفه نهائياً من حسابك ولا يمكن التراجع عن ذلك.</p>
                {otherNumbers.length ? (
                  <p className="mydocs-muted">{`المستند مرفق بالطلب ${otherNumbers.join('، ')}؛ سيبقى اسمه في سجل الطلب فقط.`}</p>
                ) : null}
              </>
            )}
            {state.error && !locked ? (
              <p className="mydocs-alert" role="alert">
                <Icon name="error" size={18} />
                <span>{state.error}</span>
              </p>
            ) : null}
          </div>
          <div className="mydocs-modal__actions">
            {locked ? (
              <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={onCancel}>حسناً</button>
            ) : (
              <>
                <button type="button" className="mydocs-btn mydocs-btn--outline" onClick={onCancel} disabled={state.deleting}>إلغاء</button>
                <button type="button" className="mydocs-btn mydocs-btn--danger" onClick={onConfirm} disabled={state.deleting} aria-busy={state.deleting || undefined}>
                  {state.deleting ? <span className="dqa-spinner" aria-label="جارٍ الحذف" /> : <Icon name="delete" size={20} />}
                  <span>{state.deleting ? 'جارٍ الحذف...' : 'تأكيد الحذف'}</span>
                </button>
              </>
            )}
          </div>
        </>
      ) : null}
    </Modal>
  );
}
