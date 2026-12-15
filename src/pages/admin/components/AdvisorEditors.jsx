import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Button, CardsSkeleton, Chip, Dialog, EmptyState, ErrorState, IconButton, TextInput } from './AdminUi.jsx';
import { formatDate } from './admin-format.js';
import { moveItem } from './calculator-admin-utils.js';
import { ErrorList } from './CalculatorEditors.jsx';

/**
 * Advisors of "إدارة الآلة الحاسبة": their questions / options, and the outputs (recommendation,
 * minimum fee, documents) of every combination of answers. The workbook's visible formulas are the
 * only authoritative source (business decision of 2026-12-14): every output is approved from them,
 * the hidden table is shown only as a historical reference. The fee of each combination can be
 * edited (explicit save, audited, restorable to the formula fee); recommendation and documents are
 * the formula outputs (a text is written only for a combination added here, which has none).
 */

const FIELDS = [
  { key: 'recommendation', label: 'التوصية' },
  { key: 'fee', label: 'الحد الأدنى للأتعاب' },
  { key: 'documents', label: 'المستندات المطلوبة' },
];

/* ------------------------------------------------------------------ questions */

export function QuestionsEditor({ tool, limit, onSaved, toast }) {
  const [questions, setQuestions] = useState(() => structuredClone(tool.config.questions));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [impact, setImpact] = useState(null);

  const setQuestion = (index, patch) => setQuestions((list) => list.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  const setOption = (qIndex, oIndex, label) =>
    setQuestion(qIndex, { options: questions[qIndex].options.map((o, i) => (i === oIndex ? { ...o, label } : o)) });
  const combinations = questions.reduce((total, q) => total * Math.max(q.options.length, 1), 1);

  const body = () => questions.map((q) => ({ ...(q.id ? { id: q.id } : {}), label: q.label.trim(), options: q.options.map((o) => ({ ...(o.id ? { id: o.id } : {}), label: o.label.trim() })) }));

  const preview = async () => {
    setBusy(true);
    setErrors({});
    try {
      const result = await adminApi.saveAdvisorQuestions(tool.key, body(), true);
      setImpact(result.impact);
    } catch (error) {
      setErrors(error?.fieldErrors ?? {});
      toast.error(Object.keys(error?.fieldErrors ?? {}).length ? 'راجع الأسئلة والخيارات' : error?.message || 'تعذر الحفظ');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const result = await adminApi.saveAdvisorQuestions(tool.key, body(), false);
      onSaved(result.tool);
      setQuestions(structuredClone(result.tool.config.questions));
      setImpact(null);
      toast.success('تم حفظ الأسئلة');
    } catch (error) {
      setErrors(error?.fieldErrors ?? {});
      toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-stack">
      <p className="adm-muted">
        كل تركيبة من الإجابات لها توصية وأتعاب ومستندات. إضافة خيار تنشئ تركيبات جديدة بدون نتائج (تُكتب في «النتائج والأتعاب»)، وحذف خيار يحذف تركيباته
        واعتماداتها. عدد التركيبات الآن: {combinations.toLocaleString('ar-EG')} (الحد الأقصى {limit.toLocaleString('ar-EG')}).
      </p>
      <ErrorList errors={errors} />
      {questions.map((question, qIndex) => (
        <div key={question.id ?? `new-${qIndex}`} className="adm-card adm-stack adm-calc-entry">
          <div className="adm-row adm-row--wrap adm-calc-entry__head">
            <strong>{`السؤال ${qIndex + 1}`}</strong>
            <span className="adm-row">
              <IconButton icon="arrow_upward" label="نقل السؤال لأعلى" onClick={() => setQuestions((l) => moveItem(l, qIndex, -1))} disabled={qIndex === 0} />
              <IconButton icon="arrow_downward" label="نقل السؤال لأسفل" onClick={() => setQuestions((l) => moveItem(l, qIndex, 1))} disabled={qIndex === questions.length - 1} />
              <IconButton icon="delete" label="حذف السؤال" variant="danger" onClick={() => setQuestions((l) => l.filter((_, i) => i !== qIndex))} disabled={questions.length <= 1} />
            </span>
          </div>
          <TextInput label="نص السؤال" maxLength={200} value={question.label} onChange={(e) => setQuestion(qIndex, { label: e.target.value })} />
          <div className="adm-stack adm-stack--sm">
            {question.options.map((option, oIndex) => (
              <div key={option.id ?? `new-${oIndex}`} className="adm-row adm-calc-option">
                <span className="adm-muted adm-calc-option__num">{oIndex + 1}</span>
                <TextInput maxLength={160} aria-label={`الخيار ${oIndex + 1}`} value={option.label} onChange={(e) => setOption(qIndex, oIndex, e.target.value)} />
                <IconButton icon="arrow_upward" label="نقل الخيار لأعلى" onClick={() => setQuestion(qIndex, { options: moveItem(question.options, oIndex, -1) })} disabled={oIndex === 0} />
                <IconButton icon="arrow_downward" label="نقل الخيار لأسفل" onClick={() => setQuestion(qIndex, { options: moveItem(question.options, oIndex, 1) })} disabled={oIndex === question.options.length - 1} />
                <IconButton icon="delete" label="حذف الخيار" variant="danger" onClick={() => setQuestion(qIndex, { options: question.options.filter((_, i) => i !== oIndex) })} disabled={question.options.length <= 1} />
              </div>
            ))}
          </div>
          <span>
            <Button variant="secondary" icon="add" onClick={() => setQuestion(qIndex, { options: [...question.options, { label: '' }] })}>
              إضافة خيار
            </Button>
          </span>
        </div>
      ))}
      <div className="adm-row adm-row--wrap">
        <Button variant="secondary" icon="add" onClick={() => setQuestions((l) => [...l, { label: '', options: [{ label: '' }] }])} disabled={questions.length >= 5}>
          إضافة سؤال
        </Button>
        <Button icon="save" onClick={preview} busy={busy && !impact}>
          حفظ الأسئلة
        </Button>
      </div>

      <Dialog
        open={Boolean(impact)}
        title="تأكيد تغيير الأسئلة"
        onClose={() => setImpact(null)}
        busy={busy}
        footer={
          <>
            <Button variant="secondary" onClick={() => setImpact(null)} disabled={busy}>
              إلغاء
            </Button>
            <Button icon="save" onClick={save} busy={busy} variant={impact?.removed ? 'danger' : 'primary'}>
              حفظ
            </Button>
          </>
        }>
        {impact ? (
          <ul className="adm-simple-list">
            <li>{`عدد التركيبات بعد الحفظ: ${impact.combinations.toLocaleString('ar-EG')}`}</li>
            <li>{`تركيبات باقية بنتائجها واعتماداتها: ${impact.kept.toLocaleString('ar-EG')}`}</li>
            <li>{`تركيبات جديدة بدون نتائج (تحتاج كتابة واعتماد): ${impact.added.toLocaleString('ar-EG')}`}</li>
            <li className={impact.removed ? 'adm-calc-danger' : undefined}>{`تركيبات ستُحذف مع نتائجها واعتماداتها: ${impact.removed.toLocaleString('ar-EG')}`}</li>
          </ul>
        ) : null}
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ outcomes and fees */

const FEE_ACTIONS = {
  edit: 'تعديل الأتعاب',
  restore: 'استعادة أتعاب المعادلة',
  restore_tool: 'حُذف التعديل باستعادة قيم الملف',
  combination_removed: 'حُذف التعديل بحذف خيار',
};

/**
 * Audit trail of the fee changes (admin, old value, new value, time): of one combination when
 * `outcomeId` is given, otherwise of the whole advisor.
 */
function FeeHistory({ toolKey, outcomeId, revision = 0 }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ key: '', data: null, error: null });
  const requestKey = `${outcomeId ?? ''}:${page}:${revision}`;
  const load = useCallback(() => {
    const key = `${outcomeId ?? ''}:${page}:${revision}`;
    adminApi
      .advisorFeeChanges(toolKey, { page, limit: 10, ...(outcomeId ? { outcome: outcomeId } : {}) })
      .then((data) => setState({ key, data, error: null }))
      .catch((error) => setState((s) => ({ key, data: s.data, error })));
  }, [toolKey, outcomeId, page, revision]);
  useEffect(load, [load]);
  const loading = state.key !== requestKey;
  const data = state.data;

  if (loading && !data) return <CardsSkeleton count={1} lines={2} label="جارٍ تحميل السجل" />;
  if (state.error && !data) return <ErrorState error={state.error} onRetry={load} />;
  if (!data?.items.length) return <p className="adm-muted">لم تُعدّل الأتعاب بعد.</p>;
  return (
    <div className="adm-stack adm-stack--sm">
      <div className="adm-table-wrap">
        <table className="adm-table adm-table--compact adm-table--static">
          <thead>
            <tr>
              <th scope="col">التاريخ</th>
              <th scope="col">المسؤول</th>
              <th scope="col">الإجراء</th>
              {outcomeId ? null : <th scope="col">التركيبة</th>}
              <th scope="col">القيمة السابقة</th>
              <th scope="col">القيمة الجديدة</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.id}>
                <td>{formatDate(item.at, true)}</td>
                <td>{item.admin || '—'}</td>
                <td>{FEE_ACTIONS[item.action] ?? item.action}</td>
                {outcomeId ? null : <td className="adm-calc-history__answers">{item.answers}</td>}
                <td>{item.oldValue ?? '—'}</td>
                <td>{item.newValue ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.pages > 1 ? (
        <div className="adm-pagination">
          <span className="adm-muted">{`صفحة ${data.page.toLocaleString('ar-EG')} من ${data.pages.toLocaleString('ar-EG')}`}</span>
          <span className="adm-row">
            <Button variant="secondary" icon="chevron_right" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1 || loading}>
              السابق
            </Button>
            <Button variant="secondary" icon="chevron_left" onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={data.page >= data.pages || loading}>
              التالي
            </Button>
          </span>
        </div>
      ) : null}
    </div>
  );
}

