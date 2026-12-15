import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { invalidateCalculators } from '../../features/calculators/calculators-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { calculatorPagePath, ROUTES } from '../../routes/routeConfig.js';
import { OutcomesReview, QuestionsEditor } from './components/AdvisorEditors.jsx';
import { IconPicker } from './components/AdminPickers.jsx';
import { Button, CardsSkeleton, Chip, Dialog, ErrorState, IconButton, Switch, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';
import { ContentEditor, ErrorList, RulesEditor } from './components/CalculatorEditors.jsx';

/**
 * "إدارة الآلة الحاسبة": the calculator system of the website (/calculator) and the mobile app, both
 * read from /api/calculators, so a change here shows on both at their next load.
 *  - نصوص الصفحة الرئيسية: title, intro, disclaimer, the message shown for outputs pending approval.
 *  - The three pages: title, description, icon, shown / hidden, order.
 *  - Each calculator: title, labels, shown / hidden, enabled / disabled, order, and by kind:
 *      tax rules (draft, then publish), reference content, advisor questions and the approval of
 *      the workbook's conflicting outputs; review notes, original formulas and "restore".
 */

/**
 * Kinds the Dashboard no longer manages: "situation" is the workbook's quick health check question
 * ("الفحص الصحي السريع لشركتك ... سؤال الوضع الحالي"), retired on 2026-12-15. The backend no longer
 * lists it; this also keeps it out of the list with an older backend. The Home quick health check
 * is a separate feature.
 */
const RETIRED_KINDS = new Set(['situation']);
const withoutRetired = (data) => ({ ...data, pages: (data.pages ?? []).map((page) => ({ ...page, tools: page.tools.filter((tool) => !RETIRED_KINDS.has(tool.kind)) })) });

const KIND_LABELS = {
  simplified_tax: 'حاسبة ضريبية',
  withholding_tax: 'حاسبة ضريبية',
  vat: 'حاسبة ضريبية',
  situation: 'سؤال الوضع الحالي',
  advisor: 'مستشار',
  entity_comparison: 'مرجع',
  tax_calendar: 'مرجع',
};

/** Labels of each kind's texts (the backend accepts exactly these keys). */
const TEXT_LABELS = {
  simplified_tax: { inputLabel: 'نص حقل رقم الأعمال', rateLabel: 'نص نتيجة النسبة', taxLabel: 'نص نتيجة الضريبة' },
  withholding_tax: { amountLabel: 'نص حقل قيمة الفاتورة', typeLabel: 'نص قائمة نوع التعامل', rateLabel: 'نص نتيجة النسبة', withheldLabel: 'نص قيمة الضريبة المستقطعة', netLabel: 'نص صافي المبلغ' },
  vat: { amountLabel: 'نص حقل قيمة الفاتورة', categoryLabel: 'نص قائمة الفئة', rateLabel: 'نص نتيجة النسبة', vatLabel: 'نص قيمة الضريبة', totalLabel: 'نص الإجمالي' },
  situation: { heading: 'العنوان', questionLabel: 'نص السؤال' },
  advisor: { recommendationLabel: 'عنوان التوصية', feeLabel: 'عنوان الأتعاب', documentsLabel: 'عنوان المستندات' },
  entity_comparison: { criterionHeader: 'عنوان عمود أوجه المقارنة' },
  tax_calendar: { obligationHeader: 'عنوان عمود الالتزام', deadlineHeader: 'عنوان عمود الموعد', detailsHeader: 'عنوان عمود التفاصيل' },
};

const SETTINGS_FIELDS = [
  { key: 'title', label: 'عنوان الصفحة الرئيسية', max: 120 },
  { key: 'intro', label: 'نص المقدمة', max: 600, multiline: true },
  { key: 'disclaimer', label: 'التنبيه أسفل النتائج', max: 600, multiline: true },
  { key: 'pendingMessage', label: 'الرسالة بدلاً من النتيجة غير المعتمدة', max: 400, multiline: true, hint: 'تظهر للزوار مكان أي توصية أو أتعاب أو مستندات لم تُعتمد بعد.' },
];

function SettingsCard({ settings, onSaved, toast }) {
  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = SETTINGS_FIELDS.some(({ key }) => (form[key] ?? '') !== (settings[key] ?? ''));

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      const result = await adminApi.saveCalculatorSettings(Object.fromEntries(SETTINGS_FIELDS.map(({ key }) => [key, form[key] ?? ''])));
      onSaved(result.settings);
      toast.success('تم حفظ النصوص');
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <details className="adm-card adm-stack adm-disclosure">
      <summary className="adm-card__title">
        نصوص صفحة «الآلة الحاسبة»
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

function PageDialog({ page, onClose, onSaved, toast }) {
  const [form, setForm] = useState(() => ({ title: page?.title ?? '', description: page?.description ?? '', icon: page?.icon ?? 'calculate' }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    setSaving(true);
    try {
      const result = await adminApi.updateCalculatorPage(page.key, { title: form.title.trim(), description: form.description.trim(), icon: form.icon });
      onSaved(result.page);
    } catch (error) {
      setErrors(apiFieldErrors(error));
      if (!Object.keys(apiFieldErrors(error)).length) toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog
      open={Boolean(page)}
      title={`تعديل صفحة: ${page?.title ?? ''}`}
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
      <div className="adm-form">
        <TextInput label="عنوان الصفحة" required maxLength={120} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title} data-autofocus />
        <TextInput label="الوصف" multiline rows={3} maxLength={400} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} error={errors.description} />
        <IconPicker value={form.icon} onChange={(icon) => setForm((f) => ({ ...f, icon }))} error={errors.icon} />
      </div>
    </Dialog>
  );
}

/** Title, description, icon and labels of a tool (saved directly). */
function TextsEditor({ tool, onSaved, toast }) {
  const labels = TEXT_LABELS[tool.kind] ?? {};
  const [form, setForm] = useState(() => ({ title: tool.title, description: tool.description, icon: tool.icon, texts: { ...tool.texts } }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      const result = await adminApi.updateCalculatorTool(tool.key, { title: form.title.trim(), description: form.description.trim(), icon: form.icon, texts: form.texts });
      onSaved(result.tool);
      toast.success('تم الحفظ');
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="adm-stack">
      <ErrorList errors={Object.fromEntries(Object.entries(errors).filter(([key]) => key.startsWith('texts.')))} />
      <div className="adm-form__grid">
        <TextInput label="العنوان" required maxLength={200} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title} />
        <TextInput label="الوصف" maxLength={600} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} error={errors.description} />
        {Object.entries(labels).map(([key, label]) => (
          <TextInput
            key={key}
            label={label}
            maxLength={200}
            value={form.texts[key] ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, texts: { ...f.texts, [key]: e.target.value } }))}
            error={errors[`texts.${key}`]}
          />
        ))}
      </div>
      <IconPicker value={form.icon} onChange={(icon) => setForm((f) => ({ ...f, icon }))} error={errors.icon} />
      <span>
        <Button icon="save" onClick={save} busy={saving}>
          حفظ النصوص
        </Button>
      </span>
    </div>
  );
}

