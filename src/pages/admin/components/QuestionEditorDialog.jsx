import { useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { IconPicker, ServicePicker } from './AdminPickers.jsx';
import { Button, Dialog, IconButton, SelectInput, Switch, TextInput } from './AdminUi.jsx';

export const DESTINATIONS = [
  { type: 'service', label: 'فتح خدمة', icon: 'account_tree' },
  { type: 'question', label: 'سؤال آخر', icon: 'alt_route' },
  { type: 'emergency', label: 'شاشة الطوارئ', icon: 'support_agent' },
  { type: 'none', label: 'بدون وجهة', icon: 'block' },
];

const newOption = () => ({ key: crypto.randomUUID?.() ?? String(Math.random()), id: undefined, label: '', description: '', icon: 'folder_open', action: { type: 'service', serviceId: null, questionId: null } });

/**
 * Add / edit a question and its answers. Each answer picks its destination visually: a service
 * or sub-service at any depth, another question (conditional flow), the emergency screen, or
 * nothing yet.
 */
export function QuestionEditorDialog({ open, question, questions, services, onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      setForm(
        question
          ? {
              text: question.text,
              hint: question.hint,
              stepLabel: question.stepLabel,
              stepCaption: question.stepCaption,
              isActive: question.isActive,
              options: question.options.map((o) => ({ ...o, key: o.id, action: { ...o.action } })),
            }
          : { text: '', hint: '', stepLabel: '', stepCaption: '', isActive: true, options: [newOption(), newOption()] },
      );
      setErrors({});
      setFormError(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, question]);

  if (!open || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setOption = (index, patch) =>
    setForm((f) => ({ ...f, options: f.options.map((o, i) => (i === index ? { ...o, ...patch } : o)) }));
  const setAction = (index, patch) =>
    setForm((f) => ({ ...f, options: f.options.map((o, i) => (i === index ? { ...o, action: { ...o.action, ...patch } } : o)) }));
  const moveOption = (index, direction) =>
    setForm((f) => {
      const options = [...f.options];
      const target = index + direction;
      if (target < 0 || target >= options.length) return f;
      [options[index], options[target]] = [options[target], options[index]];
      return { ...f, options };
    });
  const removeOption = (index) => setForm((f) => ({ ...f, options: f.options.filter((_, i) => i !== index) }));

  const otherQuestions = questions.filter((q) => q.id !== question?.id);

  const submit = async () => {
    const nextErrors = {};
    if (!form.text.trim()) nextErrors.text = 'نص السؤال مطلوب';
    form.options.forEach((o, i) => {
      if (!o.label.trim()) nextErrors[`options.${i}.label`] = 'نص الإجابة مطلوب';
      if (o.action.type === 'service' && !o.action.serviceId) nextErrors[`options.${i}.action.serviceId`] = 'اختر الخدمة';
      if (o.action.type === 'question' && !o.action.questionId) nextErrors[`options.${i}.action.questionId`] = 'اختر السؤال';
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('راجع الحقول المظللة');
      return;
    }

    const body = {
      text: form.text,
      hint: form.hint,
      stepLabel: form.stepLabel,
      stepCaption: form.stepCaption,
      isActive: form.isActive,
      options: form.options.map((o) => ({
        ...(o.id && { id: o.id }),
        label: o.label,
        description: o.description,
        icon: o.icon,
        action:
          o.action.type === 'service'
            ? { type: 'service', serviceId: o.action.serviceId }
            : o.action.type === 'question'
              ? { type: 'question', questionId: o.action.questionId }
              : { type: o.action.type },
      })),
    };
    setSaving(true);
    setFormError(null);
    try {
      const result = question ? await adminApi.updateQuestion(question.id, body) : await adminApi.createQuestion(body);
      onSaved(result.question, question ? 'تم حفظ السؤال' : 'تمت إضافة السؤال');
    } catch (error) {
      setErrors(error?.fieldErrors ?? {});
      setFormError(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      size="xl"
      title={question ? 'تعديل السؤال' : 'سؤال جديد'}
      description="حدد لكل إجابة إلى أين تأخذ المستخدم."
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
      <div className="adm-form">
        {formError ? (
          <p className="adm-alert" role="alert">
            <Icon name="error" size={18} /> {formError}
          </p>
        ) : null}
        <TextInput label="نص السؤال" required value={form.text} onChange={(e) => set({ text: e.target.value })} error={errors.text} maxLength={300} data-autofocus />
        <TextInput label="توضيح تحت السؤال" value={form.hint} onChange={(e) => set({ hint: e.target.value })} error={errors.hint} maxLength={400} />
        <div className="adm-form__grid">
          <TextInput label="عنوان الخطوة" hint="فارغ = «الخطوة 1، 2…» تلقائياً" value={form.stepLabel} onChange={(e) => set({ stepLabel: e.target.value })} maxLength={60} />
          <TextInput label="وصف الخطوة" hint="مثل: تحديد وضع شركتك" value={form.stepCaption} onChange={(e) => set({ stepCaption: e.target.value })} maxLength={120} />
        </div>
        <Switch checked={form.isActive} onChange={(isActive) => set({ isActive })} label="السؤال مفعّل" description="السؤال غير المفعّل لا يظهر، والإجابات التي تؤدي إليه تُخفى." />

        <div className="adm-options">
          <div className="adm-options__head">
            <h3 className="adm-card__title">الإجابات ({form.options.length.toLocaleString('ar-EG')})</h3>
            <Button variant="secondary" icon="add" onClick={() => set({ options: [...form.options, newOption()] })} disabled={form.options.length >= 20}>
              إضافة إجابة
            </Button>
          </div>
          {form.options.length === 0 ? <p className="adm-muted">أضف إجابة واحدة على الأقل ليظهر السؤال للمستخدمين.</p> : null}
          {form.options.map((option, index) => (
            <fieldset key={option.key} className={`adm-option adm-option--${option.action.type}`}>
              <legend className="adm-option__legend">
                <span className="adm-option__num">{(index + 1).toLocaleString('ar-EG')}</span>
                الإجابة
              </legend>
              <div className="adm-option__tools">
                <IconButton icon="arrow_upward" label="لأعلى" onClick={() => moveOption(index, -1)} disabled={index === 0} />
                <IconButton icon="arrow_downward" label="لأسفل" onClick={() => moveOption(index, 1)} disabled={index === form.options.length - 1} />
                <IconButton icon="delete" label="حذف الإجابة" variant="danger" onClick={() => removeOption(index)} />
              </div>
              <div className="adm-form__grid">
                <TextInput label="نص الإجابة" required value={option.label} onChange={(e) => setOption(index, { label: e.target.value })} error={errors[`options.${index}.label`]} maxLength={200} />
                <TextInput label="وصف مختصر" value={option.description} onChange={(e) => setOption(index, { description: e.target.value })} maxLength={400} />
              </div>
              <div className="adm-form__grid">
                <IconPicker value={option.icon} onChange={(icon) => setOption(index, { icon })} />
                <div className="adm-field">
                  <span className="adm-field__label">الوجهة عند اختيار الإجابة</span>
                  <div className="adm-segmented" role="radiogroup" aria-label="الوجهة">
                    {DESTINATIONS.map((d) => (
                      <button
                        key={d.type}
                        type="button"
                        role="radio"
                        aria-checked={option.action.type === d.type}
                        className={`adm-segmented__item${option.action.type === d.type ? ' is-active' : ''}`}
                        onClick={() => setAction(index, { type: d.type })}>
                        <Icon name={d.icon} size={16} />
                        {d.label}
                      </button>
                    ))}
                  </div>
                  {option.action.type === 'service' ? (
                    <ServicePicker
                      label="الخدمة أو الخدمة الفرعية"
                      services={services}
                      value={option.action.serviceId}
                      onChange={(serviceId) => setAction(index, { serviceId })}
                      error={errors[`options.${index}.action.serviceId`]}
                    />
                  ) : null}
                  {option.action.type === 'question' ? (
                    <SelectInput
                      label="السؤال التالي"
                      value={option.action.questionId ?? ''}
                      onChange={(e) => setAction(index, { questionId: e.target.value || null })}
                      error={errors[`options.${index}.action.questionId`]}>
                      <option value="" disabled>
                        {otherQuestions.length ? 'اختر سؤالاً…' : 'أضف سؤالاً آخر أولاً'}
                      </option>
                      {otherQuestions.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.text}
                          {q.isActive ? '' : ' (غير مفعّل)'}
                        </option>
                      ))}
                    </SelectInput>
                  ) : null}
                  {option.action.type === 'emergency' ? <p className="adm-field__hint">تعرض شاشة الطوارئ بالنص والزر المحددين في تبويب «شاشة الطوارئ».</p> : null}
                  {option.action.type === 'none' ? <p className="adm-field__hint">الإجابة بدون وجهة لا تظهر للمستخدمين.</p> : null}
                </div>
              </div>
            </fieldset>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
