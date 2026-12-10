import { useCallback, useEffect, useMemo, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { assetUrl } from '../../features/catalog/catalog-utils.js';
import { SEO_GROUPS, SEO_PAGES, SITE_NAME } from '../../features/seo/seo-pages.js';
import { invalidateSeo } from '../../features/seo/seo-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ImageField } from './components/AdminPickers.jsx';
import {
  apiFieldErrors,
  Button,
  Chip,
  Dialog,
  EmptyState,
  ErrorState,
  formatDate,
  RowsSkeleton,
  CardsSkeleton,
  SelectInput,
  Switch,
  TextInput,
  useToast,
} from './components/AdminUi.jsx';

/**
 * "إدارة SEO": the SEO settings of every website page (title, description, keywords, canonical,
 * robots, Open Graph, Twitter card, optional SEO text). Pages come from the website's page
 * registry (features/seo/seo-pages.js) plus custom pages added here; a page without saved settings
 * uses its defaults. Saved changes apply on the website's next page load.
 */

const TITLE_RANGE = [50, 60];
const DESCRIPTION_RANGE = [150, 160];
const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PATH_PATTERN = /^\/(?:(?:[a-z0-9-]+|:[a-z][a-zA-Z0-9]*)(?:\/(?:[a-z0-9-]+|:[a-z][a-zA-Z0-9]*))*)?(?:\/\*)?$/;

const EMPTY_FORM = {
  path: '',
  label: '',
  metaTitle: '',
  metaDescription: '',
  keywords: '',
  canonicalUrl: '',
  robotsIndex: true,
  robotsFollow: true,
  ogTitle: '',
  ogDescription: '',
  ogImageUrl: '',
  twitterCard: 'summary_large_image',
  twitterTitle: '',
  twitterDescription: '',
  twitterImageUrl: '',
  contentHeading: '',
  contentBody: '',
};

function isValidCanonical(value) {
  if (!value) return true;
  if (/[\s"'<>\\]/.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

const isValidImage = (value) => !value || value.startsWith('/uploads/') || /^https:\/\/[^\s"'<>]+$/.test(value);

function validate(form, isCustom) {
  const errors = {};
  if (isCustom && (!PATH_PATTERN.test(form.path) || form.path.length > 200)) errors.path = 'مسار غير صالح. أمثلة: /offers أو /offers/* أو /offers/:slug';
  if (isCustom && !form.label.trim()) errors.label = 'اسم الصفحة مطلوب';
  if (form.metaTitle.length > 120) errors.metaTitle = 'يجب ألا يزيد عن 120 حرفاً';
  if (form.metaDescription.length > 320) errors.metaDescription = 'يجب ألا يزيد عن 320 حرفاً';
  if (!isValidCanonical(form.canonicalUrl.trim())) errors.canonicalUrl = 'استخدم رابطاً كاملاً يبدأ بـ https:// أو مساراً داخل الموقع مثل /services';
  if (!isValidImage(form.ogImageUrl.trim())) errors.ogImageUrl = 'رابط الصورة يجب أن يبدأ بـ https://';
  if (!isValidImage(form.twitterImageUrl.trim())) errors.twitterImageUrl = 'رابط الصورة يجب أن يبدأ بـ https://';
  return errors;
}

/** Character counter with the recommended range ("50–60 حرف مقترح"). */
function RangeCounter({ value, range }) {
  const length = value.trim().length;
  const [min, max] = range;
  const tone = length === 0 ? '' : length < min ? ' is-short' : length > max ? ' is-over' : ' is-good';
  return (
    <span className={`adm-counter${tone}`} aria-live="polite">
      {length.toLocaleString('ar-EG')} حرف · المقترح {min.toLocaleString('ar-EG')}–{max.toLocaleString('ar-EG')}
    </span>
  );
}

/** Search result and social card previews of the final values (falls back like the website does). */
function SeoPreviews({ form, page }) {
  const host = typeof window !== 'undefined' ? window.location.host : '';
  const title = form.metaTitle || page.defaults?.title || SITE_NAME;
  const fullTitle = title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`;
  const description = form.metaDescription || page.defaults?.description || 'وصف الصفحة في نتائج البحث.';
  const displayPath = form.canonicalUrl && !form.canonicalUrl.startsWith('/') ? form.canonicalUrl.replace(/^https:\/\//, '') : `${host}${form.canonicalUrl || page.path.replace(/\/\*$/, '/…')}`;
  const ogTitle = form.ogTitle || title;
  const ogDescription = form.ogDescription || description;
  const ogImage = assetUrl(form.ogImageUrl);
  const twitterImage = assetUrl(form.twitterImageUrl) || ogImage;
  const large = form.twitterCard === 'summary_large_image';

  return (
    <div className="adm-stack adm-stack--sm">
      <div className="adm-seo-preview" aria-label="معاينة نتيجة البحث">
        <span className="adm-preview__label">معاينة في نتائج البحث</span>
        <div className="adm-seo-preview__result">
          <span className="adm-seo-preview__url" dir="ltr">
            {displayPath}
          </span>
          <span className="adm-seo-preview__title">{fullTitle}</span>
          <span className="adm-seo-preview__desc">{description}</span>
          {!form.robotsIndex ? (
            <Chip tone="danger" icon="visibility_off">
              لن تظهر في نتائج البحث (noindex)
            </Chip>
          ) : null}
        </div>
      </div>

      <div className="adm-social-preview" aria-label="معاينة المشاركة على وسائل التواصل">
        <span className="adm-preview__label">المشاركة على فيسبوك / واتساب (Open Graph)</span>
        <div className="adm-social-card">
          <div className="adm-social-card__image">{ogImage ? <img src={ogImage} alt="" /> : <Icon name="image" size={28} />}</div>
          <div className="adm-social-card__copy">
            <span className="adm-social-card__host" dir="ltr">
              {host}
            </span>
            <span className="adm-social-card__title">{ogTitle}</span>
            <span className="adm-social-card__desc">{ogDescription}</span>
          </div>
        </div>
      </div>

      <div className="adm-social-preview" aria-label="معاينة بطاقة X (تويتر)">
        <span className="adm-preview__label">بطاقة X / تويتر ({large ? 'صورة كبيرة' : 'ملخص'})</span>
        <div className={`adm-social-card${large ? '' : ' adm-social-card--row'}`}>
          <div className="adm-social-card__image">{twitterImage ? <img src={twitterImage} alt="" /> : <Icon name="image" size={24} />}</div>
          <div className="adm-social-card__copy">
            <span className="adm-social-card__title">{form.twitterTitle || ogTitle}</span>
            <span className="adm-social-card__desc">{form.twitterDescription || ogDescription}</span>
            <span className="adm-social-card__host" dir="ltr">
              {host}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One page's SEO form; also used by "إدارة الصفحات" for the managed pages' SEO tab. */
export function SeoEditor({ page, saved, onSaved, onReset, toast }) {
  const isCustom = page.group === 'custom';
  const initial = useMemo(
    () => ({ ...EMPTY_FORM, ...(saved ?? {}), path: saved?.path ?? page.path, label: saved?.label || page.label || '' }),
    [saved, page],
  );
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setForm(initial);
    setErrors({});
  }, [initial]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const onText = (key) => (event) => set(key)(event.target.value);

  const save = async () => {
    const found = validate(form, isCustom);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error('راجع الحقول المظللة');
      return;
    }
    setSaving(true);
    try {
      const body = { ...form };
      for (const key of Object.keys(body)) if (typeof body[key] === 'string') body[key] = body[key].trim();
      await adminApi.saveSeoPage(page.key, body);
      invalidateSeo();
      toast.success('تم حفظ إعدادات SEO');
      onSaved();
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    setResetting(true);
    try {
      await adminApi.resetSeoPage(page.key);
      invalidateSeo();
      toast.success(isCustom ? 'تم حذف الصفحة المضافة' : 'تمت استعادة الإعدادات الافتراضية');
      setConfirmReset(false);
      onReset();
    } catch (error) {
      toast.error(error?.message || 'تعذر تنفيذ العملية');
    } finally {
      setResetting(false);
    }
  };

  return (
    <section className="adm-card adm-stack" aria-labelledby="seo-editor-title">
      <div className="adm-card__head">
        <div>
          <h2 id="seo-editor-title" className="adm-card__title">
            {form.label || page.label}
          </h2>
          <p className="adm-muted" dir="ltr" style={{ textAlign: 'right' }}>
            {page.path}
          </p>
        </div>
        <div className="adm-row adm-row--wrap">
          {saved ? <Chip tone="success" icon="check">إعدادات مخصصة</Chip> : <Chip tone="muted">الإعدادات الافتراضية</Chip>}
          {saved?.updatedAt ? (
            <span className="adm-muted">
              آخر تعديل {formatDate(saved.updatedAt, true)}
              {saved.updatedBy ? ` · ${saved.updatedBy.fullName}` : ''}
            </span>
          ) : null}
        </div>
      </div>
      {page.note ? <p className="adm-muted">{page.note}</p> : null}

      <div className="adm-two-col">
        <div className="adm-stack">
          {isCustom ? (
            <div className="adm-form__grid">
              <TextInput label="اسم الصفحة" required value={form.label} onChange={onText('label')} error={errors.label} maxLength={80} />
              <TextInput
                label="مسار الصفحة"
                required
                dir="ltr"
                hint="مثال: /offers أو /offers/* لكل الصفحات تحتها"
                value={form.path}
                onChange={onText('path')}
                error={errors.path}
                maxLength={200}
              />
            </div>
          ) : null}

          <h3 className="adm-card__title">نتائج البحث</h3>
          <div className="adm-field-with-counter">
            <TextInput
              label="Meta Title"
              hint={`فارغ = "${page.defaults?.title || SITE_NAME}". يُضاف اسم الموقع تلقائياً.`}
              value={form.metaTitle}
              onChange={onText('metaTitle')}
              error={errors.metaTitle}
              maxLength={120}
            />
            <RangeCounter value={form.metaTitle} range={TITLE_RANGE} />
          </div>
          <div className="adm-field-with-counter">
            <TextInput
              label="Meta Description"
              multiline
              rows={3}
              hint="فارغ = الوصف الافتراضي للصفحة."
              value={form.metaDescription}
              onChange={onText('metaDescription')}
              error={errors.metaDescription}
              maxLength={320}
            />
            <RangeCounter value={form.metaDescription} range={DESCRIPTION_RANGE} />
          </div>
          <TextInput
            label="الكلمات المفتاحية (Keywords)"
            hint="افصل بينها بفاصلة. محركات البحث الكبرى لا تعتمد عليها كثيراً."
            value={form.keywords}
            onChange={onText('keywords')}
            error={errors.keywords}
            maxLength={300}
          />
          <TextInput
            label="الرابط الأساسي (Canonical URL)"
            dir="ltr"
            placeholder="https://… أو /services"
            hint="فارغ = رابط الصفحة نفسها."
            value={form.canonicalUrl}
            onChange={onText('canonicalUrl')}
            error={errors.canonicalUrl}
            maxLength={500}
          />
          <div className="adm-form__switches">
            <Switch checked={form.robotsIndex} onChange={set('robotsIndex')} label="الظهور في نتائج البحث (index)" description="عند الإيقاف: noindex" />
            <Switch checked={form.robotsFollow} onChange={set('robotsFollow')} label="تتبع روابط الصفحة (follow)" description="عند الإيقاف: nofollow" />
          </div>

          <h3 className="adm-card__title">المشاركة على وسائل التواصل (Open Graph)</h3>
          <TextInput label="عنوان المشاركة" hint="فارغ = Meta Title." value={form.ogTitle} onChange={onText('ogTitle')} error={errors.ogTitle} maxLength={120} />
          <TextInput
            label="وصف المشاركة"
            multiline
            rows={2}
            hint="فارغ = Meta Description."
            value={form.ogDescription}
            onChange={onText('ogDescription')}
            error={errors.ogDescription}
            maxLength={320}
          />
          <ImageField label="صورة المشاركة (اختياري)" hint="المقاس المقترح 1200×630. PNG أو JPG أو WebP حتى 2 ميجابايت." value={form.ogImageUrl} onChange={set('ogImageUrl')} error={errors.ogImageUrl} wide />

          <h3 className="adm-card__title">بطاقة X / تويتر</h3>
          <SelectInput label="نوع البطاقة" value={form.twitterCard} onChange={onText('twitterCard')}>
            <option value="summary_large_image">صورة كبيرة (summary_large_image)</option>
            <option value="summary">ملخص (summary)</option>
          </SelectInput>
          <TextInput label="عنوان البطاقة" hint="فارغ = عنوان المشاركة." value={form.twitterTitle} onChange={onText('twitterTitle')} error={errors.twitterTitle} maxLength={120} />
          <TextInput
            label="وصف البطاقة"
            multiline
            rows={2}
            hint="فارغ = وصف المشاركة."
            value={form.twitterDescription}
            onChange={onText('twitterDescription')}
            error={errors.twitterDescription}
            maxLength={320}
          />
          <ImageField label="صورة البطاقة (اختياري)" hint="فارغ = صورة المشاركة." value={form.twitterImageUrl} onChange={set('twitterImageUrl')} error={errors.twitterImageUrl} wide />

          <h3 className="adm-card__title">محتوى SEO (اختياري)</h3>
          <p className="adm-muted">نص تعريفي يظهر في نهاية الصفحة على الموقع. اتركه فارغاً لعدم إظهار أي شيء.</p>
          <TextInput label="العنوان" value={form.contentHeading} onChange={onText('contentHeading')} error={errors.contentHeading} maxLength={160} />
          <TextInput
            label="النص"
            multiline
            rows={6}
            hint="سطر فارغ بين الفقرات."
            value={form.contentBody}
            onChange={onText('contentBody')}
            error={errors.contentBody}
            maxLength={5000}
          />
        </div>

        <aside className="adm-stack">
          <SeoPreviews form={form} page={page} />
        </aside>
      </div>

      <div className="adm-sticky-actions adm-row">
        {saved ? (
          <Button variant="ghost" icon={isCustom ? 'delete' : 'restart_alt'} onClick={() => setConfirmReset(true)} disabled={saving}>
            {isCustom ? 'حذف الصفحة' : 'استعادة الافتراضي'}
          </Button>
        ) : null}
        <Button icon="save" busy={saving} onClick={save} disabled={!dirty && Boolean(saved)}>
          حفظ
        </Button>
      </div>

      <Dialog
        open={confirmReset}
        title={isCustom ? 'حذف الصفحة المضافة؟' : 'استعادة الإعدادات الافتراضية؟'}
        description={isCustom ? 'ستُحذف إعدادات هذه الصفحة نهائياً.' : 'ستُحذف الإعدادات المخصصة وتعود الصفحة لقيمها الافتراضية.'}
        onClose={() => setConfirmReset(false)}
        busy={resetting}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(false)} disabled={resetting}>
              إلغاء
            </Button>
            <Button variant="danger" busy={resetting} onClick={reset}>
              تأكيد
            </Button>
          </>
        }>
        <p className="adm-muted">{form.label || page.label}</p>
      </Dialog>
    </section>
  );
}

function AddPageDialog({ open, existingKeys, onClose, onAdd }) {
  const [form, setForm] = useState({ label: '', key: '', path: '' });
  const [errors, setErrors] = useState({});
  useEffect(() => {
    if (open) {
      setForm({ label: '', key: '', path: '' });
      setErrors({});
    }
  }, [open]);

  const submit = () => {
    const found = {};
    if (!form.label.trim()) found.label = 'اسم الصفحة مطلوب';
    if (!KEY_PATTERN.test(form.key) || form.key.length > 60) found.key = 'حروف إنجليزية صغيرة وأرقام وشرطات فقط';
    else if (existingKeys.has(form.key)) found.key = 'هذا المعرّف مستخدم';
    if (!PATH_PATTERN.test(form.path)) found.path = 'مسار غير صالح. مثال: /offers';
    setErrors(found);
    if (Object.keys(found).length === 0) onAdd({ key: form.key, label: form.label.trim(), path: form.path, group: 'custom', defaults: {} });
  };

  return (
    <Dialog
      open={open}
      title="إضافة صفحة"
      description="لصفحة جديدة في الموقع غير موجودة في القائمة. تُحفظ عند حفظ إعداداتها."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button icon="add" onClick={submit}>
            متابعة
          </Button>
        </>
      }>
      <div className="adm-stack">
        <TextInput label="اسم الصفحة" required value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} error={errors.label} maxLength={80} />
        <TextInput
          label="المعرّف (ثابت)"
          required
          dir="ltr"
          placeholder="offers"
          value={form.key}
          onChange={(e) => setForm((f) => ({ ...f, key: e.target.value.toLowerCase() }))}
          error={errors.key}
          maxLength={60}
        />
        <TextInput
          label="مسار الصفحة"
          required
          dir="ltr"
          placeholder="/offers"
          hint="/offers/* لكل الصفحات تحت /offers"
          value={form.path}
          onChange={(e) => setForm((f) => ({ ...f, path: e.target.value.trim() }))}
          error={errors.path}
          maxLength={200}
        />
      </div>
    </Dialog>
  );
}

export default function AdminSeoPage() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [selectedKey, setSelectedKey] = useState(SEO_PAGES[0].key);
  const [draftPage, setDraftPage] = useState(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const toast = useToast();

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    adminApi
      .seoPages()
      .then((data) => setState({ status: 'success', data, error: null }))
      .catch((error) => setState((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  useEffect(load, [load]);

  const savedByKey = useMemo(() => new Map((state.data?.pages ?? []).map((page) => [page.key, page])), [state.data]);
  const pages = useMemo(() => {
    const builtIn = SEO_PAGES.map((page) => ({ ...page, path: savedByKey.get(page.key)?.path ?? page.path }));
    const custom = (state.data?.pages ?? [])
      .filter((page) => !SEO_PAGES.some((p) => p.key === page.key))
      .map((page) => ({ key: page.key, label: page.label || page.key, path: page.path, group: 'custom', defaults: {} }));
    const all = [...builtIn, ...custom];
    if (draftPage && !all.some((p) => p.key === draftPage.key)) all.push(draftPage);
    return all;
  }, [savedByKey, state.data, draftPage]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? pages.filter((p) => p.label.toLowerCase().includes(q) || p.path.includes(q) || p.key.includes(q)) : pages;
  }, [pages, query]);

  const selected = pages.find((page) => page.key === selectedKey) ?? pages[0];

  return (
    <AdminLayout
      title="إدارة SEO"
      subtitle="عناوين وأوصاف صفحات الموقع في محركات البحث ووسائل التواصل"
      actions={
        <Button variant="secondary" icon="add" onClick={() => setAdding(true)}>
          إضافة صفحة
        </Button>
      }>
      {state.status === 'loading' && !state.data ? (
        <div className="adm-seo-layout">
          <RowsSkeleton rows={7} label="جارٍ تحميل صفحات الموقع" />
          <CardsSkeleton count={2} lines={4} label="جارٍ تحميل بيانات SEO" />
        </div>
      ) : null}
      {state.status === 'error' && !state.data ? <ErrorState error={state.error} onRetry={load} /> : null}
      {state.data ? (
        <div className="adm-seo-layout">
          <nav className="adm-card adm-seo-pages" aria-label="صفحات الموقع">
            <div className="adm-search">
              <Icon name="search" size={20} />
              <input className="adm-input" type="search" placeholder="ابحث عن صفحة…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="ابحث عن صفحة" />
            </div>
            {filtered.length === 0 ? <EmptyState icon="search_off" title="لا توجد صفحات مطابقة" /> : null}
            {SEO_GROUPS.map((group) => {
              const items = filtered.filter((page) => page.group === group.id);
              if (items.length === 0) return null;
              return (
                <div key={group.id} className="adm-seo-pages__group">
                  <span className="adm-preview__label">{group.label}</span>
                  <ul>
                    {items.map((page) => {
                      const saved = savedByKey.get(page.key);
                      const noindex = saved ? saved.robotsIndex === false : page.defaults?.robotsIndex === false;
                      return (
                        <li key={page.key}>
                          <button
                            type="button"
                            className={`adm-seo-pages__item${page.key === selected?.key ? ' is-active' : ''}`}
                            aria-current={page.key === selected?.key ? 'true' : undefined}
                            onClick={() => setSelectedKey(page.key)}>
                            <span className="adm-seo-pages__name">{saved?.label || page.label}</span>
                            <span className="adm-seo-pages__path" dir="ltr">
                              {page.path}
                            </span>
                            <span className="adm-row">
                              {saved ? <Chip tone="success">مخصص</Chip> : <Chip tone="muted">افتراضي</Chip>}
                              {noindex ? <Chip tone="danger">noindex</Chip> : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>

          {selected ? (
            <SeoEditor
              key={selected.key}
              page={selected}
              saved={savedByKey.get(selected.key) ?? null}
              toast={toast}
              onSaved={() => {
                setDraftPage(null);
                load();
              }}
              onReset={() => {
                if (selected.group === 'custom') setSelectedKey(SEO_PAGES[0].key);
                load();
              }}
            />
          ) : null}
        </div>
      ) : null}

      <AddPageDialog
        open={adding}
        existingKeys={new Set(pages.map((p) => p.key))}
        onClose={() => setAdding(false)}
        onAdd={(page) => {
          setDraftPage(page);
          setSelectedKey(page.key);
          setAdding(false);
        }}
      />
      {toast.element}
    </AdminLayout>
  );
}