/** Workbook review notes, the original formulas, and "restore the workbook values". */
function ReviewPanel({ tool, workbook, onSaved, toast }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const restore = async () => {
    setBusy(true);
    try {
      const result = await adminApi.restoreCalculatorTool(tool.key);
      onSaved(result.tool, true);
      setConfirm(false);
      toast.success(tool.editMode === 'draft' ? 'استُعيدت قواعد الملف الأصلي كمسودة؛ انشرها لتطبيقها' : 'تمت استعادة قيم الملف الأصلي');
    } catch (error) {
      toast.error(error?.message || 'تعذر الاستعادة');
    } finally {
      setBusy(false);
    }
  };
  const formulas = Object.entries(tool.sourceFormulas ?? {});
  const restoreText = {
    draft: 'تعود النصوص إلى قيم الملف فوراً، وتعود القواعد الضريبية كمسودة لا تُطبق حتى تنشرها.',
    content: 'يعود المحتوى والنصوص إلى قيم الملف فوراً.',
    advisor: 'تعود الأسئلة والخيارات وكل التركيبات إلى نتائج معادلات الملف، وتُحذف كل الأتعاب المعدّلة (ويُسجل ذلك في سجل تعديلات الأتعاب).',
  }[tool.editMode];
  return (
    <div className="adm-stack">
      <div className="adm-card adm-card--warn adm-stack adm-stack--sm">
        <strong>{`ملاحظات مراجعة ملف ${workbook}`}</strong>
        {tool.reviewNotes?.length ? (
          <ul className="adm-simple-list">
            {tool.reviewNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : (
          <p className="adm-muted">لا توجد ملاحظات.</p>
        )}
      </div>
      {formulas.length ? (
        <details className="adm-disclosure adm-card adm-stack">
          <summary className="adm-card__title">المعادلات الأصلية في الملف</summary>
          {formulas.map(([cell, formula]) => (
            <div key={cell} className="adm-stack adm-stack--sm">
              <strong className="adm-table__ltr">{cell}</strong>
              <pre className="adm-calc-formula" dir="ltr">
                {formula}
              </pre>
            </div>
          ))}
        </details>
      ) : null}
      {tool.canRestore ? (
        <div className="adm-stack adm-stack--sm">
          <p className="adm-muted">{restoreText}</p>
          <span>
            <Button variant="danger" icon="restore" onClick={() => setConfirm(true)}>
              استعادة قيم الملف الأصلي
            </Button>
          </span>
        </div>
      ) : null}
      <Dialog
        open={confirm}
        title="استعادة قيم الملف الأصلي؟"
        description={restoreText}
        onClose={() => setConfirm(false)}
        busy={busy}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)} disabled={busy}>
              إلغاء
            </Button>
            <Button variant="danger" icon="restore" onClick={restore} busy={busy}>
              استعادة
            </Button>
          </>
        }
      />
    </div>
  );
}

