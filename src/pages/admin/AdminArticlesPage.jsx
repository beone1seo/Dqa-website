import { useDeferredValue, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useAdminAccess } from '../../features/admin-access/admin-access-store.js';
import { assetUrl } from '../../features/catalog/catalog-utils.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { adminArticlePath, adminArticlePreviewPath, ROUTES } from '../../routes/routeConfig.js';
import { Button, Chip, Dialog, EmptyState, ErrorState, TableSkeleton, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

const STATUS_FILTERS = [
  ['', 'الكل'],
  ['published', 'منشور'],
  ['draft', 'مسودة'],
];

const PRERENDER_NOTES = {
  disabled: 'صفحات المقالات الجاهزة لمحركات البحث تُنشأ مع كل نشر لنسخة الموقع (مجلد الموقع غير متاح للخادم).',
  failed: 'تعذر تحديث صفحات المقالات الجاهزة لمحركات البحث على الموقع.',
};

/**
 * "المقالات": every article (drafts and published), newest change first, with search, status
 * filter and pagination. Each action follows the admin's permissions (the API checks them too).
 */
export default function AdminArticlesPage() {
  const { can } = useAdminAccess();
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query.trim());
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [pending, setPending] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    let active = true;
    adminApi
      .articles({ page, ...(status && { status }), ...(deferredQuery && { q: deferredQuery }) })
      .then((data) => active && setState({ status: 'ready', data, error: null }))
      .catch((error) => active && setState((current) => ({ status: 'error', data: current.data, error })));
    return () => {
      active = false;
    };
  }, [page, status, deferredQuery, reload]);

  const data = state.data;
  const filtered = Boolean(status || deferredQuery);

  const act = async (article, action) => {
    setPending(`${article.id}:${action}`);
    try {
      if (action === 'publish') await adminApi.publishArticle(article.id);
      else if (action === 'unpublish') await adminApi.unpublishArticle(article.id);
      else await adminApi.deleteArticle(article.id);
      toast.success(action === 'publish' ? 'تم نشر المقال' : action === 'unpublish' ? 'تم إلغاء نشر المقال' : 'تم حذف المقال');
      setConfirmDelete(null);
      setReload((value) => value + 1);
    } catch (error) {
      // Publishing an incomplete article: open it, the editor shows what is missing.
      if (action === 'publish' && error?.status === 422) navigate(adminArticlePath(article.id), { state: { publishErrors: error.fieldErrors ?? null } });
      else toast.error(error?.message || 'تعذر تنفيذ الإجراء');
    } finally {
      setPending(null);
    }
  };

  const counts = data?.counts;
  const prerenderNote = data?.prerender && PRERENDER_NOTES[data.prerender.status];

  return (
    <AdminLayout
      title="المقالات"
      subtitle={counts ? `${counts.published.toLocaleString('ar-EG')} منشور · ${counts.draft.toLocaleString('ar-EG')} مسودة` : 'إنشاء المقالات وتحريرها ونشرها وإعدادات SEO لكل مقال'}
      actions={
        can('articles', 'create') ? (
          <Button icon="add" onClick={() => navigate(`${ROUTES.adminArticles}/new`)}>
            مقال جديد
          </Button>
        ) : null
      }>
      <div className="adm-stack">
        {prerenderNote ? (
          <p className="adm-alert" role="status">
            <Icon name="info" size={18} /> {data.prerender.failure?.message || prerenderNote}
          </p>
        ) : null}

        <section className="adm-card adm-filters" aria-label="البحث والفلاتر">
          <TextInput label="بحث بالعنوان أو الرابط" type="search" value={query} onChange={(event) => (setQuery(event.target.value), setPage(1))} placeholder="مثال: الإقرار الضريبي" />
          <div className="adm-segmented" role="group" aria-label="حالة المقال">
            {STATUS_FILTERS.map(([value, label]) => (
              <button
                key={value || 'all'}
                type="button"
                className={`adm-segmented__item${status === value ? ' is-active' : ''}`}
                aria-pressed={status === value}
                onClick={() => (setStatus(value), setPage(1))}>
                {label}
              </button>
            ))}
          </div>
        </section>

        {state.status === 'loading' && !data ? <TableSkeleton label="جارٍ تحميل المقالات" columns={['المقال', 'الحالة', 'تاريخ النشر', 'آخر تعديل', '']} /> : null}
        {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={() => setReload((value) => value + 1)} /> : null}
        {data && data.articles.length === 0 ? (
          <EmptyState
            icon="article"
            title={filtered ? 'لا توجد مقالات مطابقة' : 'لا توجد مقالات بعد'}
            text={filtered ? 'غيّر البحث أو الفلتر.' : can('articles', 'create') ? 'ابدأ بكتابة أول مقال.' : undefined}
          />
        ) : null}
        {data && data.articles.length > 0 ? (
          <div className="adm-card adm-card--flush">
            <div className="adm-table-wrap">
              <table className="adm-table adm-table--cards">
                <thead>
                  <tr>
                    <th scope="col">المقال</th>
                    <th scope="col">الحالة</th>
                    <th scope="col">تاريخ النشر</th>
                    <th scope="col">آخر تعديل</th>
                    <th scope="col">
                      <span className="adm-sr-only">إجراءات</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.articles.map((article) => (
                    <tr key={article.id}>
                      <td>
                        <div className="adm-article-row">
                          {article.coverUrl ? (
                            <img className="adm-article-row__thumb" src={assetUrl(article.coverUrl)} alt={`صورة غلاف مقال «${article.title}»`} width={72} height={45} loading="lazy" />
                          ) : (
                            <span className="adm-article-row__thumb adm-article-row__thumb--empty" aria-hidden="true">
                              <Icon name="image" size={20} />
                            </span>
                          )}
                          <span className="adm-stack--tight">
                            <Link title={`تحرير مقال «${article.title}»`} to={adminArticlePath(article.id)} className="adm-article-row__title">
                              {article.title}
                            </Link>
                            {article.path ? (
                              <span className="adm-muted adm-table__ltr" dir="ltr">
                                {article.path}
                              </span>
                            ) : (
                              <span className="adm-muted">بدون رابط بعد</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td data-label="الحالة">
                        <Chip tone={article.status === 'published' ? 'success' : 'neutral'} icon={article.status === 'published' ? 'public' : 'edit_note'}>
                          {article.status === 'published' ? 'منشور' : 'مسودة'}
                        </Chip>
                      </td>
                      <td data-label="تاريخ النشر">{article.publishedAt ? formatDate(article.publishedAt) : '—'}</td>
                      <td data-label="آخر تعديل">{formatDate(article.updatedAt, true)}</td>
                      <td>
                        <div className="adm-row adm-row--wrap">
                          <Button variant="ghost" icon="edit" onClick={() => navigate(adminArticlePath(article.id))}>
                            {can('articles', 'edit') ? 'تعديل' : 'عرض'}
                          </Button>
                          <Button variant="ghost" icon="visibility" onClick={() => navigate(adminArticlePreviewPath(article.id))}>
                            معاينة
                          </Button>
                          {can('articles', 'publish') ? (
                            article.status === 'published' ? (
                              <Button variant="ghost" icon="unpublished" busy={pending === `${article.id}:unpublish`} onClick={() => act(article, 'unpublish')}>
                                إلغاء النشر
                              </Button>
                            ) : (
                              <Button variant="secondary" icon="publish" busy={pending === `${article.id}:publish`} onClick={() => act(article, 'publish')}>
                                نشر
                              </Button>
                            )
                          ) : null}
                          {can('articles', 'delete') ? (
                            <Button variant="danger" icon="delete" onClick={() => setConfirmDelete(article)}>
                              حذف
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.pagination.pages > 1 ? (
              <div className="adm-pagination">
                <span className="adm-muted">
                  صفحة {data.pagination.page.toLocaleString('ar-EG')} من {data.pagination.pages.toLocaleString('ar-EG')}
                </span>
                <div className="adm-row">
                  <Button variant="ghost" icon="chevron_left" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.pagination.page <= 1}>
                    السابق
                  </Button>
                  <Button variant="ghost" onClick={() => setPage((p) => Math.min(data.pagination.pages, p + 1))} disabled={data.pagination.page >= data.pagination.pages}>
                    التالي
                    <Icon name="chevron_right" size={18} />
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <Dialog
        open={Boolean(confirmDelete)}
        title="حذف المقال"
        description={confirmDelete ? `سيتم حذف «${confirmDelete.title}» نهائياً${confirmDelete.status === 'published' ? ' وإزالته من الموقع' : ''}. الصور غير المستخدمة في محتوى آخر تُحذف أيضاً.` : ''}
        onClose={() => setConfirmDelete(null)}
        busy={Boolean(pending)}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)} disabled={Boolean(pending)}>
              إلغاء
            </Button>
            <Button variant="danger" icon="delete" busy={pending === `${confirmDelete?.id}:delete`} onClick={() => act(confirmDelete, 'delete')}>
              حذف المقال
            </Button>
          </>
        }
      />
      {toast.element}
    </AdminLayout>
  );
}
