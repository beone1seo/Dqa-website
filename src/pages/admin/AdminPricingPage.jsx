import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { formatPrice, invalidatePricing } from '../../features/pricing/pricing-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { IconPicker } from './components/AdminPickers.jsx';
import { Button, CardsSkeleton, Chip, Dialog, EmptyState, ErrorState, IconButton, SelectInput, Switch, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

/**
 * "إدارة الأسعار": the price list of "أسعارنا" on the website (/pricing) and in the mobile app, both
 * read from GET /api/pricing, so every change here shows on both at their next load.
 *  - نصوص الصفحة: intro banner, note, currency label and the bottom call to action.
 *  - Sections: add, edit (name, filter label, icon, colour, rows or package cards, opened by
 *    default), activate / deactivate, reorder (arrows), delete (with its items).
 *  - Items of a section: add, edit (name, price, period, badge, note), activate / deactivate,
 *    reorder, delete.
 * Inactive sections and items stay here but are hidden from visitors.
 */

const LAYOUTS = [
  { value: 'list', label: 'قائمة أسعار (صفوف)' },
  { value: 'cards', label: 'بطاقات باقات' },
];
const TONES = [
  { value: 'orange', label: 'برتقالي' },
  { value: 'navy', label: 'كحلي' },
];

const EMPTY_SECTION = { title: '', shortTitle: '', icon: 'folder_open', tone: 'orange', layout: 'list', expanded: false, isActive: true };
const EMPTY_ITEM = { title: '', amount: '', period: '', badge: '', note: '', isActive: true };
const SETTINGS_FIELDS = [
  { key: 'heading', label: 'عنوان الصفحة', max: 160 },
  { key: 'badge', label: 'شارة البانر', max: 80 },
  { key: 'tagline', label: 'السطر المختصر بجانب الشارة', max: 160 },
  { key: 'intro', label: 'نص المقدمة', max: 600, multiline: true },
  { key: 'note', label: 'الملاحظة', max: 300, multiline: true },
  { key: 'currency', label: 'العملة', max: 30, hint: 'تظهر بعد كل سعر، مثل: جنيه مصري' },
  { key: 'ctaTitle', label: 'عنوان الدعوة في أسفل الصفحة', max: 120 },
  { key: 'ctaText', label: 'نص الدعوة', max: 300, multiline: true },
  { key: 'ctaLabel', label: 'نص الزر', max: 60 },
];

/** Page texts form. */
function SettingsCard({ settings, onSaved, toast }) {
  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = SETTINGS_FIELDS.some(({ key }) => (form[key] ?? '') !== (settings[key] ?? ''));

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      const result = await adminApi.savePricingSettings(Object.fromEntries(SETTINGS_FIELDS.map(({ key }) => [key, form[key] ?? ''])));
      onSaved(result.settings);
      toast.success('تم حفظ نصوص الصفحة');
    } catch (error) {
      const fields = apiFieldErrors(error);
      setErrors(fields);
      toast.error(Object.keys(fields).length ? 'راجع الحقول المظللة' : error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <details className="adm-card adm-stack adm-disclosure">
      <summary className="adm-card__title">
        نصوص صفحة الأسعار
        <Icon name="expand_more" size={22} />
      </summary>
      <div className="adm-form__grid">
        {SETTINGS_FIELDS.map((field) => (
          <TextInput
            key={field.key}
            label={field.label}
            hint={field.hint}
            multiline={field.multiline}
            rows={3}
            maxLength={field.max}
            value={form[field.key] ?? ''}
            onChange={(event) => setForm((f) => ({ ...f, [field.key]: event.target.value }))}
            error={errors[field.key]}
          />
        ))}
      </div>
      <span>
        <Button icon="save" onClick={save} busy={saving} disabled={!dirty}>
          حفظ النصوص
        </Button>
      </span>
    </details>
  );
}

/** Add / edit a section. */
function SectionDialog({ open, section, onClose, onSaved, toast }) {
  const [form, setForm] = useState(EMPTY_SECTION);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      setForm(section ? { ...EMPTY_SECTION, ...section } : EMPTY_SECTION);
      setErrors({});
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, section]);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const submit = async (event) => {
    event?.preventDefault();
    if (!form.title.trim()) {
      setErrors({ title: 'اسم القسم مطلوب' });
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        shortTitle: form.shortTitle.trim(),
        icon: form.icon,
        tone: form.tone,
        layout: form.layout,
        expanded: form.expanded,
        isActive: form.isActive,
      };
      const result = section ? await adminApi.updatePricingSection(section.id, body) : await adminApi.createPricingSection(body);
      onSaved(result.section, section ? 'تم حفظ القسم' : 'تمت إضافة القسم');
    } catch (error) {
      const fields = apiFieldErrors(error);
      setErrors(fields);
      if (!Object.keys(fields).length) toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      title={section ? `تعديل: ${section.title}` : 'إضافة قسم أسعار'}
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
        <div className="adm-form__grid">
          <TextInput label="اسم القسم" required maxLength={160} value={form.title} onChange={(e) => set('title')(e.target.value)} error={errors.title} data-autofocus />
          <TextInput
            label="اسم مختصر لزر التصفية"
            hint="فارغ = اسم القسم."
            maxLength={60}
            value={form.shortTitle}
            onChange={(e) => set('shortTitle')(e.target.value)}
            error={errors.shortTitle}
          />
          <SelectInput label="طريقة العرض" value={form.layout} onChange={(e) => set('layout')(e.target.value)} error={errors.layout}>
            {LAYOUTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>
          <SelectInput label="لون الأيقونة" value={form.tone} onChange={(e) => set('tone')(e.target.value)} error={errors.tone}>
            {TONES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <IconPicker value={form.icon} onChange={set('icon')} error={errors.icon} />
        <div className="adm-form__switches">
          <Switch checked={form.isActive} onChange={set('isActive')} label="مفعّل" description="القسم غير المفعّل لا يظهر في الموقع والتطبيق." />
          <Switch checked={form.expanded} onChange={set('expanded')} label="مفتوح عند فتح الصفحة" />
        </div>
      </form>
    </Dialog>
  );
}

/** Add / edit an item of a section. */
function ItemDialog({ open, section, item, onClose, onSaved, toast }) {
  const [form, setForm] = useState(EMPTY_ITEM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      setForm(item ? { ...EMPTY_ITEM, ...item, amount: String(item.amount) } : EMPTY_ITEM);
      setErrors({});
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, item]);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const submit = async (event) => {
    event?.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = 'اسم الخدمة مطلوب';
    const amount = Number(String(form.amount).replace(/[,\s]/g, ''));
    if (String(form.amount).trim() === '' || !Number.isFinite(amount) || amount < 0) next.amount = 'أدخل السعر بالأرقام';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const body = { title: form.title.trim(), amount, period: form.period.trim(), badge: form.badge.trim(), note: form.note.trim(), isActive: form.isActive };
      const result = item ? await adminApi.updatePricingItem(section.id, item.id, body) : await adminApi.createPricingItem(section.id, body);
      onSaved(result.section, item ? 'تم حفظ البند' : 'تمت إضافة البند');
    } catch (error) {
      const fields = apiFieldErrors(error);
      setErrors(fields);
      if (!Object.keys(fields).length) toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      title={item ? 'تعديل البند' : `إضافة بند إلى: ${section?.title ?? ''}`}
      onClose={onClose}
      busy={saving}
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
        <TextInput label="اسم الخدمة" required maxLength={200} value={form.title} onChange={(e) => set('title')(e.target.value)} error={errors.title} data-autofocus />
        <div className="adm-form__grid">
          <TextInput
            label="السعر"
            required
            inputMode="decimal"
            dir="ltr"
            placeholder="4000"
            value={form.amount}
            onChange={(e) => set('amount')(e.target.value)}
            error={errors.amount}
            maxLength={12}
          />
          <TextInput label="الفترة" hint="مثل: شهريًا، سنويًا، ربع سنوي. فارغ = مرة واحدة." maxLength={40} value={form.period} onChange={(e) => set('period')(e.target.value)} error={errors.period} />
        </div>
        {section?.layout === 'cards' ? (
          <TextInput label="شارة مميزة" hint="مثل: الأكثر طلبًا. فارغ = بدون شارة." maxLength={40} value={form.badge} onChange={(e) => set('badge')(e.target.value)} error={errors.badge} />
        ) : null}
        <TextInput label="ملاحظة (اختياري)" multiline rows={2} maxLength={300} value={form.note} onChange={(e) => set('note')(e.target.value)} error={errors.note} />
        <Switch checked={form.isActive} onChange={set('isActive')} label="مفعّل" description="البند غير المفعّل لا يظهر في الموقع والتطبيق." />
      </form>
    </Dialog>
  );
}