/** Hidden-table value of an output: historical reference only, never shown to visitors. */
function TableReference({ value }) {
  if (!value.table || !value.conflict) return null;
  return (
    <details className="adm-disclosure adm-calc-history">
      <summary className="adm-muted">قيمة الجدول المخفي (مرجع تاريخي — غير معتمدة ولا تُعرض)</summary>
      <p className="adm-rr-pre adm-muted">{value.table}</p>
    </details>
  );
}

/** Recommendation / documents: the formula output (read-only); a written text only when there is none. */
function OutputText({ field, value, onWrite, busy }) {
  const [text, setText] = useState(null);
  const noFormula = !value.formula;
  return (
    <div className="adm-calc-field">
      <div className="adm-row adm-row--wrap">
        <strong>{field.label}</strong>
        {value.status === 'approved' ? (
          <Chip tone="success" icon="functions">
            {value.source === 'custom' ? 'نص مكتوب (تركيبة مضافة)' : 'من معادلات الملف'}
          </Chip>
        ) : (
          <Chip tone="orange" icon="pending">
            قيد الاعتماد (لا يظهر للزوار)
          </Chip>
        )}
      </div>
      <div className={`adm-calc-source${value.status === 'approved' ? ' is-chosen' : ''}`}>
        <p className="adm-rr-pre">{value.approved || value.formula || <span className="adm-muted">— لا توجد قيمة من المعادلات (تركيبة مضافة) —</span>}</p>
      </div>
      <TableReference value={value} />
      {noFormula ? (
        text !== null ? (
          <div className="adm-stack adm-stack--sm">
            <TextInput label={`نص ${field.label}`} multiline rows={4} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} />
            <span className="adm-row">
              <Button icon="check" onClick={async () => (await onWrite(text)) && setText(null)} busy={busy} disabled={!text.trim()}>
                حفظ واعتماد النص
              </Button>
              <Button variant="ghost" onClick={() => setText(null)}>
                إلغاء
              </Button>
            </span>
          </div>
        ) : (
          <span>
            <Button variant="secondary" icon="edit" onClick={() => setText(value.approved ?? '')} disabled={busy}>
              كتابة النص
            </Button>
          </span>
        )
      ) : null}
    </div>
  );
}

