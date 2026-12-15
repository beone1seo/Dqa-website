import { useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Button, Chip, Dialog, IconButton, Switch, TextInput } from './AdminUi.jsx';
import { formatDate } from './admin-format.js';
import { moveItem, toPercent } from './calculator-admin-utils.js';

/**
 * "إدارة الآلة الحاسبة" editors of the tax rules (saved as a draft, applied once published) and of
 * the reference content (applied directly). Every value is validated again by the backend.
 */

/** "1.5" -> 0.015; NaN when not a number. */
const fromPercent = (value) => {
  const number = Number(String(value).replace(/[,\s]/g, ''));
  return String(value).trim() === '' || !Number.isFinite(number) ? Number.NaN : Number((number / 100).toFixed(8));
};
const toNumber = (value) => {
  const number = Number(String(value).replace(/[,\s]/g, ''));
  return String(value).trim() === '' || !Number.isFinite(number) ? Number.NaN : number;
};

/** Field errors of the backend ("config.options.0.rate": "...") as a readable list. */
export function ErrorList({ errors }) {
  const entries = Object.entries(errors ?? {});
  if (!entries.length) return null;
  return (
    <div className="adm-alert adm-calc-errors" role="alert">
      <ul>
        {entries.slice(0, 8).map(([field, message]) => (
          <li key={field}>
            {message} <span className="adm-muted adm-table__ltr">({field})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RowTools({ index, count, onMove, onRemove, label }) {
  return (
    <span className="adm-row">
      <IconButton icon="arrow_upward" label={`نقل ${label} لأعلى`} onClick={() => onMove(index, -1)} disabled={index === 0} />
      <IconButton icon="arrow_downward" label={`نقل ${label} لأسفل`} onClick={() => onMove(index, 1)} disabled={index === count - 1} />
      <IconButton icon="delete" label={`حذف ${label}`} variant="danger" onClick={() => onRemove(index)} disabled={count <= 1} />
    </span>
  );
}

/* ------------------------------------------------------------------ tax rules (draft / publish) */

const ruleForm = (kind, config) => {
  if (kind === 'simplified_tax') {
    return {
      bands: config.bands.map((band) => ({ upTo: String(band.upTo), rate: toPercent(band.rate), rateLabel: band.rateLabel })),
      zeroRateLabel: config.zeroRateLabel,
      aboveRateLabel: config.aboveRateLabel,
      aboveMessage: config.aboveMessage,
    };
  }
  if (kind === 'withholding_tax') {
    return { threshold: String(config.threshold), options: config.options.map((o) => ({ id: o.id, label: o.label, rate: toPercent(o.rate), appliesThreshold: o.appliesThreshold })) };
  }
  return { options: config.options.map((o) => ({ id: o.id, label: o.label, rate: toPercent(o.rate) })) };
};

const ruleBody = (kind, form) => {
  if (kind === 'simplified_tax') {
    return {
      bands: form.bands.map((band) => ({ upTo: toNumber(band.upTo), rate: fromPercent(band.rate), rateLabel: band.rateLabel.trim() })),
      zeroRateLabel: form.zeroRateLabel.trim(),
      aboveRateLabel: form.aboveRateLabel.trim(),
      aboveMessage: form.aboveMessage.trim(),
    };
  }
  const options = form.options.map((o) => ({
    ...(o.id ? { id: o.id } : {}),
    label: o.label.trim(),
    rate: fromPercent(o.rate),
    ...(kind === 'withholding_tax' ? { appliesThreshold: Boolean(o.appliesThreshold) } : {}),
  }));
  return kind === 'withholding_tax' ? { threshold: toNumber(form.threshold), options } : { options };
};

/** Read-only view of rules (published, for comparison with the draft). */
function RulesSummary({ kind, config }) {
  if (kind === 'simplified_tax') {
    return (
      <div className="adm-table-wrap">
        <table className="adm-table adm-table--compact adm-table--static">
          <thead>
            <tr>
              <th scope="col">حتى (جنيه)</th>
              <th scope="col">النسبة</th>
              <th scope="col">النص المعروض</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>0 أو أقل</td>
              <td>0</td>
              <td>{config.zeroRateLabel}</td>
            </tr>
            {config.bands.map((band, index) => (
              <tr key={index}>
                <td className="adm-table__ltr">{band.upTo.toLocaleString('en-US')}</td>
                <td className="adm-table__ltr">{toPercent(band.rate)}%</td>
                <td>{band.rateLabel}</td>
              </tr>
            ))}
            <tr>
              <td>أكثر من ذلك</td>
              <td>—</td>
              <td>
                {config.aboveRateLabel} — {config.aboveMessage}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="adm-table-wrap">
      <table className="adm-table adm-table--compact adm-table--static">
        <thead>
          <tr>
            <th scope="col">الخيار</th>
            <th scope="col">النسبة</th>
            {kind === 'withholding_tax' ? <th scope="col">حد {config.threshold.toLocaleString('en-US')} جنيه</th> : null}
          </tr>
        </thead>
        <tbody>
          {config.options.map((option) => (
            <tr key={option.id}>
              <td>{option.label}</td>
              <td className="adm-table__ltr">{toPercent(option.rate)}%</td>
              {kind === 'withholding_tax' ? <td>{option.appliesThreshold ? 'يُطبق (0% حتى الحد)' : 'لا يُطبق'}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RulesEditor({ tool, onSaved, toast }) {
  const kind = tool.kind;
  const [form, setForm] = useState(() => ruleForm(kind, tool.draft ?? tool.config));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState('');
  const [confirmPublish, setConfirmPublish] = useState(false);

  const setOption = (index, key, value) => setForm((f) => ({ ...f, options: f.options.map((o, i) => (i === index ? { ...o, [key]: value } : o)) }));
  const setBand = (index, key, value) => setForm((f) => ({ ...f, bands: f.bands.map((b, i) => (i === index ? { ...b, [key]: value } : b)) }));
  const listKey = kind === 'simplified_tax' ? 'bands' : 'options';
  const moveRow = (index, delta) => setForm((f) => ({ ...f, [listKey]: moveItem(f[listKey], index, delta) }));
  const removeRow = (index) => setForm((f) => ({ ...f, [listKey]: f[listKey].filter((_, i) => i !== index) }));
  const addRow = () =>
    setForm((f) => ({
      ...f,
      [listKey]: [...f[listKey], kind === 'simplified_tax' ? { upTo: '', rate: '', rateLabel: '' } : { label: '', rate: '', appliesThreshold: kind === 'withholding_tax' }],
    }));

  const act = async (name, action, message) => {
    setBusy(name);
    setErrors({});
    try {
      const result = await action();
      onSaved(result.tool);
      toast.success(message);
      return result.tool;
    } catch (error) {
      setErrors(error?.fieldErrors ?? {});
      toast.error(Object.keys(error?.fieldErrors ?? {}).length ? 'راجع القيم المدخلة' : error?.message || 'تعذر الحفظ');
      return null;
    } finally {
      setBusy('');
    }
  };

  const saveDraft = () => act('save', () => adminApi.saveCalculatorDraft(tool.key, ruleBody(kind, form)), 'تم حفظ المسودة، ولن تُطبق حتى تنشرها');
  const discard = async () => {
    const saved = await act('discard', () => adminApi.discardCalculatorDraft(tool.key), 'تم تجاهل المسودة');
    if (saved) setForm(ruleForm(kind, saved.config));
  };
  const publish = async () => {
    const saved = await act('publish', () => adminApi.publishCalculatorDraft(tool.key), 'تم نشر القواعد، وتُطبق الآن في الموقع والتطبيق');
    setConfirmPublish(false);
    if (saved) setForm(ruleForm(kind, saved.config));
  };

  return (
    <div className="adm-stack">
      <div className="adm-row adm-row--wrap">
        {tool.draft ? <Chip tone="orange" icon="edit_note">مسودة غير منشورة — {formatDate(tool.draftUpdatedAt, true)}</Chip> : <Chip tone="success">لا توجد مسودة</Chip>}
        {tool.publishedAt ? <Chip tone="muted">آخر نشر: {formatDate(tool.publishedAt, true)}</Chip> : null}
      </div>
      <p className="adm-muted">
        التعديلات تُحفظ كمسودة ولا تؤثر على أي حساب حتى تُنشر. النسب تُكتب كنسبة مئوية (1.5 = 1.5%). لا تُدخل نسباً أو حدوداً غير معتمدة.
      </p>

      <details className="adm-disclosure adm-card adm-stack">
        <summary className="adm-card__title">القواعد المنشورة حالياً</summary>
        <RulesSummary kind={kind} config={tool.config} />
      </details>

      <ErrorList errors={errors} />

      {kind === 'withholding_tax' ? (
        <TextInput
          label="الحد الذي لا يُخصم حتى قيمته (جنيه)"
          hint="يُطبق فقط على الخيارات المحدد لها تطبيق الحد."
          inputMode="decimal"
          dir="ltr"
          value={form.threshold}
          onChange={(e) => setForm((f) => ({ ...f, threshold: e.target.value }))}
        />
      ) : null}

      <div className="adm-table-wrap">
        <table className="adm-table adm-table--compact adm-table--static adm-calc-grid">
          <thead>
            <tr>
              {kind === 'simplified_tax' ? (
                <>
                  <th scope="col">حتى (جنيه)</th>
                  <th scope="col">النسبة %</th>
                  <th scope="col">النص المعروض للنسبة</th>
                </>
              ) : (
                <>
                  <th scope="col">نص الخيار</th>
                  <th scope="col">النسبة %</th>
                  {kind === 'withholding_tax' ? <th scope="col">يُطبق الحد</th> : null}
                </>
              )}
              <th scope="col">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {kind === 'simplified_tax'
              ? form.bands.map((band, index) => (
                  <tr key={index}>
                    <td>
                      <TextInput dir="ltr" inputMode="decimal" aria-label="الحد الأعلى" value={band.upTo} onChange={(e) => setBand(index, 'upTo', e.target.value)} />
                    </td>
                    <td>
                      <TextInput dir="ltr" inputMode="decimal" aria-label="النسبة" value={band.rate} onChange={(e) => setBand(index, 'rate', e.target.value)} />
                    </td>
                    <td>
                      <TextInput maxLength={60} aria-label="النص المعروض" value={band.rateLabel} onChange={(e) => setBand(index, 'rateLabel', e.target.value)} />
                    </td>
                    <td>
                      <RowTools index={index} count={form.bands.length} onMove={moveRow} onRemove={removeRow} label="الشريحة" />
                    </td>
                  </tr>
                ))
              : form.options.map((option, index) => (
                  <tr key={option.id ?? `new-${index}`}>
                    <td>
                      <TextInput maxLength={160} aria-label="نص الخيار" value={option.label} onChange={(e) => setOption(index, 'label', e.target.value)} />
                    </td>
                    <td>
                      <TextInput dir="ltr" inputMode="decimal" aria-label="النسبة" value={option.rate} onChange={(e) => setOption(index, 'rate', e.target.value)} />
                    </td>
                    {kind === 'withholding_tax' ? (
                      <td>
                        <Switch checked={Boolean(option.appliesThreshold)} onChange={(value) => setOption(index, 'appliesThreshold', value)} label={option.appliesThreshold ? 'نعم' : 'لا'} />
                      </td>
                    ) : null}
                    <td>
                      <RowTools index={index} count={form.options.length} onMove={moveRow} onRemove={removeRow} label="الخيار" />
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      <span>
        <Button variant="secondary" icon="add" onClick={addRow}>
          {kind === 'simplified_tax' ? 'إضافة شريحة' : 'إضافة خيار'}
        </Button>
      </span>

      {kind === 'simplified_tax' ? (
        <div className="adm-form__grid">
          <TextInput label="النص عند رقم أعمال صفر أو أقل" maxLength={60} value={form.zeroRateLabel} onChange={(e) => setForm((f) => ({ ...f, zeroRateLabel: e.target.value }))} />
          <TextInput label="النص فوق آخر شريحة" maxLength={200} value={form.aboveRateLabel} onChange={(e) => setForm((f) => ({ ...f, aboveRateLabel: e.target.value }))} />
          <TextInput label="الرسالة فوق آخر شريحة (بدلاً من قيمة الضريبة)" maxLength={300} multiline rows={2} value={form.aboveMessage} onChange={(e) => setForm((f) => ({ ...f, aboveMessage: e.target.value }))} />
        </div>
      ) : null}

      <div className="adm-row adm-row--wrap">
        <Button icon="save" onClick={saveDraft} busy={busy === 'save'} disabled={Boolean(busy)}>
          حفظ كمسودة
        </Button>
        {tool.draft ? (
          <>
            <Button variant="primary" icon="publish" onClick={() => setConfirmPublish(true)} disabled={Boolean(busy)}>
              نشر المسودة
            </Button>
            <Button variant="ghost" icon="undo" onClick={discard} busy={busy === 'discard'} disabled={Boolean(busy)}>
              تجاهل المسودة
            </Button>
          </>
        ) : null}
      </div>

      <Dialog
        open={confirmPublish}
        title="نشر القواعد الضريبية؟"
        description="ستُطبق قواعد المسودة المحفوظة فوراً على كل الحسابات في الموقع والتطبيق. تأكد أنها معتمدة من المسؤول المختص قبل النشر."
        onClose={() => setConfirmPublish(false)}
        busy={busy === 'publish'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmPublish(false)} disabled={busy === 'publish'}>
              إلغاء
            </Button>
            <Button icon="publish" onClick={publish} busy={busy === 'publish'}>
              نشر الآن
            </Button>
          </>
        }>
        <RulesSummary kind={kind} config={tool.draft ?? tool.config} />
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ reference content (direct) */

const contentForm = (kind, config) => {
  if (kind === 'entity_comparison') return { columns: [...config.columns], rows: config.rows.map((row) => ({ ...row, values: [...row.values] })) };
  if (kind === 'tax_calendar') return { entries: config.entries.map((entry) => ({ ...entry })) };
  return { options: config.options.map((option) => ({ ...option })) };
};

export function ContentEditor({ tool, onSaved, toast }) {
  const kind = tool.kind;
  const [form, setForm] = useState(() => contentForm(kind, tool.config));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      const result = await adminApi.saveCalculatorContent(tool.key, form);
      onSaved(result.tool);
      setForm(contentForm(kind, result.tool.config));
      toast.success('تم حفظ المحتوى، ويظهر الآن في الموقع والتطبيق');
    } catch (error) {
      setErrors(error?.fieldErrors ?? {});
      toast.error(Object.keys(error?.fieldErrors ?? {}).length ? 'راجع القيم المدخلة' : error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const listKey = kind === 'entity_comparison' ? 'rows' : kind === 'tax_calendar' ? 'entries' : 'options';
  const setEntry = (index, key, value) => setForm((f) => ({ ...f, [listKey]: f[listKey].map((entry, i) => (i === index ? { ...entry, [key]: value } : entry)) }));
  const moveRow = (index, delta) => setForm((f) => ({ ...f, [listKey]: moveItem(f[listKey], index, delta) }));
  const removeRow = (index) => setForm((f) => ({ ...f, [listKey]: f[listKey].filter((_, i) => i !== index) }));

  let body;
  if (kind === 'entity_comparison') {
    const setColumn = (index, value) => setForm((f) => ({ ...f, columns: f.columns.map((c, i) => (i === index ? value : c)) }));
    const addColumn = () => setForm((f) => ({ columns: [...f.columns, ''], rows: f.rows.map((row) => ({ ...row, values: [...row.values, ''] })) }));
    const removeColumn = (index) =>
      setForm((f) => ({ columns: f.columns.filter((_, i) => i !== index), rows: f.rows.map((row) => ({ ...row, values: row.values.filter((_, i) => i !== index) })) }));
    const setValue = (rowIndex, column, value) =>
      setForm((f) => ({ ...f, rows: f.rows.map((row, i) => (i === rowIndex ? { ...row, values: row.values.map((v, c) => (c === column ? value : v)) } : row)) }));
    body = (
      <>
        <div className="adm-table-wrap">
          <table className="adm-table adm-table--compact adm-table--static adm-calc-grid">
            <thead>
              <tr>
                <th scope="col">وجه المقارنة</th>
                {form.columns.map((column, index) => (
                  <th key={index} scope="col">
                    <span className="adm-row">
                      <TextInput maxLength={120} aria-label={`اسم الكيان ${index + 1}`} value={column} onChange={(e) => setColumn(index, e.target.value)} />
                      <IconButton icon="delete" label="حذف العمود" variant="danger" onClick={() => removeColumn(index)} disabled={form.columns.length <= 1} />
                    </span>
                  </th>
                ))}
                <th scope="col">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {form.rows.map((row, rowIndex) => (
                <tr key={row.id ?? `new-${rowIndex}`}>
                  <td>
                    <TextInput maxLength={160} aria-label="وجه المقارنة" value={row.criterion} onChange={(e) => setEntry(rowIndex, 'criterion', e.target.value)} />
                  </td>
                  {row.values.map((value, column) => (
                    <td key={column}>
                      <TextInput multiline rows={2} maxLength={300} aria-label={`${row.criterion} — ${form.columns[column]}`} value={value} onChange={(e) => setValue(rowIndex, column, e.target.value)} />
                    </td>
                  ))}
                  <td>
                    <RowTools index={rowIndex} count={form.rows.length} onMove={moveRow} onRemove={removeRow} label="الصف" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="adm-row adm-row--wrap">
          <Button variant="secondary" icon="add" onClick={() => setForm((f) => ({ ...f, rows: [...f.rows, { criterion: '', values: f.columns.map(() => '') }] }))}>
            إضافة صف
          </Button>
          <Button variant="secondary" icon="add" onClick={addColumn} disabled={form.columns.length >= 8}>
            إضافة كيان
          </Button>
        </div>
      </>
    );
  } else if (kind === 'tax_calendar') {
    body = (
      <>
        {form.entries.map((entry, index) => (
          <div key={entry.id ?? `new-${index}`} className="adm-card adm-stack adm-calc-entry">
            <div className="adm-row adm-row--wrap adm-calc-entry__head">
              <strong>{`${index + 1}. ${entry.obligation || 'التزام جديد'}`}</strong>
              <RowTools index={index} count={form.entries.length} onMove={moveRow} onRemove={removeRow} label="الالتزام" />
            </div>
            <div className="adm-form__grid">
              <TextInput label="الالتزام القانوني" maxLength={200} value={entry.obligation} onChange={(e) => setEntry(index, 'obligation', e.target.value)} />
              <TextInput label="الموعد النهائي" maxLength={200} value={entry.deadline} onChange={(e) => setEntry(index, 'deadline', e.target.value)} />
            </div>
            <TextInput label="التفاصيل والعقوبة" multiline rows={2} maxLength={600} value={entry.details} onChange={(e) => setEntry(index, 'details', e.target.value)} />
          </div>
        ))}
        <span>
          <Button variant="secondary" icon="add" onClick={() => setForm((f) => ({ entries: [...f.entries, { obligation: '', deadline: '', details: '' }] }))}>
            إضافة التزام
          </Button>
        </span>
      </>
    );
  } else {
    body = (
      <>
        {form.options.map((option, index) => (
          <div key={option.id ?? `new-${index}`} className="adm-card adm-stack adm-calc-entry">
            <div className="adm-row adm-row--wrap adm-calc-entry__head">
              <strong>{`الخيار ${index + 1}`}</strong>
              <RowTools index={index} count={form.options.length} onMove={moveRow} onRemove={removeRow} label="الخيار" />
            </div>
            <TextInput label="نص الخيار" maxLength={200} value={option.label} onChange={(e) => setEntry(index, 'label', e.target.value)} />
            <TextInput label="الرسالة عند اختياره" multiline rows={2} maxLength={600} value={option.message} onChange={(e) => setEntry(index, 'message', e.target.value)} />
            <Switch checked={Boolean(option.alert)} onChange={(value) => setEntry(index, 'alert', value)} label="تنبيه طوارئ" description="تظهر الرسالة باللون الأحمر كتنبيه." />
          </div>
        ))}
        <span>
          <Button variant="secondary" icon="add" onClick={() => setForm((f) => ({ options: [...f.options, { label: '', message: '', alert: false }] }))}>
            إضافة خيار
          </Button>
        </span>
      </>
    );
  }

  return (
    <div className="adm-stack">
      <p className="adm-muted">المحتوى يُحفظ ويظهر مباشرة في الموقع والتطبيق.</p>
      <ErrorList errors={errors} />
      {body}
      <span>
        <Button icon="save" onClick={save} busy={saving}>
          حفظ المحتوى
        </Button>
      </span>
    </div>
  );
}
