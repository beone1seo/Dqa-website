import { useCallback, useEffect, useMemo, useState } from 'react';

import { AdminInput } from '../../components/ui/AdminFields.jsx';
import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { assetUrl } from '../../features/catalog/catalog-utils.js';
import { SEO_CONTENT_LIMITS, seoContentText } from '../../features/seo/seo-content.js';
import { SEO_GROUPS, SITE_NAME } from '../../features/seo/seo-pages.js';
import { invalidateSeo } from '../../features/seo/seo-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ImageField } from './components/AdminPickers.jsx';
import { Button, Chip, Dialog, EmptyState, ErrorState, RowsSkeleton, CardsSkeleton, SelectInput, Switch, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors, formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

/**
 * "إدارة SEO": the SEO settings of every website page (title, description, keywords, canonical,
 * robots, Open Graph, Twitter card, optional SEO text). Pages come from the backend registry
 * (GET /api/admin/seo/pages: built-in pages, content pages at their current address, pages added
 * here), each with its original defaults kept apart from the custom values:
 *  - "حفظ" replaces the custom values (a cleared field drops its previous value: the default applies),
 *  - "عودة للوضع الافتراضي" (after a confirmation) removes the custom values: the original defaults
 *    apply again, whatever was saved before. Page content and other settings are untouched.
 * Saved changes apply on the website's next page load.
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

/** The fields PUT /api/admin/seo/pages/:key accepts (strict schema): nothing else is ever sent. */
const FORM_FIELDS = Object.keys(EMPTY_FORM);

/**
 * Only the editable SEO values of a saved record. `custom` may carry record metadata (id, key, dates,
 * editor...) depending on the API version; sending those back made every save after the first one
 * fail with "طلب غير صالح" (unknown fields), until "استعادة الوضع الافتراضي" cleared the record.
 */
function editableValues(source) {
  const values = {};
  if (!source) return values;
  for (const key of FORM_FIELDS) {
    const value = source[key];
    if (typeof value === typeof EMPTY_FORM[key]) values[key] = value;
  }
  return values;
}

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
  // The written Meta Title is the whole title; empty = the original default title.
  const title = form.metaTitle.trim() || SITE_NAME;
  const description = form.metaDescription || page.defaults?.metaDescription || 'وصف الصفحة في نتائج البحث.';
  const displayPath = form.canonicalUrl && !form.canonicalUrl.startsWith('/') ? form.canonicalUrl.replace(/^https:\/\//, '') : `${host}${form.canonicalUrl || page.path.replace(/\/\*$/, '/…')}`;
  const ogTitle = form.ogTitle || page.defaults?.ogTitle || title;
  const ogDescription = form.ogDescription || page.defaults?.ogDescription || description;
  const ogImage = assetUrl(form.ogImageUrl || page.defaults?.ogImageUrl);
  const twitterImage = assetUrl(form.twitterImageUrl || page.defaults?.twitterImageUrl) || ogImage;
  const large = form.twitterCard === 'summary_large_image';

  return (
    <div className="adm-stack adm-stack--sm">
      <div className="adm-seo-preview" aria-label="معاينة نتيجة البحث">
        <span className="adm-preview__label">معاينة في نتائج البحث</span>
        <div className="adm-seo-preview__result">
          <span className="adm-seo-preview__url" dir="ltr">
            {displayPath}
          </span>
          <span className="adm-seo-preview__title">{title}</span>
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
          <div className="adm-social-card__image">{ogImage ? <img src={ogImage} alt="معاينة صورة المشاركة على فيسبوك وواتساب" /> : <Icon name="image" size={28} />}</div>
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
          <div className="adm-social-card__image">{twitterImage ? <img src={twitterImage} alt="معاينة صورة بطاقة X (تويتر)" /> : <Icon name="image" size={24} />}</div>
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
export function SeoEditor({ page, onSaved, onReset, toast }) {
  const saved = page.custom;
  const isCustom = page.removable === true;
  // No custom values: the switches and the card type show the page's defaults, texts stay empty
  // (each field shows its default as a hint).
  const initial = useMemo(
    () => ({
      ...EMPTY_FORM,
      robotsIndex: page.defaults?.robotsIndex !== false,
      robotsFollow: page.defaults?.robotsFollow !== false,
      twitterCard: page.defaults?.twitterCard || EMPTY_FORM.twitterCard,
      ...editableValues(saved),
      path: page.path,
      label: page.label || '',
    }),
    [saved, page],
  );
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'restore' | 'delete'
  const [resetting, setResetting] = useState(false);

  // New saved values (after a save, a restore or another page): the form starts from them again.
  const [formFor, setFormFor] = useState(initial);
  if (formFor !== initial) {
    setFormFor(initial);
    setForm(initial);
    setErrors({});
  }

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
      // Exactly the allow-listed fields (the same structure on every save, first or later).
      const body = {};
      for (const key of FORM_FIELDS) body[key] = typeof form[key] === 'string' ? form[key].trim() : form[key];
      // The whole record is replaced: a cleared field removes its previous value.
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
    const kind = confirm;
    setResetting(true);
    try {
      if (kind === 'delete') await adminApi.resetSeoPage(page.key);
      else await adminApi.restoreSeoDefaults(page.key);
      invalidateSeo();
      toast.success(kind === 'delete' ? 'تم حذف الصفحة المضافة' : 'تمت العودة للوضع الافتراضي');
      setConfirm(null);
      onReset(kind);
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
          {saved && (page.updatedAt || saved.updatedAt) ? (
            <span className="adm-muted">
              آخر تعديل {formatDate(page.updatedAt || saved.updatedAt, true)}
              {(page.updatedBy || saved.updatedBy)?.fullName ? ` · ${(page.updatedBy || saved.updatedBy).fullName}` : ''}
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
              placeholder={SITE_NAME}
              hint={`النص الذي تكتبه يحل محل العنوان الافتراضي بالكامل. فارغ = "${SITE_NAME}" (الافتراضي).`}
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
              hint={page.defaults?.metaDescription ? `فارغ = الوصف الافتراضي: "${page.defaults.metaDescription}"` : 'فارغ = الوصف الافتراضي للصفحة.'}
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
            hint={page.defaults?.canonicalUrl ? `فارغ = ${page.defaults.canonicalUrl} (الافتراضي)` : 'فارغ = رابط الصفحة نفسها.'}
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
          <p className="adm-muted">
            نص تعريفي يظهر في نهاية الصفحة: أول {SEO_CONTENT_LIMITS.desktop} حرف على الكمبيوتر و{SEO_CONTENT_LIMITS.mobile} على الموبايل، ثم «اقرأ المزيد». اتركه فارغاً لعدم إظهار أي شيء.
          </p>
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
          {seoContentText(form.contentBody).length > SEO_CONTENT_LIMITS.visible ? (
            <p className="adm-muted" role="status">
              النص أطول من {SEO_CONTENT_LIMITS.visible} حرف: لن يظهر للزوار، وسيبقى في كود الصفحة (HTML) فقط. قد تعتبر Google النص المخفي مخالفاً لسياساتها؛ الأفضل ألا يتجاوز هذا الحد.
            </p>
          ) : null}
        </div>

        <aside className="adm-stack">
          <SeoPreviews form={form} page={page} />
        </aside>
      </div>

      <div className="adm-sticky-actions adm-row">
        {isCustom ? (
          <Button variant="ghost" icon="delete" onClick={() => setConfirm('delete')} disabled={saving}>
            حذف الصفحة
          </Button>
        ) : null}
        <Button
          variant="secondary"
          icon="restart_alt"
          onClick={() => setConfirm('restore')}
          disabled={saving || !saved}
          title={saved ? undefined : 'الصفحة تستخدم الإعدادات الافتراضية بالفعل'}>
          عودة للوضع الافتراضي
        </Button>
        <Button icon="save" busy={saving} onClick={save} disabled={!dirty && Boolean(saved)}>
          حفظ
        </Button>
      </div>

      <Dialog
        open={Boolean(confirm)}
        title={confirm === 'delete' ? 'حذف الصفحة المضافة؟' : 'العودة للوضع الافتراضي؟'}
        description={
          confirm === 'delete'
            ? 'ستُحذف إعدادات هذه الصفحة نهائياً.'
            : 'ستُحذف كل قيم SEO المخصصة لهذه الصفحة وتعود القيم الأصلية الافتراضية (وليس آخر قيم محفوظة). لن يتأثر محتوى الصفحة ولا أي إعدادات أخرى.'
        }
        onClose={() => setConfirm(null)}
        busy={resetting}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)} disabled={resetting}>
              إلغاء
            </Button>
            <Button variant="danger" busy={resetting} onClick={reset}>
              تأكيد
            </Button>
          </>
        }>
        <div className="adm-stack adm-stack--sm">
          <strong>{form.label || page.label}</strong>
          {confirm === 'restore' ? (
            <>
              <span className="adm-muted">{`العنوان الافتراضي: ${SITE_NAME}`}</span>
              {page.defaults?.metaDescription ? <span className="adm-muted">{`الوصف الافتراضي: ${page.defaults.metaDescription}`}</span> : null}
              <span className="adm-muted">{`الفهرسة: ${page.defaults?.robotsIndex === false ? 'noindex' : 'index'}, ${page.defaults?.robotsFollow === false ? 'nofollow' : 'follow'}`}</span>
            </>
          ) : null}
        </div>
      </Dialog>
    </section>
  );
}

const SYNC_STATUS = {
  synced: { tone: 'success', label: 'مُفعّلة على الخادم' },
  pending: { tone: 'orange', label: 'جارٍ التحديث' },
  failed: { tone: 'danger', label: 'فشل التحديث' },
  disabled: { tone: 'muted', label: 'عند نشر الموقع فقط' },
};

const formatTime = (iso) => (iso ? new Date(iso).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : '');

/**
 * State of the website's server-side 301 rules (.htaccess block generated from the redirect
 * records). Shows exactly what the server reports: "synced" only after the file was written and
 * verified; a failure keeps its reason and can be retried. While a sync is pending, it is checked
 * again a few seconds later.
 */
function RedirectSyncCard() {
  const [state, setState] = useState({ status: 'loading', data: null });
  const [running, setRunning] = useState(false);

  const load = useCallback(() => {
    adminApi
      .redirectSync()
      .then((data) => setState({ status: 'success', data }))
      .catch(() => setState((s) => ({ ...s, status: 'error' })));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    if (state.data?.status !== 'pending') return undefined;
    const timer = window.setTimeout(load, 4000);
    return () => window.clearTimeout(timer);
  }, [state.data, load]);

  const syncNow = async () => {
    setRunning(true);
    try {
      setState({ status: 'success', data: await adminApi.runRedirectSync() });
    } catch {
      setState((s) => ({ ...s, status: 'error' }));
    } finally {
      setRunning(false);
    }
  };

  const data = state.data;
  const meta = data ? SYNC_STATUS[data.status] ?? SYNC_STATUS.failed : null;
  return (
    <section className="adm-card adm-stack adm-stack--sm" aria-labelledby="redirect-sync-title">
      <div className="adm-card__head">
        <h2 id="redirect-sync-title" className="adm-card__title">
          <Icon name="alt_route" size={20} />
          تحويلات 301 على خادم الموقع
        </h2>
        {meta ? <Chip tone={meta.tone}>{meta.label}</Chip> : null}
      </div>
      {state.status === 'loading' && !data ? <RowsSkeleton rows={1} label="جارٍ التحقق من التحويلات" /> : null}
      {state.status === 'error' && !data ? <ErrorState error={{ message: 'تعذر معرفة حالة التحويلات' }} onRetry={load} /> : null}
      {data ? (
        <>
          {data.status === 'synced' ? (
            <p className="adm-muted">{`الروابط القديمة تُحوَّل من الخادم مباشرةً (HTTP 301) إلى الرابط الحالي. عدد القواعد: ${data.rules.toLocaleString('ar-EG')}. آخر تحديث: ${formatTime(data.lastSuccessAt)}.`}</p>
          ) : null}
          {data.status === 'pending' ? <p className="adm-muted">يجري تحديث قواعد التحويل على الخادم بعد آخر تعديل…</p> : null}
          {data.status === 'failed' ? (
            <p className="adm-muted" role="alert">
              {`لم يتم تحديث التحويلات على الخادم: ${data.failure?.message ?? 'خطأ غير معروف'}. الروابط القديمة ما زالت تعمل داخل الموقع لكن بدون تحويل 301 من الخادم حتى ينجح التحديث.`}
              {data.lastSuccessAt ? ` آخر تحديث ناجح: ${formatTime(data.lastSuccessAt)}.` : ''}
            </p>
          ) : null}
          {data.status === 'disabled' ? (
            <p className="adm-muted">
              التحديث التلقائي لملف الخادم غير مفعّل (WEBSITE_HTACCESS_PATH). تُضاف تحويلات 301 للروابط القديمة عند كل نشر جديد للموقع؛ حتى ذلك الحين يحوّل الموقع نفسه الروابط القديمة.
            </p>
          ) : null}
          {data.configured ? (
            <span>
              <Button variant="secondary" icon="sync" onClick={syncNow} busy={running}>
                تحديث الآن
              </Button>
            </span>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

/**
 * Old addresses kept after slug changes (read-only): each one redirects to the item's current
 * address. They are created and removed automatically (slug change, new item at the address,
 * deletion).
 */
function RedirectsPanel() {
  const [state, setState] = useState({ status: 'idle', redirects: [] });
  const load = () => {
    setState((s) => ({ ...s, status: 'loading' }));
    adminApi
      .redirects()
      .then((data) => setState({ status: 'success', redirects: data.redirects ?? [] }))
      .catch(() => setState((s) => ({ ...s, status: 'error' })));
  };
  return (
    <details className="adm-card adm-stack adm-disclosure" onToggle={(event) => event.currentTarget.open && state.status === 'idle' && load()}>
      <summary className="adm-card__title">
        الروابط القديمة المحوَّلة
        <Icon name="expand_more" size={22} />
      </summary>
      <p className="adm-muted">عند تغيير معرّف خدمة أو صفحة أو رابط مقال منشور يظل رابطه القديم يعمل ويحوّل إلى الرابط الحالي. تُدار تلقائياً.</p>
      {state.status === 'loading' ? <RowsSkeleton rows={3} label="جارٍ تحميل الروابط" /> : null}
      {state.status === 'error' ? <ErrorState error={{ message: 'تعذر تحميل الروابط القديمة' }} onRetry={load} /> : null}
      {state.status === 'success' && state.redirects.length === 0 ? <EmptyState icon="alt_route" title="لا توجد روابط قديمة" /> : null}
      {state.redirects.length ? (
        <ul className="adm-stack adm-stack--sm">
          {state.redirects.map((entry) => (
            <li key={entry.id} className="adm-row adm-row--wrap" dir="ltr">
              <code>{entry.fromPath}</code>
              <span aria-hidden="true">→</span>
              {entry.toPath ? <code>{entry.toPath}</code> : <Chip tone="muted">غير متاح حالياً</Chip>}
            </li>
          ))}
        </ul>
      ) : null}
    </details>
  );
}

function AddPageDialog({ open, existingKeys, onClose, onAdd }) {
  const [form, setForm] = useState({ label: '', key: '', path: '' });
  const [errors, setErrors] = useState({});
  // Every opening starts with an empty form.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setForm({ label: '', key: '', path: '' });
      setErrors({});
    }
  }

  const submit = () => {
    const found = {};
    if (!form.label.trim()) found.label = 'اسم الصفحة مطلوب';
    if (!KEY_PATTERN.test(form.key) || form.key.length > 60) found.key = 'حروف إنجليزية صغيرة وأرقام وشرطات فقط';
    else if (existingKeys.has(form.key)) found.key = 'هذا المعرّف مستخدم';
    if (!PATH_PATTERN.test(form.path)) found.path = 'مسار غير صالح. مثال: /offers';
    setErrors(found);
    if (Object.keys(found).length === 0) {
      const label = form.label.trim();
      onAdd({ key: form.key, label, path: form.path, group: 'custom', removable: true, custom: null, defaults: { metaTitle: label, robotsIndex: true, robotsFollow: true } });
    }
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
  const [selectedKey, setSelectedKey] = useState('home');
  const [draftPage, setDraftPage] = useState(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const toast = useToast();

  const fetchPages = useCallback(() => {
    adminApi
      .seoPages()
      .then((data) => setState({ status: 'success', data, error: null }))
      .catch((error) => setState((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  /** Reload (retry, after changes): loading state first, then the same request. */
  const load = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    fetchPages();
  }, [fetchPages]);
  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  // Every page from the backend registry (with its defaults and custom values), plus a page being added.
  const pages = useMemo(() => {
    const all = (state.data?.pages ?? []).map((page) => ({ ...page, label: page.label || page.key }));
    if (draftPage && !all.some((p) => p.key === draftPage.key)) all.push(draftPage);
    return all;
  }, [state.data, draftPage]);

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
        <div className="adm-stack">
          <div className="adm-seo-layout">
            <nav className="adm-card adm-seo-pages" aria-label="صفحات الموقع">
              <div className="adm-search">
                <Icon name="search" size={20} />
                <AdminInput type="search" placeholder="ابحث عن صفحة…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="ابحث عن صفحة" />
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
                        const saved = page.custom;
                        const noindex = saved ? saved.robotsIndex === false : page.defaults?.robotsIndex === false;
                        return (
                          <li key={page.key}>
                            <button
                              type="button"
                              className={`adm-seo-pages__item${page.key === selected?.key ? ' is-active' : ''}`}
                              aria-current={page.key === selected?.key ? 'true' : undefined}
                              onClick={() => setSelectedKey(page.key)}>
                              <span className="adm-seo-pages__name">{page.label}</span>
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
                toast={toast}
                onSaved={() => {
                  setDraftPage(null);
                  load();
                }}
                onReset={(kind) => {
                  if (kind === 'delete') setSelectedKey('home');
                  load();
                }}
              />
            ) : null}
          </div>
          <RedirectSyncCard />
          <RedirectsPanel />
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
