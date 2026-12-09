import { useEffect, useMemo, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { IconPicker, ImageField, ServicePicker } from './AdminPickers.jsx';
import { Button, Dialog, LoadingState, Switch, TextInput } from './AdminUi.jsx';

const EMPTY = {
  title: '',
  slug: '',
  parentId: null,
  category: '',
  listTitle: '',
  description: '',
  intro: '',
  subServicesHeading: '',
  bookingAction: '',
  keywords: '',
  icon: 'folder_open',
  imageUrl: '',
  isActive: true,
  showOnHome: true,
};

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

/**
 * Add / edit a service or sub-service. `service` = the one being edited (null to add);
 * `parentId` = the default parent of a new node. Changing "الخدمة الأعلى" moves the node with all
 * its sub-services.
 */
export function ServiceFormDialog({ open, service, parentId, services, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setForm(service ? { ...EMPTY, ...service } : { ...EMPTY, parentId: parentId ?? null });
      setErrors({});
      setFormError(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, service, parentId]);

  const excluded = useMemo(() => (service ? subtreeIds(services, service.id) : new Set()), [services, service]);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const onText = (key) => (event) => set(key)(event.target.value);
  const isRoot = !form.parentId;

  const submit = async (event) => {
    event?.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'اسم الخدمة مطلوب';
    if (form.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim().toLowerCase())) {
      nextErrors.slug = 'حروف إنجليزية صغيرة وأرقام وشرطات فقط';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body = {
      title: form.title,
      parentId: form.parentId || null,
      category: form.category,
      listTitle: form.listTitle,
      description: form.description,
      intro: form.intro,
      subServicesHeading: form.subServicesHeading,
      bookingAction: form.bookingAction,
      keywords: form.keywords,
      icon: form.icon,
      imageUrl: form.imageUrl,
      isActive: form.isActive,
      showOnHome: form.showOnHome,
      ...(form.slug.trim() && { slug: form.slug.trim().toLowerCase() }),
    };
    setSaving(true);
    setFormError(null);
    try {
      const result = service ? await adminApi.updateService(service.id, body) : await adminApi.createService(body);
      onSaved(result.service, service ? 'تم حفظ التعديلات' : 'تمت إضافة الخدمة');
    } catch (error) {
      setErrors(error?.fieldErrors ?? {});
      setFormError(error?.message || 'تعذر الحفظ');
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
      size="lg"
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
        <div className="adm-form__grid">
          <TextInput label="اسم الخدمة" required value={form.title} onChange={onText('title')} error={errors.title} maxLength={160} data-autofocus />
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
          <TextInput label="التصنيف" hint={isRoot ? 'مثل: خدمات قانونية' : 'اتركه فارغاً لاستخدام تصنيف الخدمة الرئيسية'} value={form.category} onChange={onText('category')} error={errors.category} maxLength={60} />
          <TextInput
            label="المعرّف في الرابط (slug)"
            hint="اختياري. حروف إنجليزية صغيرة وأرقام وشرطات، يُنشأ تلقائياً إن تُرك فارغاً."
            dir="ltr"
            value={form.slug}
            onChange={onText('slug')}
            error={errors.slug}
            maxLength={80}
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
          <TextInput
            label="نص زر الحجز"
            hint="اتركه فارغاً لاستخدام زر الخدمة الأعلى."
            value={form.bookingAction}
            onChange={onText('bookingAction')}
            error={errors.bookingAction}
            maxLength={160}
          />
          <TextInput label="كلمات البحث" hint="كلمات إضافية يجدها البحث." value={form.keywords} onChange={onText('keywords')} error={errors.keywords} maxLength={400} />
        </div>
        <TextInput
          label="مقدمة صفحة الخدمة"
          hint="النص أعلى صفحة الخدمات الفرعية. فارغ = الوصف."
          multiline
          rows={2}
          value={form.intro}
          onChange={onText('intro')}
          error={errors.intro}
          maxLength={400}
        />
        <div className="adm-form__grid">
          <IconPicker value={form.icon} onChange={set('icon')} error={errors.icon} />
          <ImageField value={form.imageUrl} onChange={set('imageUrl')} error={errors.imageUrl} />
        </div>
        <div className="adm-form__switches">
          <Switch checked={form.isActive} onChange={set('isActive')} label="مفعّلة" description="الخدمة غير المفعّلة تختفي هي وخدماتها الفرعية من الموقع والتطبيق." />
          {isRoot ? (
            <Switch checked={form.showOnHome} onChange={set('showOnHome')} label="تظهر في الصفحة الرئيسية للتطبيق" description="بطاقات «خدماتنا» في شاشة التطبيق الرئيسية." />
          ) : null}
        </div>
      </form>
    </Dialog>
  );
}

/**
 * Delete with full visibility of the consequences: the sub-services removed with it and the
 * health-check answers that will be reset to "not configured".
 */
export function DeleteServiceDialog({ service, onClose, onDeleted }) {
  const [impact, setImpact] = useState(null);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!service) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      setImpact(null);
      setError(null);
    }, 0);
    adminApi
      .serviceImpact(service.id)
      .then((data) => active && setImpact(data))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [service]);

  const needsForce = impact && (impact.descendantCount > 0 || impact.references.length > 0 || impact.emergencyReferenced);

  const confirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      const result = await adminApi.deleteService(service.id, Boolean(needsForce));
      onDeleted(result);
    } catch (err) {
      if (err?.code === 'SERVICE_IN_USE' && err.details) setImpact(err.details);
      setError(err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(service)}
      title={`حذف «${service?.title ?? ''}»`}
      onClose={onClose}
      busy={deleting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={deleting}>
            إلغاء
          </Button>
          <Button variant="danger" icon="delete" busy={deleting} disabled={!impact} onClick={confirm}>
            {needsForce ? 'حذف مع المعالجة' : 'حذف'}
          </Button>
        </>
      }>
      {!impact && !error ? <LoadingState label="جارٍ فحص الارتباطات…" /> : null}
      {error ? (
        <p className="adm-alert" role="alert">
          <Icon name="error" size={18} /> {error.message}
        </p>
      ) : null}
      {impact ? (
        <div className="adm-stack adm-stack--sm">
          {!needsForce ? <p>لا توجد خدمات فرعية أو أسئلة مرتبطة بهذه الخدمة. لا يمكن التراجع عن الحذف.</p> : null}
          {impact.descendantCount > 0 ? (
            <div className="adm-impact">
              <p className="adm-impact__title">
                <Icon name="account_tree" size={18} /> سيتم حذف {impact.descendantCount.toLocaleString('ar-EG')} خدمة فرعية معها:
              </p>
              <ul>
                {impact.descendants.slice(0, 12).map((d, index) => (
                  <li key={`${d.title}-${index}`} style={{ paddingInlineStart: `${(d.depth - 1) * 14}px` }}>
                    {d.title}
                  </li>
                ))}
                {impact.descendants.length > 12 ? <li>…</li> : null}
              </ul>
            </div>
          ) : null}
          {impact.references.length > 0 ? (
            <div className="adm-impact adm-impact--warn">
              <p className="adm-impact__title">
                <Icon name="alt_route" size={18} /> إجابات في الفحص السريع تفتح هذه الخدمة، وستصبح «بدون وجهة» (تختفي من الموقع والتطبيق حتى تختار لها وجهة جديدة):
              </p>
              <ul>
                {impact.references.map((ref) => (
                  <li key={ref.optionId}>
                    «{ref.optionLabel}» في سؤال «{ref.questionText}» ← {ref.serviceTitle}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {impact.emergencyReferenced ? (
            <div className="adm-impact adm-impact--warn">
              <p className="adm-impact__title">
                <Icon name="support_agent" size={18} /> زر شاشة الطوارئ يفتح هذه الخدمة، وسيعود إلى «التواصل مع المكتب».
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
