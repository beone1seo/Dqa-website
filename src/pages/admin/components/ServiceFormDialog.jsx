import { useEffect, useMemo, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { assetUrl } from '../../../features/catalog/catalog-utils.js';
import { IconPicker, ImageField, ServicePicker } from './AdminPickers.jsx';
import { Button, Dialog, Switch, TextInput } from './AdminUi.jsx';
import { IndicativePriceField } from './IndicativePriceField.jsx';
import { SlugField } from './SlugControls.jsx';
import { normalizeSlug } from './slug-utils.js';

const EMPTY = {
  title: '',
  slug: '',
  parentId: null,
  category: '',
  subtitle: '',
  listTitle: '',
  description: '',
  intro: '',
  subServicesHeading: '',
  bookingAction: '',
  keywords: '',
  order: '',
  icon: 'folder_open',
  imageUrl: '',
  visualType: 'icon',
  heroImageUrl: '',
  pageTitle: '',
  pageDescription: '',
  seoTitle: '',
  seoDescription: '',
  ogImageUrl: '',
  canonicalUrl: '',
  robotsIndex: true,
  isActive: true,
  showOnHome: true,
  /** Sub-services: "السعر الاسترشادي" linked to an item of "أسعارنا". */
  indicativePrice: { enabled: false, itemId: null },
};

const SECTIONS = [
  { id: 'general', label: 'البيانات الأساسية', icon: 'info' },
  { id: 'visual', label: 'الأيقونة والصورة', icon: 'image' },
  { id: 'page', label: 'صفحة الخدمة', icon: 'web' },
  { id: 'seo', label: 'SEO (الموقع فقط)', icon: 'travel_explore' },
];

/** Recommended lengths for search results (longer text is cut by search engines, not refused). */
const SEO_TITLE_HINT = 60;
const SEO_DESCRIPTION_HINT = 160;

/** Which form section shows each backend field error, so a failed save opens the right tab. */
const FIELD_SECTION = {
  imageUrl: 'visual',
  icon: 'visual',
  visualType: 'visual',
  heroImageUrl: 'page',
  pageTitle: 'page',
  pageDescription: 'page',
  seoTitle: 'seo',
  seoDescription: 'seo',
  ogImageUrl: 'seo',
  canonicalUrl: 'seo',
  robotsIndex: 'seo',
  slug: 'general',
};

/**
 * A confirmation shown inside the form (a second modal over this one would also close the form on
 * Escape).
 */
function InlineConfirm({ title, children, confirmLabel, confirmIcon, onConfirm, onCancel, busy }) {
  return (
    <div className="adm-card adm-stack adm-stack--sm adm-inline-confirm" role="alertdialog" aria-label={title}>
      <strong>{title}</strong>
      {children}
      <span className="adm-row adm-row--wrap">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          إلغاء
        </Button>
        <Button icon={confirmIcon} busy={busy} onClick={onConfirm} data-autofocus>
          {confirmLabel}
        </Button>
      </span>
    </div>
  );
}

/** Ids of a service and all its descendants (a service cannot be moved under itself). */
function subtreeIds(services, rootId) {
  const ids = new Set(rootId ? [rootId] : []);
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of services) {
      if (s.parentId && ids.has(s.parentId) && !ids.has(s.id)) {
        ids.add(s.id);
        grew = true;
      }
    }
  }
  return ids;
}

/** Card visual as the website and app will show it: the image when chosen and set, else the icon. */
function VisualPreview({ form }) {
  const image = form.visualType === 'image' ? assetUrl(form.imageUrl) : '';
  return (
    <div className="adm-svc-preview" aria-label="معاينة بطاقة الخدمة">
      <span className="adm-preview__label">معاينة البطاقة</span>
      <div className="adm-svc-preview__card">
        {image ? (
          <img className="adm-svc-preview__image" src={image} alt="معاينة صورة بطاقة الخدمة" />
        ) : (
          <span className="adm-svc-preview__icon">
            <Icon name={form.icon || 'folder_open'} size={26} />
          </span>
        )}
        <div className="adm-svc-preview__copy">
          <strong>{form.title || 'اسم الخدمة'}</strong>
          {form.subtitle ? <span>{form.subtitle}</span> : null}
        </div>
      </div>
      {form.visualType === 'image' && !form.imageUrl ? <p className="adm-field__hint">لم تُرفع صورة بعد؛ ستظهر الأيقونة حتى تضيف صورة.</p> : null}
    </div>
  );
}