function ToolDialog({ tool, workbook, limit, onClose, onSaved, toast }) {
  const tabs = [
    { id: 'texts', label: 'العنوان والنصوص', icon: 'edit_note' },
    ...(tool.editMode === 'draft' ? [{ id: 'rules', label: 'القواعد الضريبية', icon: 'percent' }] : []),
    ...(tool.editMode === 'content' ? [{ id: 'content', label: 'المحتوى', icon: 'table' }] : []),
    ...(tool.editMode === 'advisor'
      ? [
          { id: 'questions', label: 'الأسئلة والخيارات', icon: 'quiz' },
          { id: 'outcomes', label: 'النتائج والأتعاب', icon: 'fact_check' },
        ]
      : []),
    { id: 'review', label: 'المراجعة والاستعادة', icon: 'policy' },
  ];
  const [tab, setTab] = useState(tool.editMode === 'advisor' && tool.outcomes?.pendingOutputs ? 'outcomes' : 'texts');
  // Restoring replaces everything: the editors start again from the new values.
  const [revision, setRevision] = useState(0);
  const saved = (next, reset = false) => {
    onSaved(next);
    if (reset) setRevision((r) => r + 1);
  };

  return (
    <Dialog open title={tool.title} description={KIND_LABELS[tool.kind]} onClose={onClose} size="xl">
      <div className="adm-stack">
        <div className="adm-tabs" role="tablist" aria-label="إعدادات الحاسبة">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`calc-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`calc-panel-${t.id}`}
              className={`adm-tabs__tab${tab === t.id ? ' is-active' : ''}`}
              onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={18} />
              {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`calc-panel-${tab}`} aria-labelledby={`calc-tab-${tab}`} key={`${tab}-${revision}`}>
          {tab === 'texts' ? <TextsEditor tool={tool} onSaved={saved} toast={toast} /> : null}
          {tab === 'rules' ? <RulesEditor tool={tool} onSaved={saved} toast={toast} /> : null}
          {tab === 'content' ? <ContentEditor tool={tool} onSaved={saved} toast={toast} /> : null}
          {tab === 'questions' ? <QuestionsEditor tool={tool} limit={limit} onSaved={saved} toast={toast} /> : null}
          {tab === 'outcomes' ? <OutcomesReview tool={tool} onChanged={() => invalidateCalculators()} toast={toast} /> : null}
          {tab === 'review' ? <ReviewPanel tool={tool} workbook={workbook} onSaved={saved} toast={toast} /> : null}
        </div>
      </div>
    </Dialog>
  );
}

function ToolStatus({ tool }) {
  return (
    <span className="adm-row adm-row--wrap">
      <Chip tone="navy">{KIND_LABELS[tool.kind]}</Chip>
      {!tool.isVisible ? <Chip tone="muted">مخفية</Chip> : null}
      {!tool.isEnabled ? <Chip tone="muted">معطلة</Chip> : null}
      {tool.draft ? <Chip tone="orange" icon="edit_note">مسودة غير منشورة</Chip> : null}
      {tool.outcomes?.pendingOutputs ? <Chip tone="orange" icon="pending">{`${tool.outcomes.pendingOutputs.toLocaleString('ar-EG')} نتيجة بدون قيمة`}</Chip> : null}
      {tool.outcomes && !tool.outcomes.pendingOutputs ? <Chip tone="success">معتمدة من المعادلات</Chip> : null}
      {tool.outcomes?.feeOverrides ? <Chip tone="orange" icon="edit">{`${tool.outcomes.feeOverrides.toLocaleString('ar-EG')} أتعاب معدّلة`}</Chip> : null}
    </span>
  );
}

export default function AdminCalculatorsPage() {
  const toast = useToast();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [busy, setBusy] = useState(false);
  const [pageDialog, setPageDialog] = useState(null);
  const [openTool, setOpenTool] = useState(null); // tool key
  const [expanded, setExpanded] = useState({});

  const load = useCallback(() => {
    adminApi
      .calculators()
      .then((data) => setState({ status: 'success', data: withoutRetired(data), error: null }))
      .catch((error) => setState((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  useEffect(load, [load]);

  const pages = state.data?.pages ?? [];
  const tool = openTool ? pages.flatMap((page) => page.tools).find((entry) => entry.key === openTool) : null;

  const applyTool = (next) => {
    setState((s) => ({
      ...s,
      data: { ...s.data, pages: s.data.pages.map((page) => ({ ...page, tools: page.tools.map((entry) => (entry.key === next.key ? next : entry)) })) },
    }));
    invalidateCalculators();
  };
  const applyPage = (next) => {
    setState((s) => ({ ...s, data: { ...s.data, pages: s.data.pages.map((page) => (page.key === next.key ? { ...page, ...next, tools: page.tools } : page)) } }));
    invalidateCalculators();
  };

  const run = async (action, success) => {
    setBusy(true);
    try {
      await action();
      invalidateCalculators();
      if (success) toast.success(success);
    } catch (error) {
      toast.error(error?.message || 'تعذر تنفيذ العملية');
      load();
    } finally {
      setBusy(false);
    }
  };

  const movePage = (index, delta) => {
    const keys = pages.map((page) => page.key);
    const target = index + delta;
    if (target < 0 || target >= keys.length) return;
    [keys[index], keys[target]] = [keys[target], keys[index]];
    void run(async () => setState({ status: 'success', data: await adminApi.reorderCalculatorPages(keys), error: null }), 'تم حفظ الترتيب');
  };
  const moveTool = (page, index, delta) => {
    const keys = page.tools.map((entry) => entry.key);
    const target = index + delta;
    if (target < 0 || target >= keys.length) return;
    [keys[index], keys[target]] = [keys[target], keys[index]];
    void run(async () => setState({ status: 'success', data: await adminApi.reorderCalculatorTools(page.key, keys), error: null }), 'تم حفظ الترتيب');
  };
  const togglePage = (page) =>
    void run(async () => applyPage((await adminApi.updateCalculatorPage(page.key, { isVisible: !page.isVisible })).page), page.isVisible ? 'تم إخفاء الصفحة' : 'تم إظهار الصفحة');
  const toggleTool = (entry, field) =>
    void run(async () => applyTool((await adminApi.updateCalculatorTool(entry.key, { [field]: !entry[field] })).tool), 'تم الحفظ');

  return (
    <AdminLayout
      title="إدارة الآلة الحاسبة"
      subtitle="الحاسبات الضريبية والمستشار المالي والمراجع في الموقع والتطبيق"
      actions={
        <a title="فتح صفحة الآلة الحاسبة على الموقع في نافذة جديدة" className="adm-btn adm-btn--ghost" href={ROUTES.calculator} target="_blank" rel="noopener noreferrer">
          <Icon name="open_in_new" size={18} />
          صفحة الآلة الحاسبة
        </a>
      }>
      {state.status === 'loading' && !state.data ? <CardsSkeleton count={3} lines={3} label="جارٍ تحميل الحاسبات" /> : null}
      {state.status === 'error' && !state.data ? <ErrorState error={state.error} onRetry={load} /> : null}

      {state.data ? (
        <div className="adm-stack">
          <SettingsCard
            key={JSON.stringify(state.data.settings)}
            settings={state.data.settings}
            toast={toast}
            onSaved={(settings) => {
              setState((s) => ({ ...s, data: { ...s.data, settings } }));
              invalidateCalculators();
            }}
          />

          {pages.map((page, index) => {
            const open = expanded[page.key] ?? true;
            return (
              <article key={page.key} className="adm-card adm-stack">
                <div className="adm-card__head adm-price-head">
                  <span className="adm-row adm-price-head__info">
                    <span className="adm-stack adm-stack--sm">
                      <IconButton icon="arrow_upward" label={`نقل ${page.title} لأعلى`} onClick={() => movePage(index, -1)} disabled={busy || index === 0} />
                      <IconButton icon="arrow_downward" label={`نقل ${page.title} لأسفل`} onClick={() => movePage(index, 1)} disabled={busy || index === pages.length - 1} />
                    </span>
                    <Icon name={page.icon} size={22} />
                    <span className="adm-stack adm-stack--sm adm-price-head__copy">
                      <strong>{page.title}</strong>
                      <span className="adm-row adm-row--wrap">
                        {page.isVisible ? <Chip tone="success">ظاهرة</Chip> : <Chip tone="muted">مخفية</Chip>}
                        <Chip tone="muted">{`${page.tools.length.toLocaleString('ar-EG')} عنصر`}</Chip>
                        <a title={`فتح صفحة «${page.title}» على الموقع في نافذة جديدة`} className="adm-link" href={calculatorPagePath(page.key)} target="_blank" rel="noopener noreferrer">
                          عرض الصفحة
                        </a>
                      </span>
                    </span>
                  </span>
                  <span className="adm-row adm-row--wrap adm-price-head__tools">
                    <Switch checked={page.isVisible} onChange={() => togglePage(page)} label="ظاهرة" disabled={busy} />
                    <IconButton icon="edit" label={`تعديل ${page.title}`} onClick={() => setPageDialog(page)} />
                    <IconButton
                      icon={open ? 'expand_less' : 'expand_more'}
                      label={open ? 'إخفاء الحاسبات' : 'عرض الحاسبات'}
                      onClick={() => setExpanded((e) => ({ ...e, [page.key]: !open }))}
                      aria-expanded={open}
                    />
                  </span>
                </div>
                {page.description ? <p className="adm-muted">{page.description}</p> : null}
                {open ? (
                  <div className="adm-table-wrap">
                    <table className="adm-table adm-table--static adm-table--cards">
                      <thead>
                        <tr>
                          <th scope="col">الترتيب</th>
                          <th scope="col">الحاسبة</th>
                          <th scope="col">ظاهرة</th>
                          <th scope="col">مفعّلة</th>
                          <th scope="col">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {page.tools.map((entry, toolIndex) => (
                          <tr key={entry.key}>
                            <td data-label="الترتيب">
                              <span className="adm-row">
                                <IconButton icon="arrow_upward" label={`نقل ${entry.title} لأعلى`} onClick={() => moveTool(page, toolIndex, -1)} disabled={busy || toolIndex === 0} />
                                <IconButton
                                  icon="arrow_downward"
                                  label={`نقل ${entry.title} لأسفل`}
                                  onClick={() => moveTool(page, toolIndex, 1)}
                                  disabled={busy || toolIndex === page.tools.length - 1}
                                />
                              </span>
                            </td>
                            <td className="adm-table__main">
                              <span className="adm-stack adm-stack--sm">
                                <span className="adm-row">
                                  <Icon name={entry.icon} size={18} />
                                  {entry.title}
                                </span>
                                <ToolStatus tool={entry} />
                              </span>
                            </td>
                            <td data-label="ظاهرة">
                              <Switch checked={entry.isVisible} onChange={() => toggleTool(entry, 'isVisible')} label={entry.isVisible ? 'ظاهرة' : 'مخفية'} disabled={busy} />
                            </td>
                            <td data-label="مفعّلة">
                              <Switch checked={entry.isEnabled} onChange={() => toggleTool(entry, 'isEnabled')} label={entry.isEnabled ? 'مفعّلة' : 'معطلة'} disabled={busy} />
                            </td>
                            <td data-label="إجراءات">
                              <Button variant="secondary" icon="tune" onClick={() => setOpenTool(entry.key)}>
                                إدارة
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}

      {pageDialog ? (
        <PageDialog
          key={pageDialog.key}
          page={pageDialog}
          toast={toast}
          onClose={() => setPageDialog(null)}
          onSaved={(next) => {
            applyPage(next);
            setPageDialog(null);
            toast.success('تم حفظ الصفحة');
          }}
        />
      ) : null}

      {tool ? (
        <ToolDialog
          key={tool.key}
          tool={tool}
          workbook={state.data?.workbook ?? ''}
          limit={state.data?.limits?.combinations ?? 600}
          toast={toast}
          onClose={() => {
            setOpenTool(null);
            // Approval counts changed in the dialog: refresh the list.
            load();
          }}
          onSaved={applyTool}
        />
      ) : null}

      {toast.element}
    </AdminLayout>
  );
}
