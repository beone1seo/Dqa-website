import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useAdminAccess } from '../../features/admin-access/admin-access-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { adminArticlePath, adminArticlePreviewPath, articlePath, ROUTES } from '../../routes/routeConfig.js';
import { ArticleImagePicker } from './components/article-editor/ArticleImagePicker.jsx';
import { BlocksEditor } from './components/article-editor/BlocksEditor.jsx';
import { bodyFromForm, EMPTY_FORM, formFromArticle, LIMITS, suggestSlug } from './components/article-editor/article-editor-utils.js';
import { Button, Chip, DetailsSkeleton, ErrorState, Switch, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

const TABS = [
  { id: 'content', label: 'المحتوى', icon: 'article' },
  { id: 'seo', label: 'إعدادات SEO', icon: 'travel_explore' },
];

const SITE_ORIGIN = typeof window === 'undefined' ? '' : window.location.origin;

/** Fields shown on the SEO tab (a server error there switches to it). */
const isSeoField = (key) => key === 'slug' || key.startsWith('seo.');

const counter = (value, max, recommended) => `${value.length.toLocaleString('ar-EG')} / ${max.toLocaleString('ar-EG')}${recommended ? ` · المقترح ${recommended}` : ''}`;

/**
 * Create / edit one article ("المقالات" in the Dashboard): title, H1, short description, cover and
 * the content elements on the first tab; the address (slug) and every SEO setting on the second.
 * Saving keeps the status (a new article is a draft); publishing needs a complete article, and the
 * API names what is missing. The preview shows the saved article exactly as the website shows it.
 */
export default function AdminArticleEditorPage() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { can } = useAdminAccess();
  const canSave = isNew ? can('articles', 'create') : can('articles', 'edit');
  const canPublish = can('articles', 'publish');

  const [load, setLoad] = useState(() => (isNew ? { status: 'ready', article: null, error: null } : { status: 'loading', article: null, error: null }));
  const [form, setForm] = useState(EMPTY_FORM);
  const [saved, setSaved] = useState(() => JSON.stringify(bodyFromForm(EMPTY_FORM)));
  const [errors, setErrors] = useState(() => location.state?.publishErrors ?? {});
  const [tab, setTab] = useState('content');
  const [busy, setBusy] = useState(null);
  const [retry, setRetry] = useState(0);
  const [linkTargets, setLinkTargets] = useState({ status: 'loading', data: null });

  // The article (or the copy handed over right after it was created).
  useEffect(() => {
    if (isNew) return undefined;
    const handed = location.state?.article;
    let active = true;
    const apply = (article) => {
      const next = formFromArticle(article);
      setForm(next);
      setSaved(JSON.stringify(bodyFromForm(next)));
      setLoad({ status: 'ready', article, error: null });
    };
    if (handed?.id === id) {
      queueMicrotask(() => active && apply(handed));
    } else {
      adminApi
        .article(id)
        .then(({ article }) => active && apply(article))
        .catch((error) => active && setLoad({ status: 'error', article: null, error }));
    }
    return () => {
      active = false;
    };
    // location.state is read once per article.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew, retry]);

  useEffect(() => {
    let active = true;
    adminApi
      .articleLinkTargets()
      .then(({ targets }) => active && setLinkTargets({ status: 'ready', data: targets }))
      .catch(() => active && setLinkTargets({ status: 'error', data: null }));
    return () => {
      active = false;
    };
  }, []);

  const body = useMemo(() => bodyFromForm(form), [form]);
  const dirty = JSON.stringify(body) !== saved;

  // Leaving the page (reload, close) with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const setSeo = (field) => (event) => setForm((current) => ({ ...current, seo: { ...current.seo, [field]: event.target.value } }));

  const showErrors = (fieldErrors) => {
    setErrors(fieldErrors);
    const keys = Object.keys(fieldErrors);
    if (keys.length && keys.every(isSeoField)) setTab('seo');
    else if (keys.length) setTab('content');
  };

  /** Saves the form; returns the saved article (or null when it failed). */
  const save = async ({ quiet = false } = {}) => {
    try {
      const { article } = isNew ? await adminApi.createArticle(body) : await adminApi.saveArticle(id, body);
      const next = formFromArticle(article);
      setForm(next);
      setSaved(JSON.stringify(bodyFromForm(next)));
      setLoad({ status: 'ready', article, error: null });
      setErrors({});
      if (!quiet) toast.success(isNew ? 'تم حفظ المقال كمسودة' : 'تم حفظ المقال');
      if (isNew) navigate(adminArticlePath(article.id), { replace: true, state: { article } });
      return article;
    } catch (error) {
      showErrors(error?.fieldErrors ?? {});
      toast.error(error?.message || 'تعذر حفظ المقال');
      return null;
    }
  };

  const run = async (action) => {
    setBusy(action);
    try {
      if (action === 'save') return void (await save());
      const article = dirty || isNew ? await save({ quiet: true }) : load.article;
      if (!article) return;
      if (action === 'preview') {
        // Same tab (a tab opened after the save would be stopped by popup blockers); nothing is unsaved now.
        navigate(adminArticlePreviewPath(article.id));
        return;
      }
      const result = action === 'publish' ? await adminApi.publishArticle(article.id) : await adminApi.unpublishArticle(article.id);
      setLoad({ status: 'ready', article: result.article, error: null });
      setErrors({});
      toast.success(action === 'publish' ? 'تم نشر المقال' : 'تم إلغاء نشر المقال، أصبح مسودة');
    } catch (error) {
      showErrors(error?.fieldErrors ?? {});
      toast.error(error?.message || 'تعذر تنفيذ الإجراء');
    } finally {
      setBusy(null);
    }
  };

  const article = load.article;
  const published = article?.status === 'published';
  const seoErrors = Object.keys(errors).filter(isSeoField).length;
  const contentErrors = Object.keys(errors).length - seoErrors;
  const slugPreview = form.slug.trim().toLowerCase();
  const metaTitle = form.seo.metaTitle || (form.title ? `${form.title} | دقة للحلول المالية والمراجعة` : '');
  const metaDescription = form.seo.metaDescription || form.excerpt;

  const actions = (
    <div className="adm-row adm-row--wrap">
      <Button variant="ghost" icon="arrow_forward" onClick={() => navigate(ROUTES.adminArticles)}>
        كل المقالات
      </Button>
      <Button variant="secondary" icon="visibility" busy={busy === 'preview'} disabled={Boolean(busy) || (!canSave && (isNew || dirty))} onClick={() => run('preview')}>
        معاينة
      </Button>
      {canSave ? (
        <Button variant={published ? 'primary' : 'secondary'} icon="save" busy={busy === 'save'} disabled={Boolean(busy) || (!dirty && !isNew)} onClick={() => run('save')}>
          {published ? 'حفظ التعديلات' : 'حفظ كمسودة'}
        </Button>
      ) : null}
      {canPublish && !isNew && published ? (
        <Button variant="ghost" icon="unpublished" busy={busy === 'unpublish'} disabled={Boolean(busy)} onClick={() => run('unpublish')}>
          إلغاء النشر
        </Button>
      ) : null}
      {canPublish && !published && (canSave || !dirty) ? (
        <Button icon="publish" busy={busy === 'publish'} disabled={Boolean(busy) || (isNew && !canSave)} onClick={() => run('publish')}>
          {dirty || isNew ? 'حفظ ونشر' : 'نشر'}
        </Button>
      ) : null}
    </div>
  );

  if (load.status !== 'ready') {
    return (
      <AdminLayout title="تعديل المقال" actions={null}>
        {load.status === 'loading' ? <DetailsSkeleton label="جارٍ تحميل المقال" /> : null}
        {load.status === 'error' ? (
          load.error?.status === 404 || load.error?.status === 422 ? (
            <div className="adm-card adm-stack">
              <p>هذا المقال غير موجود، ربما تم حذفه.</p>
              <Link title="قائمة كل المقالات في لوحة التحكم" to={ROUTES.adminArticles}>العودة إلى المقالات</Link>
            </div>
          ) : (
            <ErrorState error={load.error} onRetry={() => setRetry((value) => value + 1)} />
          )
        ) : null}
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={isNew ? 'مقال جديد' : form.title || 'تعديل المقال'} subtitle={isNew ? 'يُحفظ المقال الجديد كمسودة، ثم يمكنك نشره' : undefined} actions={actions}>
      <div className="adm-stack">
        <section className="adm-card adm-article-status" aria-label="حالة المقال">
          <Chip tone={published ? 'success' : 'neutral'} icon={published ? 'public' : 'edit_note'}>
            {isNew ? 'مقال جديد' : published ? 'منشور' : 'مسودة'}
          </Chip>
          {article?.publishedAt ? <span className="adm-muted">تاريخ النشر: {formatDate(article.publishedAt, true)}</span> : null}
          {article ? <span className="adm-muted">آخر حفظ: {formatDate(article.updatedAt, true)}</span> : null}
          {published && article.path ? (
            <a title="فتح المقال المنشور على الموقع في نافذة جديدة" href={article.path} target="_blank" rel="noreferrer" className="adm-link">
              <Icon name="open_in_new" size={16} /> عرض على الموقع
            </a>
          ) : null}
          {dirty ? <span className="adm-article-status__dirty">تغييرات غير محفوظة</span> : null}
          {!canSave ? <span className="adm-muted">لديك صلاحية العرض فقط.</span> : null}
        </section>

        {Object.keys(errors).length ? (
          <p className="adm-alert" role="alert">
            <Icon name="error" size={18} /> راجع الحقول المميزة باللون الأحمر{seoErrors && contentErrors ? ' في تبويبي المحتوى وإعدادات SEO' : ''}.
          </p>
        ) : null}

        <div className="adm-tabs" role="tablist" aria-label="أقسام المقال">
          {TABS.map((t) => {
            const count = t.id === 'seo' ? seoErrors : contentErrors;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`article-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`article-panel-${t.id}`}
                className={`adm-tabs__tab${tab === t.id ? ' is-active' : ''}`}
                onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={18} />
                {t.label}
                {count ? <span className="adm-tabs__badge">{count.toLocaleString('ar-EG')}</span> : null}
              </button>
            );
          })}
        </div>

        <fieldset className="adm-article-fieldset" disabled={!canSave}>
          {tab === 'content' ? (
            <div role="tabpanel" id="article-panel-content" aria-labelledby="article-tab-content" className="adm-stack">
              <section className="adm-card adm-form">
                <TextInput label="عنوان المقال" required value={form.title} maxLength={LIMITS.title} onChange={set('title')} error={errors.title} hint="يظهر في بطاقة المقال وقائمة المقالات." />
                <TextInput
                  label="العنوان الرئيسي H1"
                  value={form.h1}
                  maxLength={LIMITS.h1}
                  onChange={set('h1')}
                  error={errors.h1}
                  placeholder={form.title}
                  hint="العنوان الظاهر أعلى صفحة المقال (H1 واحد لكل صفحة). اتركه فارغاً لاستخدام عنوان المقال."
                />
                <TextInput
                  label="الوصف المختصر"
                  multiline
                  rows={3}
                  value={form.excerpt}
                  maxLength={LIMITS.excerpt}
                  onChange={set('excerpt')}
                  error={errors.excerpt}
                  hint={`يظهر في بطاقة المقال وأسفل العنوان، ويُستخدم كوصف لمحركات البحث إن لم تكتب Meta Description. ${counter(form.excerpt, LIMITS.excerpt)}`}
                />
              </section>

              <section className="adm-card adm-stack" aria-labelledby="article-cover-title">
                <h2 id="article-cover-title" className="adm-card__title">
                  صورة الغلاف
                </h2>
                <ArticleImagePicker label="صورة الغلاف" value={form.cover} onChange={(cover) => setForm((current) => ({ ...current, cover }))} error={errors.cover} />
                {form.cover ? (
                  <TextInput label="النص البديل لصورة الغلاف (Alt)" value={form.coverAlt} maxLength={LIMITS.alt} onChange={set('coverAlt')} placeholder={form.title} error={errors['cover.alt']} />
                ) : null}
              </section>

              <section className="adm-card adm-stack" aria-labelledby="article-content-title">
                <h2 id="article-content-title" className="adm-card__title">
                  محتوى المقال
                </h2>
                {errors.content ? <p className="adm-field__error">{errors.content}</p> : null}
                <BlocksEditor blocks={form.content} onChange={(content) => setForm((current) => ({ ...current, content }))} errors={errors} linkTargets={linkTargets} readOnly={!canSave} />
              </section>
            </div>
          ) : (
            <div role="tabpanel" id="article-panel-seo" aria-labelledby="article-tab-seo" className="adm-stack">
              <section className="adm-card adm-form">
                <TextInput
                  label="رابط المقال (Slug)"
                  dir="ltr"
                  value={form.slug}
                  maxLength={80}
                  onChange={set('slug')}
                  error={errors.slug}
                  placeholder="tax-return-guide"
                  hint={`حروف إنجليزية صغيرة وأرقام وشرطات. الرابط: ${SITE_ORIGIN}/articles/${slugPreview || '…'}${article?.publishedAt && article.slug ? ' — عند تغييره يظل الرابط القديم يعمل ويحوّل إلى الجديد (301).' : ''}`}
                />
                {!form.slug && suggestSlug(form.title) ? (
                  <div>
                    <Button variant="ghost" icon="auto_fix_high" onClick={() => setForm((current) => ({ ...current, slug: suggestSlug(current.title) }))}>
                      إنشاء الرابط من العنوان
                    </Button>
                  </div>
                ) : null}
                <TextInput label="Meta Title" value={form.seo.metaTitle} maxLength={LIMITS.metaTitle} onChange={setSeo('metaTitle')} error={errors['seo.metaTitle']} placeholder={metaTitle} hint={`عنوان الصفحة في نتائج البحث، يُستخدم كما هو. فارغ: «عنوان المقال | دقة…». ${counter(form.seo.metaTitle, LIMITS.metaTitle, '50–60')}`} />
                <TextInput
                  label="Meta Description"
                  multiline
                  rows={3}
                  value={form.seo.metaDescription}
                  maxLength={LIMITS.metaDescription}
                  onChange={setSeo('metaDescription')}
                  error={errors['seo.metaDescription']}
                  placeholder={form.excerpt}
                  hint={`فارغ: يُستخدم الوصف المختصر. ${counter(form.seo.metaDescription, LIMITS.metaDescription, '150–160')}`}
                />
                <TextInput label="Meta Keywords" value={form.seo.keywords} maxLength={LIMITS.keywords} onChange={setSeo('keywords')} error={errors['seo.keywords']} placeholder="ضرائب, إقرار ضريبي, شركات" hint="كلمات مفصولة بفواصل." />
                <TextInput
                  label="الرابط الأساسي (Canonical URL)"
                  dir="ltr"
                  value={form.seo.canonicalUrl}
                  maxLength={500}
                  onChange={setSeo('canonicalUrl')}
                  error={errors['seo.canonicalUrl']}
                  placeholder={slugPreview ? `${SITE_ORIGIN}${articlePath(slugPreview)}` : ''}
                  hint="فارغ: رابط المقال نفسه (المقترح). اكتب رابطاً آخر فقط إن كان المحتوى منشوراً أصلاً في صفحة أخرى."
                />
                <Switch
                  checked={form.seo.index}
                  onChange={(index) => setForm((current) => ({ ...current, seo: { ...current.seo, index } }))}
                  label="السماح لمحركات البحث بأرشفة المقال"
                  description="عند الإيقاف: noindex ولا يظهر المقال في خريطة الموقع."
                />
              </section>

              <section className="adm-card adm-stack" aria-labelledby="article-og-title">
                <h2 id="article-og-title" className="adm-card__title">
                  Open Graph (المشاركة على مواقع التواصل)
                </h2>
                <div className="adm-form__grid">
                  <TextInput label="عنوان المشاركة (og:title)" value={form.seo.ogTitle} maxLength={LIMITS.ogTitle} onChange={setSeo('ogTitle')} error={errors['seo.ogTitle']} placeholder={form.seo.metaTitle || form.title} hint="فارغ: Meta Title أو عنوان المقال." />
                  <TextInput
                    label="وصف المشاركة (og:description)"
                    value={form.seo.ogDescription}
                    maxLength={LIMITS.ogDescription}
                    onChange={setSeo('ogDescription')}
                    error={errors['seo.ogDescription']}
                    placeholder={metaDescription}
                    hint="فارغ: Meta Description أو الوصف المختصر."
                  />
                </div>
                <ArticleImagePicker
                  label="صورة المشاركة (og:image)"
                  value={form.seo.ogImage}
                  onChange={(ogImage) => setForm((current) => ({ ...current, seo: { ...current.seo, ogImage } }))}
                  error={errors['seo.ogImage']}
                  hint="اختياري. فارغ: تُستخدم صورة الغلاف. المقاس المقترح 1200×630."
                />
              </section>

              <section className="adm-card adm-stack" aria-label="معاينة نتيجة البحث">
                <h2 className="adm-card__title">معاينة نتيجة البحث</h2>
                <div className="adm-serp">
                  <span className="adm-serp__url" dir="ltr">
                    {(form.seo.canonicalUrl || `${SITE_ORIGIN}/articles/${slugPreview || '…'}`).replace(/^https?:\/\//, '')}
                  </span>
                  <span className="adm-serp__title">{metaTitle || 'عنوان المقال'}</span>
                  <span className="adm-serp__text">{metaDescription || 'الوصف المختصر للمقال يظهر هنا.'}</span>
                </div>
              </section>
            </div>
          )}
        </fieldset>
      </div>
      {toast.element}
    </AdminLayout>
  );
}