/** Search-result style preview of the SEO title / description (website pages only). */
function SeoPreview({ form, slugPath }) {
  const title = form.seoTitle || form.pageTitle || form.title || 'عنوان الصفحة';
  const description = form.seoDescription || form.pageDescription || form.description || 'وصف الصفحة في نتائج البحث.';
  const og = assetUrl(form.ogImageUrl || form.heroImageUrl || (form.visualType === 'image' ? form.imageUrl : ''));
  return (
    <div className="adm-seo-preview" aria-label="معاينة نتيجة البحث">
      <span className="adm-preview__label">معاينة في نتائج البحث</span>
      <div className="adm-seo-preview__result">
        <span className="adm-seo-preview__url" dir="ltr">
          dqaaccounting.com/services/{slugPath}
        </span>
        <span className="adm-seo-preview__title">{title}</span>
        <span className="adm-seo-preview__desc">{description}</span>
      </div>
      <span className="adm-preview__label">صورة المشاركة (Open Graph)</span>
      <div className="adm-seo-preview__og">{og ? <img src={og} alt="معاينة صورة مشاركة الخدمة (Open Graph)" /> : <span className="adm-muted">بدون صورة</span>}</div>
    </div>
  );
}

function Counter({ value, limit }) {
  const length = value.trim().length;
  return (
    <span className={`adm-counter${length > limit ? ' is-over' : ''}`}>
      {length.toLocaleString('ar-EG')} / {limit.toLocaleString('ar-EG')}
    </span>
  );
}

/**
 * Add / edit a service or sub-service, in four sections: basic data, icon / image (with a live
 * card preview), the service page on the website (header image, title, text) and SEO for the
 * website only (meta title / description, Open Graph image, with a search-result preview).
 * Changing "الخدمة الأعلى" moves the node with all its sub-services.
 */