/**
 * The fee of one combination: the original formula fee, the admin fee (if any) shown instead of
 * it, an explicit "save" and "restore the original fee", and the change history.
 */
function FeeEditor({ toolKey, outcome, label, onSaved, toast }) {
  const fee = outcome.fee;
  const [value, setValue] = useState(fee.override ?? fee.original ?? '');
  const [busy, setBusy] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const trimmed = value.trim();
  const current = fee.override ?? fee.original ?? '';
  const dirty = trimmed !== current;

  const act = async (name, action, message) => {
    setBusy(name);
    try {
      const result = await action();
      onSaved(result.outcome);
      setValue(result.outcome.fee.override ?? result.outcome.fee.original ?? '');
      setRevision((r) => r + 1);
      toast.success(result.changed === false ? 'لا يوجد تغيير' : message);
    } catch (error) {
      toast.error(error?.fieldErrors?.fee || error?.message || 'تعذر الحفظ');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="adm-calc-field">
      <div className="adm-row adm-row--wrap">
        <strong>{label}</strong>
        {fee.override ? (
          <Chip tone="orange" icon="edit">
            {`معدّلة من الإدارة${fee.overrideBy ? ` — ${fee.overrideBy}` : ''}${fee.overrideAt ? ` — ${formatDate(fee.overrideAt, true)}` : ''}`}
          </Chip>
        ) : fee.original ? (
          <Chip tone="success" icon="functions">
            الأتعاب الأصلية من معادلات الملف
          </Chip>
        ) : (
          <Chip tone="orange" icon="pending">
            لا توجد أتعاب (لا تظهر للزوار)
          </Chip>
        )}
      </div>
      <div className="adm-grid-2">
        <div className={`adm-calc-source${fee.override ? '' : ' is-chosen'}`}>
          <span className="adm-calc-source__label">الأتعاب الأصلية (معادلات الملف)</span>
          <p className="adm-rr-pre">{fee.original || <span className="adm-muted">— لا توجد —</span>}</p>
        </div>
        <div className={`adm-calc-source${fee.override ? ' is-chosen adm-calc-source--edited' : ''}`}>
          <span className="adm-calc-source__label">الأتعاب المعدّلة (تظهر للزوار بدلاً من الأصلية)</span>
          <p className="adm-rr-pre">{fee.override || <span className="adm-muted">— لم تُعدّل —</span>}</p>
        </div>
      </div>
      <TableReference value={outcome.fields.fee} />
      <TextInput
        label="الأتعاب المعروضة للزوار"
        hint="لا يُطبق التعديل إلا بعد الضغط على «حفظ الأتعاب». التوصية والمستندات لا تتغير."
        maxLength={300}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="adm-row adm-row--wrap">
        <Button icon="save" onClick={() => act('save', () => adminApi.setAdvisorFee(toolKey, outcome.id, trimmed), 'تم حفظ الأتعاب، وتظهر الآن في الموقع والتطبيق')} busy={busy === 'save'} disabled={!dirty || !trimmed || Boolean(busy)}>
          حفظ الأتعاب
        </Button>
        {dirty ? (
          <Button variant="ghost" onClick={() => setValue(current)} disabled={Boolean(busy)}>
            إلغاء التغيير
          </Button>
        ) : null}
        {fee.override ? (
          <Button variant="secondary" icon="restore" onClick={() => act('restore', () => adminApi.restoreAdvisorFee(toolKey, outcome.id), 'تمت استعادة الأتعاب الأصلية')} busy={busy === 'restore'} disabled={Boolean(busy)}>
            استعادة الأتعاب الأصلية
          </Button>
        ) : null}
        <Button variant="ghost" icon="history" onClick={() => setHistoryOpen((o) => !o)} aria-expanded={historyOpen}>
          {historyOpen ? 'إخفاء السجل' : 'سجل التعديلات'}
        </Button>
      </div>
      {historyOpen ? <FeeHistory toolKey={toolKey} outcomeId={outcome.id} revision={revision} /> : null}
    </div>
  );
}

export function OutcomesReview({ tool, onChanged, toast }) {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ key: '', data: null, error: null });
  const [busyId, setBusyId] = useState('');
  const [historyRevision, setHistoryRevision] = useState(0);
  const requestKey = `${status}:${page}`;

  const load = useCallback(() => {
    const key = `${status}:${page}`;
    adminApi
      .advisorOutcomes(tool.key, { status, page, limit: 10 })
      .then((data) => setState({ key, data, error: null }))
      .catch((error) => setState((s) => ({ key, data: s.data, error })));
  }, [tool.key, status, page]);
  useEffect(load, [load]);
  const loading = state.key !== requestKey;

  const replace = (next, summaryDelta = 0) => {
    setState((s) => ({
      ...s,
      data: {
        ...s.data,
        items: s.data.items.map((item) => (item.id === next.id ? next : item)),
        summary: s.data.summary && summaryDelta ? { ...s.data.summary, feeOverrides: Math.max(0, s.data.summary.feeOverrides + summaryDelta) } : s.data.summary,
      },
    }));
    setHistoryRevision((r) => r + 1);
    onChanged();
  };

  const write = async (outcome, field, text) => {
    setBusyId(`${outcome.id}:${field}`);
    try {
      const result = await adminApi.approveAdvisorOutcome(tool.key, outcome.id, { field, source: 'custom', text });
      replace(result.outcome);
      toast.success('تم حفظ النص واعتماده');
      return true;
    } catch (error) {
      toast.error(error?.fieldErrors?.text || error?.fieldErrors?.source || error?.message || 'تعذر الحفظ');
      return false;
    } finally {
      setBusyId('');
    }
  };

  const summary = state.data?.summary ?? tool.outcomes;
  const data = state.data;
  const filters = [
    { value: 'all', label: 'كل التركيبات' },
    { value: 'edited', label: 'أتعاب معدّلة' },
    ...(summary?.pendingOutputs ? [{ value: 'pending', label: 'بدون قيمة (تركيبات مضافة)' }] : []),
  ];

  return (
    <div className="adm-stack">
      {summary ? (
        <div className="adm-row adm-row--wrap">
          <Chip tone="navy">{`${summary.combinations.toLocaleString('ar-EG')} تركيبة`}</Chip>
          <Chip tone={summary.feeOverrides ? 'orange' : 'muted'}>{`${(summary.feeOverrides ?? 0).toLocaleString('ar-EG')} أتعاب معدّلة من الإدارة`}</Chip>
          {summary.pendingOutputs ? <Chip tone="danger">{`${summary.pendingOutputs.toLocaleString('ar-EG')} نتيجة بدون قيمة`}</Chip> : <Chip tone="success">كل النتائج معتمدة من المعادلات</Chip>}
        </div>
      ) : null}
      <p className="adm-muted">
        المعادلات الظاهرة في الملف هي المصدر المعتمد الوحيد للتوصيات والأتعاب والمستندات. الجدول المخفي محفوظ كمرجع تاريخي فقط. يمكن تعديل الأتعاب لكل تركيبة؛
        الأتعاب المعدّلة تظهر للزوار بدلاً من أتعاب المعادلة، ويمكن استعادة الأصلية في أي وقت.
      </p>

      <div className="adm-segmented" role="group" aria-label="تصفية التركيبات">
        {filters.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`adm-segmented__item${status === option.value ? ' is-active' : ''}`}
            aria-pressed={status === option.value}
            onClick={() => {
              setStatus(option.value);
              setPage(1);
            }}>
            {option.label}
          </button>
        ))}
      </div>

      {loading && !data ? <CardsSkeleton count={2} lines={4} label="جارٍ تحميل النتائج" /> : null}
      {state.error && !data ? <ErrorState error={state.error} onRetry={load} /> : null}
      {data && data.items.length === 0 ? <EmptyState icon="check_circle" title={status === 'edited' ? 'لا توجد أتعاب معدّلة' : 'لا توجد تركيبات'} /> : null}

      {data?.items.map((outcome) => (
        <article key={outcome.id} className="adm-card adm-stack">
          <div className="adm-row adm-row--wrap">
            {outcome.answers.map((answer) => (
              <Chip key={answer.questionId} tone="neutral" title={answer.question}>
                {answer.option}
              </Chip>
            ))}
            {outcome.tableRow ? null : <span className="adm-muted">تركيبة مضافة (ليست في الملف)</span>}
          </div>
          <OutputText field={FIELDS[0]} value={outcome.fields.recommendation} busy={busyId === `${outcome.id}:recommendation`} onWrite={(text) => write(outcome, 'recommendation', text)} />
          <FeeEditor
            key={`${outcome.id}:${outcome.fee.override ?? ''}`}
            toolKey={tool.key}
            outcome={outcome}
            label={FIELDS[1].label}
            toast={toast}
            onSaved={(next) => replace(next, (next.fee.override ? 1 : 0) - (outcome.fee.override ? 1 : 0))}
          />
          <OutputText field={FIELDS[2]} value={outcome.fields.documents} busy={busyId === `${outcome.id}:documents`} onWrite={(text) => write(outcome, 'documents', text)} />
        </article>
      ))}

      {data && data.pages > 1 ? (
        <div className="adm-pagination">
          <span className="adm-muted">{`صفحة ${data.page.toLocaleString('ar-EG')} من ${data.pages.toLocaleString('ar-EG')} — ${data.total.toLocaleString('ar-EG')} تركيبة`}</span>
          <span className="adm-row">
            <Button variant="secondary" icon="chevron_right" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1 || loading}>
              السابق
            </Button>
            <Button variant="secondary" icon="chevron_left" onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={data.page >= data.pages || loading}>
              التالي
            </Button>
          </span>
        </div>
      ) : null}

      <details className="adm-disclosure adm-card adm-stack">
        <summary className="adm-card__title">سجل تعديلات الأتعاب لهذا المستشار</summary>
        <FeeHistory toolKey={tool.key} revision={historyRevision} />
      </details>
    </div>
  );
}