/** One section with its items. */
function SectionCard({ section, index, count, currency, busy, onMove, onToggle, onEdit, onDelete, onAddItem, onEditItem, onDeleteItem, onToggleItem, onMoveItem }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="adm-card adm-stack">
      <div className="adm-card__head adm-price-head">
        <span className="adm-row adm-price-head__info">
          <span className="adm-stack adm-stack--sm">
            <IconButton icon="arrow_upward" label={`نقل ${section.title} لأعلى`} onClick={() => onMove(index, -1)} disabled={busy || index === 0} />
            <IconButton icon="arrow_downward" label={`نقل ${section.title} لأسفل`} onClick={() => onMove(index, 1)} disabled={busy || index === count - 1} />
          </span>
          <Icon name={section.icon} size={22} />
          <span className="adm-stack adm-stack--sm adm-price-head__copy">
            <strong>{section.title}</strong>
            <span className="adm-row adm-row--wrap">
              {section.isActive ? <Chip tone="success">مفعّل</Chip> : <Chip tone="muted">غير مفعّل</Chip>}
              <Chip tone="navy">{section.layout === 'cards' ? 'بطاقات' : 'قائمة'}</Chip>
              <Chip tone="muted">{`${section.items.length.toLocaleString('ar-EG')} بند`}</Chip>
            </span>
          </span>
        </span>
        <span className="adm-row adm-row--wrap adm-price-head__tools">
          <Switch checked={section.isActive} onChange={() => onToggle(section)} label="ظاهر" disabled={busy} />
          <IconButton icon="edit" label={`تعديل ${section.title}`} onClick={() => onEdit(section)} />
          <IconButton icon="delete" label={`حذف ${section.title}`} variant="danger" onClick={() => onDelete(section)} />
          <IconButton icon={open ? 'expand_less' : 'expand_more'} label={open ? 'إخفاء البنود' : 'عرض البنود'} onClick={() => setOpen((v) => !v)} aria-expanded={open} />
        </span>
      </div>
      {open ? (
        <div className="adm-stack">
          {section.items.length === 0 ? <p className="adm-muted">لا توجد بنود في هذا القسم بعد. القسم بدون بنود مفعّلة لا يظهر للزوار.</p> : null}
          {section.items.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table adm-table--static adm-table--cards">
                <thead>
                  <tr>
                    <th scope="col">الترتيب</th>
                    <th scope="col">الخدمة</th>
                    <th scope="col">السعر</th>
                    <th scope="col">الحالة</th>
                    <th scope="col">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {section.items.map((item, itemIndex) => (
                    <tr key={item.id}>
                      <td data-label="الترتيب">
                        <span className="adm-row">
                          <IconButton icon="arrow_upward" label={`نقل ${item.title} لأعلى`} onClick={() => onMoveItem(section, itemIndex, -1)} disabled={busy || itemIndex === 0} />
                          <IconButton
                            icon="arrow_downward"
                            label={`نقل ${item.title} لأسفل`}
                            onClick={() => onMoveItem(section, itemIndex, 1)}
                            disabled={busy || itemIndex === section.items.length - 1}
                          />
                        </span>
                      </td>
                      <td className="adm-table__main">
                        <span className="adm-stack adm-stack--sm">
                          <span>{item.title}</span>
                          {item.badge ? <Chip tone="orange">{item.badge}</Chip> : null}
                        </span>
                      </td>
                      <td data-label="السعر" style={{ whiteSpace: 'nowrap' }}>{[formatPrice(item.amount, currency), item.period].filter(Boolean).join(' ')}</td>
                      <td data-label="الحالة">
                        <Switch checked={item.isActive} onChange={() => onToggleItem(section, item)} label={item.isActive ? 'ظاهر' : 'مخفي'} disabled={busy} />
                      </td>
                      <td data-label="إجراءات">
                        <span className="adm-row">
                          <IconButton icon="edit" label={`تعديل ${item.title}`} onClick={() => onEditItem(section, item)} />
                          <IconButton icon="delete" label={`حذف ${item.title}`} variant="danger" onClick={() => onDeleteItem(section, item)} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <span>
            <Button variant="secondary" icon="add" onClick={() => onAddItem(section)}>
              إضافة بند
            </Button>
          </span>
        </div>
      ) : null}
    </article>
  );
}

export default function AdminPricingPage() {
  const toast = useToast();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [busy, setBusy] = useState(false);
  const [sectionDialog, setSectionDialog] = useState(null); // { section: object | null }
  const [itemDialog, setItemDialog] = useState(null); // { section, item: object | null }
  const [confirm, setConfirm] = useState(null); // { kind: 'section', section } | { kind: 'item', section, item }
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    adminApi
      .pricing()
      .then((data) => setState({ status: 'success', data, error: null }))
      .catch((error) => setState((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  useEffect(load, [load]);

  const sections = state.data?.sections ?? [];
  const currency = state.data?.settings?.currency ?? '';

  /** Puts a section returned by the API in place (or appends a new one) and refreshes the public cache. */
  const applySection = (section) => {
    setState((s) => {
      const list = s.data.sections;
      const exists = list.some((entry) => entry.id === section.id);
      return { ...s, data: { ...s.data, sections: exists ? list.map((entry) => (entry.id === section.id ? section : entry)) : [...list, section] } };
    });
    invalidatePricing();
  };

  const run = async (action, success) => {
    setBusy(true);
    try {
      await action();
      invalidatePricing();
      if (success) toast.success(success);
    } catch (error) {
      toast.error(error?.message || 'تعذر تنفيذ العملية');
      load();
    } finally {
      setBusy(false);
    }
  };

  const moveSection = (index, delta) => {
    const ids = sections.map((section) => section.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run(async () => {
      const data = await adminApi.reorderPricingSections(ids);
      setState({ status: 'success', data, error: null });
    });
  };

  const moveItem = (section, index, delta) => {
    const ids = section.items.map((item) => item.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run(async () => applySection((await adminApi.reorderPricingItems(section.id, ids)).section));
  };

  const toggleSection = (section) =>
    void run(
      async () => applySection((await adminApi.updatePricingSection(section.id, { isActive: !section.isActive })).section),
      section.isActive ? 'تم إخفاء القسم' : 'تم تفعيل القسم',
    );

  const toggleItem = (section, item) =>
    void run(
      async () => applySection((await adminApi.updatePricingItem(section.id, item.id, { isActive: !item.isActive })).section),
      item.isActive ? 'تم إخفاء البند' : 'تم تفعيل البند',
    );

  const remove = async () => {
    const target = confirm;
    setDeleting(true);
    try {
      if (target.kind === 'section') {
        await adminApi.deletePricingSection(target.section.id);
        setState((s) => ({ ...s, data: { ...s.data, sections: s.data.sections.filter((entry) => entry.id !== target.section.id) } }));
        toast.success('تم حذف القسم');
      } else {
        applySection((await adminApi.deletePricingItem(target.section.id, target.item.id)).section);
        toast.success('تم حذف البند');
      }
      invalidatePricing();
      setConfirm(null);
    } catch (error) {
      toast.error(error?.message || 'تعذر الحذف');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="إدارة الأسعار"
      subtitle="أقسام وأسعار صفحة «أسعارنا» على الموقع والتطبيق"
      actions={
        <>
          <a title="فتح صفحة أسعارنا على الموقع في نافذة جديدة" className="adm-btn adm-btn--ghost" href={ROUTES.pricing} target="_blank" rel="noopener noreferrer">
            <Icon name="open_in_new" size={18} />
            صفحة الأسعار
          </a>
          <Button icon="add" onClick={() => setSectionDialog({ section: null })} disabled={!state.data}>
            إضافة قسم
          </Button>
        </>
      }>
      {state.status === 'loading' && !state.data ? <CardsSkeleton count={4} lines={2} label="جارٍ تحميل الأسعار" /> : null}
      {state.status === 'error' && !state.data ? <ErrorState error={state.error} onRetry={load} /> : null}

      {state.data ? (
        <div className="adm-stack">
          <SettingsCard
            key={JSON.stringify(state.data.settings)}
            settings={state.data.settings}
            toast={toast}
            onSaved={(settings) => {
              setState((s) => ({ ...s, data: { ...s.data, settings } }));
              invalidatePricing();
            }}
          />
          {sections.length === 0 ? (
            <EmptyState
              icon="payments"
              title="لا توجد أقسام أسعار"
              text="أضف قسماً ثم بنوده لتظهر في صفحة «أسعارنا»."
              action={
                <Button icon="add" onClick={() => setSectionDialog({ section: null })}>
                  إضافة قسم
                </Button>
              }
            />
          ) : (
            sections.map((section, index) => (
              <SectionCard
                key={section.id}
                section={section}
                index={index}
                count={sections.length}
                currency={currency}
                busy={busy}
                onMove={moveSection}
                onToggle={toggleSection}
                onEdit={(entry) => setSectionDialog({ section: entry })}
                onDelete={(entry) => setConfirm({ kind: 'section', section: entry })}
                onAddItem={(entry) => setItemDialog({ section: entry, item: null })}
                onEditItem={(entry, item) => setItemDialog({ section: entry, item })}
                onDeleteItem={(entry, item) => setConfirm({ kind: 'item', section: entry, item })}
                onToggleItem={toggleItem}
                onMoveItem={moveItem}
              />
            ))
          )}
        </div>
      ) : null}

      <SectionDialog
        open={Boolean(sectionDialog)}
        section={sectionDialog?.section ?? null}
        toast={toast}
        onClose={() => setSectionDialog(null)}
        onSaved={(section, message) => {
          applySection(section);
          setSectionDialog(null);
          toast.success(message);
        }}
      />

      <ItemDialog
        open={Boolean(itemDialog)}
        section={itemDialog?.section ?? null}
        item={itemDialog?.item ?? null}
        toast={toast}
        onClose={() => setItemDialog(null)}
        onSaved={(section, message) => {
          applySection(section);
          setItemDialog(null);
          toast.success(message);
        }}
      />

      <Dialog
        open={Boolean(confirm)}
        title={confirm?.kind === 'section' ? 'حذف القسم؟' : 'حذف البند؟'}
        description={
          confirm?.kind === 'section'
            ? `سيُحذف قسم "${confirm.section.title}" وكل بنوده (${confirm.section.items.length.toLocaleString('ar-EG')}) نهائياً من الموقع والتطبيق. لإخفائه مؤقتاً أوقف تفعيله بدلاً من الحذف.`
            : confirm
              ? `سيُحذف "${confirm.item.title}" نهائياً من الموقع والتطبيق.`
              : ''
        }
        onClose={() => setConfirm(null)}
        busy={deleting}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)} disabled={deleting}>
              إلغاء
            </Button>
            <Button variant="danger" icon="delete" onClick={remove} busy={deleting}>
              حذف نهائياً
            </Button>
          </>
        }
      />

      {toast.element}
    </AdminLayout>
  );
}