export function ServiceFormDialog({ open, service, parentId, services, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [section, setSection] = useState('general');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'slug' | 'restore'

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      setForm(
        service
          ? { ...EMPTY, ...service, order: String(service.order ?? ''), visualType: service.visualType === 'image' ? 'image' : 'icon' }
          : { ...EMPTY, parentId: parentId ?? null },
      );
      setSection('general');
      setErrors({});
      setFormError(null);
      setConfirm(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, service, parentId]);

  const excluded = useMemo(() => (service ? subtreeIds(services, service.id) : new Set()), [services, service]);
  const byId = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  // Address of the parent chain ("company-formation/"), then this service's slug.
  const parentPath = useMemo(() => {
    const parts = [];
    let parent = form.parentId ? byId.get(form.parentId) : null;
    while (parent) {
      parts.unshift(parent.slug);
      parent = parent.parentId ? byId.get(parent.parentId) : null;
    }
    return parts.map((part) => `${part}/`).join('');
  }, [byId, form.parentId]);
  const slugPath = `${parentPath}${normalizeSlug(form.slug) || service?.slug || '…'}`;
  // An existing service whose own slug changes: confirmed before saving (the old address redirects).
  const slugChanging = Boolean(service) && Boolean(normalizeSlug(form.slug)) && normalizeSlug(form.slug) !== service.slug;

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const onText = (key) => (event) => set(key)(event.target.value);
  const isRoot = !form.parentId;

  const submit = async (event, confirmSlugChange = false) => {
    event?.preventDefault?.();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'اسم الخدمة مطلوب';
    if (form.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizeSlug(form.slug))) {
      nextErrors.slug = 'حروف إنجليزية صغيرة وأرقام وشرطات فقط';
    }
    const orderText = String(form.order).trim();
    if (orderText && !/^\d{1,6}$/.test(orderText)) nextErrors.order = 'رقم صحيح من 0 فأكثر';
    if (!isRoot && form.indicativePrice?.enabled && !form.indicativePrice.itemId) nextErrors.indicativePrice = 'اختر سعراً من قائمة الأسعار';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSection('general');
      return;
    }
    if (slugChanging && !confirmSlugChange) {
      setSection('general');
      setConfirm('slug');
      return;
    }

    const body = {
      title: form.title,
      parentId: form.parentId || null,
      category: form.category,
      subtitle: form.subtitle,
      listTitle: form.listTitle,
      description: form.description,
      intro: form.intro,
      subServicesHeading: form.subServicesHeading,
      bookingAction: form.bookingAction,
      keywords: form.keywords,
      icon: form.icon,
      imageUrl: form.imageUrl,
      visualType: form.visualType,
      heroImageUrl: form.heroImageUrl,
      pageTitle: form.pageTitle,
      pageDescription: form.pageDescription,
      seoTitle: form.seoTitle,
      seoDescription: form.seoDescription,
      ogImageUrl: form.ogImageUrl,
      canonicalUrl: form.canonicalUrl.trim(),
      robotsIndex: form.robotsIndex !== false,
      isActive: form.isActive,
      showOnHome: form.showOnHome,
      // Sub-services only (the backend refuses a price on a main service).
      ...(!isRoot && { indicativePrice: { enabled: Boolean(form.indicativePrice?.enabled), itemId: form.indicativePrice?.itemId ?? null } }),
      ...(normalizeSlug(form.slug) && { slug: normalizeSlug(form.slug) }),
      ...(slugChanging && { confirmSlugChange: true }),
      // Empty order: a new service goes last; an edited one keeps its place.
      ...(orderText && { order: Number(orderText) }),
    };
    setSaving(true);
    setFormError(null);
    setConfirm(null);
    try {
      const result = service ? await adminApi.updateService(service.id, body) : await adminApi.createService(body);
      onSaved(result.service, slugChanging ? 'تم حفظ التعديلات. الرابط القديم يحوّل إلى الرابط الجديد.' : service ? 'تم حفظ التعديلات' : 'تمت إضافة الخدمة');
    } catch (error) {
      if (error?.code === 'SLUG_CHANGE_CONFIRMATION_REQUIRED') {
        setSection('general');
        setConfirm('slug');
        return;
      }
      const fieldErrors = error?.fieldErrors ?? {};
      setErrors(fieldErrors);
      const first = Object.keys(fieldErrors)[0];
      if (first) setSection(FIELD_SECTION[first] ?? 'general');
      setFormError(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  /** "عودة للوضع الافتراضي" of the SEO tab: clears the custom SEO values only (content untouched). */
  const restoreSeo = async () => {
    setSaving(true);
    setFormError(null);
    try {
      const result = await adminApi.restoreServiceSeo(service.id);
      setConfirm(null);
      onSaved(result.service, 'تمت العودة لإعدادات SEO الافتراضية');
    } catch (error) {
      setFormError(error?.message || 'تعذرت العودة للوضع الافتراضي');
    } finally {
      setSaving(false);
    }
  };

  const title = service ? `تعديل: ${service.title}` : form.parentId ? 'إضافة خدمة فرعية' : 'إضافة خدمة رئيسية';

  return (
    <Dialog
      open={open}
      title={title}
      description="تظهر التغييرات في الموقع والتطبيق فور الحفظ."
      onClose={onClose}
      busy={saving}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button icon="save" busy={saving} onClick={submit}>
            حفظ
          </Button>
        </>
      }>
      <form className="adm-form" onSubmit={submit} noValidate>
        {formError ? (
          <p className="adm-alert" role="alert">
            <Icon name="error" size={18} /> {formError}
          </p>
        ) : null}

        {confirm === 'slug' ? (
          <InlineConfirm
            title="تغيير رابط الخدمة؟"
            confirmLabel="تأكيد تغيير الرابط والحفظ"
            confirmIcon="alt_route"
            busy={saving}
            onCancel={() => setConfirm(null)}
            onConfirm={() => submit(null, true)}>
            <span className="adm-muted">الرابط الحالي</span>
            <code dir="ltr">{service?.path ?? `/services/${service?.slug}`}</code>
            <span className="adm-muted">الرابط الجديد</span>
            <code dir="ltr">{`/services/${slugPath}`}</code>
            <p className="adm-muted">الرابط القديم وروابط خدماته الفرعية ستظل تعمل وتحوّل للرابط الجديد. الإشعارات والروابط الداخلية تتبع الخدمة تلقائياً.</p>
          </InlineConfirm>
        ) : null}

        <div className="adm-tabs" role="tablist" aria-label="أقسام الخدمة">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={section === s.id}
              className={`adm-tabs__tab${section === s.id ? ' is-active' : ''}`}
              onClick={() => setSection(s.id)}>
              <Icon name={s.icon} size={18} />
              {s.label}
            </button>
          ))}
        </div>

        {section === 'general' ? (
          <div className="adm-form" role="tabpanel">
            <div className="adm-form__grid">
              <TextInput label="اسم الخدمة" required value={form.title} onChange={onText('title')} error={errors.title} maxLength={160} data-autofocus />
              <TextInput label="العنوان الفرعي" hint="سطر قصير تحت الاسم في البطاقات وصفحة الخدمة." value={form.subtitle} onChange={onText('subtitle')} error={errors.subtitle} maxLength={200} />
              <ServicePicker
                label="الخدمة الأعلى"
                services={services}
                value={form.parentId}
                onChange={set('parentId')}
                excludeIds={excluded}
                allowNone
                noneLabel="— خدمة رئيسية —"
                error={errors.parentId}
              />
              <TextInput
                label="ترتيب العرض"
                hint="الأصغر يظهر أولاً بين الخدمات في نفس المستوى. فارغ = آخر القائمة. يمكنك أيضاً استخدام أسهم الترتيب."
                inputMode="numeric"
                dir="ltr"
                value={form.order}
                onChange={onText('order')}
                error={errors.order}
                maxLength={6}
              />
              <TextInput label="التصنيف" hint={isRoot ? 'مثل: خدمات قانونية' : 'اتركه فارغاً لاستخدام تصنيف الخدمة الرئيسية'} value={form.category} onChange={onText('category')} error={errors.category} maxLength={60} />
              <SlugField
                kind="service"
                value={form.slug}
                onChange={set('slug')}
                exclude={service?.id}
                current={service?.slug}
                prefix={`/services/${parentPath}`}
                hint={service ? 'عند تغييره يظل الرابط القديم يعمل ويحوّل للرابط الجديد.' : 'اختياري. يُنشأ تلقائياً إن تُرك فارغاً.'}
                error={errors.slug}
              />
            </div>
            <TextInput label="الوصف" multiline rows={3} value={form.description} onChange={onText('description')} error={errors.description} maxLength={600} />
            <div className="adm-form__grid">
              <TextInput
                label="عنوان مختصر في قائمة الخدمات الفرعية"
                hint="يظهر تحت الخدمة الرئيسية عند فتحها، إن اختلف عن الاسم."
                value={form.listTitle}
                onChange={onText('listTitle')}
                error={errors.listTitle}
                maxLength={200}
              />
              <TextInput
                label="عنوان قائمة الخدمات الفرعية"
                hint="مثل: الخدمات الفرعية لتأسيس الشركات:"
                value={form.subServicesHeading}
                onChange={onText('subServicesHeading')}
                error={errors.subServicesHeading}
                maxLength={160}
              />
              <TextInput label="نص زر الحجز" hint="اتركه فارغاً لاستخدام زر الخدمة الأعلى." value={form.bookingAction} onChange={onText('bookingAction')} error={errors.bookingAction} maxLength={160} />
              <TextInput label="كلمات البحث" hint="كلمات إضافية يجدها البحث." value={form.keywords} onChange={onText('keywords')} error={errors.keywords} maxLength={400} />
            </div>
            <TextInput
              label="مقدمة قائمة الخدمات الفرعية (الموقع والتطبيق)"
              hint="النص أعلى قائمة الخدمات الفرعية. فارغ = الوصف."
              multiline
              rows={2}
              value={form.intro}
              onChange={onText('intro')}
              error={errors.intro}
              maxLength={400}
            />
            <div className="adm-form__switches">
              <Switch checked={form.isActive} onChange={set('isActive')} label="مفعّلة" description="الخدمة غير المفعّلة تختفي هي وخدماتها الفرعية من الموقع والتطبيق." />
              {isRoot ? (
                <Switch checked={form.showOnHome} onChange={set('showOnHome')} label="تظهر في الصفحة الرئيسية للتطبيق" description="بطاقات «خدماتنا» في شاشة التطبيق الرئيسية." />
              ) : null}
            </div>
            {!isRoot ? <IndicativePriceField value={form.indicativePrice} onChange={set('indicativePrice')} error={errors.indicativePrice} /> : null}
          </div>
        ) : null}

        {section === 'visual' ? (
          <div className="adm-two-col" role="tabpanel">
            <div className="adm-form">
              <div className="adm-field">
                <span className="adm-field__label">ما يظهر على بطاقة الخدمة</span>
                <div className="adm-segmented" role="radiogroup" aria-label="أيقونة أو صورة">
                  {[
                    { value: 'icon', label: 'أيقونة', icon: 'category' },
                    { value: 'image', label: 'صورة', icon: 'image' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={form.visualType === option.value}
                      className={`adm-segmented__item${form.visualType === option.value ? ' is-active' : ''}`}
                      onClick={() => set('visualType')(option.value)}>
                      <Icon name={option.icon} size={16} />
                      {option.label}
                    </button>
                  ))}
                </div>
                <span className="adm-field__hint">يمكنك التبديل في أي وقت؛ الأيقونة محفوظة وتُستخدم أيضاً عند عدم وجود صورة.</span>
              </div>
              <IconPicker value={form.icon} onChange={set('icon')} error={errors.icon} />
              {form.visualType === 'image' ? (
                <ImageField label="صورة البطاقة" value={form.imageUrl} onChange={set('imageUrl')} error={errors.imageUrl} />
              ) : null}
            </div>
            <VisualPreview form={form} />
          </div>
        ) : null}

        {section === 'page' ? (
          <div className="adm-form" role="tabpanel">
            <p className="adm-muted">صفحة الخدمة على الموقع (/services/{slugPath}). صورة الرأس تظهر أيضاً في التطبيق.</p>
            <ImageField
              label="صورة رأس الصفحة"
              hint="صورة عريضة (مثلاً 1600×600). PNG أو JPG أو WebP حتى 2 ميجابايت."
              wide
              value={form.heroImageUrl}
              onChange={set('heroImageUrl')}
              error={errors.heroImageUrl}
            />
            <TextInput label="عنوان الصفحة" hint="فارغ = اسم الخدمة." value={form.pageTitle} onChange={onText('pageTitle')} error={errors.pageTitle} maxLength={160} />
            <TextInput
              label="وصف الصفحة"
              hint="النص تحت عنوان الصفحة. فارغ = المقدمة ثم الوصف."
              multiline
              rows={3}
              value={form.pageDescription}
              onChange={onText('pageDescription')}
              error={errors.pageDescription}
              maxLength={600}
            />
          </div>
        ) : null}

        {section === 'seo' ? (
          <div className="adm-two-col" role="tabpanel">
            <div className="adm-form">
              <p className="adm-muted">تُستخدم في صفحة الخدمة على الموقع فقط (محركات البحث ومشاركة الروابط)، ولا تظهر في التطبيق.</p>
              <div className="adm-field-with-counter">
                <TextInput label="Meta Title" hint="فارغ = عنوان الصفحة ثم اسم الخدمة." value={form.seoTitle} onChange={onText('seoTitle')} error={errors.seoTitle} maxLength={120} />
                <Counter value={form.seoTitle} limit={SEO_TITLE_HINT} />
              </div>
              <div className="adm-field-with-counter">
                <TextInput
                  label="Meta Description"
                  hint="فارغ = وصف الصفحة ثم وصف الخدمة."
                  multiline
                  rows={3}
                  value={form.seoDescription}
                  onChange={onText('seoDescription')}
                  error={errors.seoDescription}
                  maxLength={320}
                />
                <Counter value={form.seoDescription} limit={SEO_DESCRIPTION_HINT} />
              </div>
              <ImageField
                label="صورة Open Graph"
                hint="تظهر عند مشاركة الرابط (يُفضّل 1200×630). فارغ = صورة رأس الصفحة ثم صورة البطاقة."
                wide
                value={form.ogImageUrl}
                onChange={set('ogImageUrl')}
                error={errors.ogImageUrl}
              />
              <TextInput
                label="الرابط الأساسي (Canonical URL)"
                hint="فارغ = رابط صفحة الخدمة نفسها (الموصى به). رابط كامل https:// أو مسار يبدأ بـ /."
                dir="ltr"
                value={form.canonicalUrl}
                onChange={onText('canonicalUrl')}
                error={errors.canonicalUrl}
                maxLength={500}
              />
              <Switch
                checked={form.robotsIndex !== false}
                onChange={set('robotsIndex')}
                label="السماح بالظهور في محركات البحث (index)"
                description="عند الإيقاف تُضاف noindex وتُستبعد الصفحة من خريطة الموقع."
              />
              {service ? (
                confirm === 'restore' ? (
                  <InlineConfirm
                    title="العودة للوضع الافتراضي؟"
                    confirmLabel="عودة للوضع الافتراضي"
                    confirmIcon="restart_alt"
                    busy={saving}
                    onCancel={() => setConfirm(null)}
                    onConfirm={restoreSeo}>
                    <p className="adm-muted">
                      {`ستُحذف قيم SEO المخصصة لهذه الخدمة وتُستخدم القيم الافتراضية: العنوان "${service.seoDefaults?.title || service.title}"، والوصف من وصف الصفحة، وصورة رأس الصفحة، وفهرسة مسموحة. لن يتأثر محتوى الخدمة ولا أي إعدادات أخرى، والتعديلات غير المحفوظة في النموذج ستُلغى.`}
                    </p>
                  </InlineConfirm>
                ) : (
                  <span>
                    <Button variant="secondary" icon="restart_alt" onClick={() => setConfirm('restore')} disabled={saving}>
                      عودة للوضع الافتراضي
                    </Button>
                  </span>
                )
              ) : null}
            </div>
            <SeoPreview form={form} slugPath={slugPath} />
          </div>
        ) : null}
      </form>
    </Dialog>
  );
}
