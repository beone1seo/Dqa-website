import { useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { FLOW_ACTIONS } from '../flowActions.js';
import { IconPicker, ServicePicker } from './AdminPickers.jsx';
import { Button, Chip, Dialog, IconButton, SelectInput, Switch, TextInput } from './AdminUi.jsx';
import { PricePicker } from './IndicativePriceField.jsx';
import { formatPrice, usePriceOptions } from './indicative-price-utils.js';

/**
 * Editing the questions of a service ("أسئلة الخدمات"): the question dialog, the instant messages of
 * an answer, and the settings of the flow. Everything is stored by the backend; the website and the
 * app show it on their next load.
 */

const TONES = [
  { value: 'result', label: 'النتيجة / الترشيح' },
  { value: 'info', label: 'معلومة' },
  { value: 'warning', label: 'تنبيه مهم' },
  { value: 'legal', label: 'معلومة قانونية' },
  { value: 'duration', label: 'المدة المتوقعة' },
  { value: 'help', label: 'دور مكتب دقة' },
];

const CONTACT_METHODS = [
  { value: 'call', label: 'مكالمة تليفونية' },
  { value: 'whatsapp', label: 'رسالة واتساب' },
  { value: 'office', label: 'حجز ميعاد في المكتب' },
];

const newKey = () => String(Math.random());
const moved = (list, index, step) => {
  const target = index + step;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

/** Blocks are edited with their points as lines of text. */
const blocksToForm = (blocks) => blocks.map((block) => ({ key: newKey(), tone: block.tone, title: block.title, text: block.text, lines: block.items.join('\n') }));
const blocksToApi = (blocks) =>
  blocks.map(({ tone, title, text, lines }) => ({
    tone,
    title,
    text,
    items: lines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  }));
const newBlock = (tone = 'result') => ({ key: newKey(), tone, title: '', text: '', lines: '' });

const optionToForm = (option) => ({
  key: option.id,
  id: option.id,
  label: option.label,
  description: option.description,
  icon: option.icon,
  isActive: option.isActive,
  blocks: blocksToForm(option.blocks),
  action: { ...option.action },
  priceItemId: option.priceItemId ?? null,
});
const newOption = () => ({ key: newKey(), label: '', description: '', icon: 'check_circle', isActive: true, blocks: [], action: { type: 'finish', questionId: null, serviceId: null }, priceItemId: null });

const actionToApi = ({ type, questionId, serviceId }) => {
  if (type === 'question') return { type, questionId };
  return type === 'service' ? { type, serviceId } : { type };
};

function FormAlert({ children }) {
  return children ? (
    <p className="adm-alert" role="alert">
      <Icon name="error" size={18} /> {children}
    </p>
  ) : null;
}

/** Messages shown to the customer: type, title, text and points (one per line). */
export function BlocksEditor({ title, hint, blocks, onChange, errors = {}, prefix }) {
  const set = (index, patch) => onChange(blocks.map((block, i) => (i === index ? { ...block, ...patch } : block)));
  return (
    <div className="adm-blocks">
      <div className="adm-options__head">
        <div>
          <p className="adm-field__label">{title}</p>
          {hint ? <p className="adm-field__hint">{hint}</p> : null}
        </div>
        <Button variant="ghost" icon="add" onClick={() => onChange([...blocks, newBlock(blocks.length ? 'info' : 'result')])} disabled={blocks.length >= 8}>
          إضافة رسالة
        </Button>
      </div>
      {blocks.map((block, index) => {
        const error = errors[`${prefix}.${index}.text`] ?? errors[`${prefix}.${index}.title`] ?? errors[`${prefix}.${index}`];
        return (
          <div key={block.key} className={`adm-block adm-block--${block.tone}`}>
            <div className="adm-block__head">
              <SelectInput aria-label="نوع الرسالة" value={block.tone} onChange={(event) => set(index, { tone: event.target.value })}>
                {TONES.map((tone) => (
                  <option key={tone.value} value={tone.value}>
                    {tone.label}
                  </option>
                ))}
              </SelectInput>
              <div className="adm-row">
                <IconButton icon="arrow_upward" label="لأعلى" onClick={() => onChange(moved(blocks, index, -1))} disabled={index === 0} />
                <IconButton icon="arrow_downward" label="لأسفل" onClick={() => onChange(moved(blocks, index, 1))} disabled={index === blocks.length - 1} />
                <IconButton icon="delete" label="حذف الرسالة" variant="danger" onClick={() => onChange(blocks.filter((_, i) => i !== index))} />
              </div>
            </div>
            <TextInput label="العنوان" value={block.title} onChange={(event) => set(index, { title: event.target.value })} maxLength={500} />
            <TextInput label="النص" multiline rows={2} value={block.text} onChange={(event) => set(index, { text: event.target.value })} error={error} maxLength={2500} />
            <TextInput label="النقاط (كل نقطة في سطر)" multiline rows={3} value={block.lines} onChange={(event) => set(index, { lines: event.target.value })} error={errors[`${prefix}.${index}.items`]} />
          </div>
        );
      })}
    </div>
  );
}

/** Add / edit a question with its answers, their instant messages and what each one leads to. */
export function FlowQuestionDialog({ serviceId, question, questions, services, icons, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    question
      ? { text: question.text, hint: question.hint, stage: question.stage, isActive: question.isActive, options: question.options.map(optionToForm) }
      : { text: '', hint: '', stage: '', isActive: true, options: [newOption(), newOption()] },
  );
  const [openKey, setOpenKey] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const prices = usePriceOptions();

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setOption = (index, patch) => setForm((f) => ({ ...f, options: f.options.map((option, i) => (i === index ? { ...option, ...patch } : option)) }));
  const others = questions.filter((item) => item.id !== question?.id);

  const fail = (found, message) => {
    setErrors(found);
    setFormError(message);
    const first = Object.keys(found).map((key) => /^options\.(\d+)\./.exec(key)?.[1]).find(Boolean);
    if (first !== undefined) setOpenKey(form.options[Number(first)]?.key ?? null);
  };

  const submit = async () => {
    const found = {};
    if (!form.text.trim()) found.text = 'نص السؤال مطلوب';
    form.options.forEach((option, index) => {
      if (!option.label.trim()) found[`options.${index}.label`] = 'نص الإجابة مطلوب';
      if (option.action.type === 'question' && !option.action.questionId) found[`options.${index}.action.questionId`] = 'اختر السؤال التالي';
      if (option.action.type === 'service' && !option.action.serviceId) found[`options.${index}.action.serviceId`] = 'اختر الخدمة';
      option.blocks.forEach((block, i) => {
        if (![block.title, block.text, block.lines].some((value) => value.trim())) found[`options.${index}.blocks.${i}.text`] = 'اكتب نص الرسالة';
      });
    });
    if (Object.keys(found).length) return fail(found, 'راجع الحقول المظللة');

    const body = {
      text: form.text,
      hint: form.hint,
      stage: form.stage,
      isActive: form.isActive,
      options: form.options.map(({ id, label, description, icon, isActive, blocks, action, priceItemId }) => ({
        ...(id && { id }),
        label,
        description,
        icon,
        isActive,
        blocks: blocksToApi(blocks),
        // A reference to an "أسعارنا" item only (null = no price); the amount stays in the price list.
        priceItemId: priceItemId ?? null,
        action: actionToApi(action),
      })),
    };
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      const flow = question ? await adminApi.updateFlowQuestion(serviceId, question.id, body) : await adminApi.createFlowQuestion(serviceId, body);
      return onSaved(flow, question ? 'تم حفظ السؤال' : 'تمت إضافة السؤال');
    } catch (error) {
      setSaving(false);
      return fail(error?.fieldErrors ?? {}, error?.message || 'تعذر الحفظ');
    }
  };

  return (
    <Dialog
      open
      size="xl"
      title={question ? 'تعديل السؤال' : 'سؤال جديد'}
      description="حدد لكل إجابة الرسالة الفورية التي تظهر للعميل، وما يحدث بعدها."
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button icon="save" busy={saving} onClick={() => void submit()}>
            حفظ
          </Button>
        </>
      }>
      <div className="adm-form">
        <FormAlert>{formError}</FormAlert>
        <TextInput label="نص السؤال" required value={form.text} onChange={(event) => set({ text: event.target.value })} error={errors.text} maxLength={400} data-autofocus />
        <div className="adm-form__grid">
          <TextInput label="توضيح تحت السؤال" value={form.hint} onChange={(event) => set({ hint: event.target.value })} error={errors.hint} maxLength={600} />
          <TextInput label="اسم المرحلة" hint="يظهر أعلى السؤال، مثل: طبيعة النشاط" value={form.stage} onChange={(event) => set({ stage: event.target.value })} error={errors.stage} maxLength={80} />
        </div>
        <Switch checked={form.isActive} onChange={(isActive) => set({ isActive })} label="السؤال مفعّل" description="السؤال غير المفعّل لا يظهر، والإجابات التي تؤدي إليه تنهي الأسئلة." />

        <div className="adm-options">
          <div className="adm-options__head">
            <h3 className="adm-card__title">الإجابات ({form.options.length.toLocaleString('ar-EG')})</h3>
            <Button
              variant="secondary"
              icon="add"
              onClick={() => {
                const option = newOption();
                set({ options: [...form.options, option] });
                setOpenKey(option.key);
              }}
              disabled={form.options.length >= 20}>
              إضافة إجابة
            </Button>
          </div>
          {form.options.map((option, index) => (
            <OptionEditor
              key={option.key}
              option={option}
              index={index}
              count={form.options.length}
              open={openKey === option.key}
              onToggle={() => setOpenKey(openKey === option.key ? null : option.key)}
              onChange={(patch) => setOption(index, patch)}
              onMove={(step) => setForm((f) => ({ ...f, options: moved(f.options, index, step) }))}
              onRemove={() => setForm((f) => ({ ...f, options: f.options.filter((_, i) => i !== index) }))}
              questions={others}
              services={services}
              serviceId={serviceId}
              icons={icons}
              errors={errors}
              prices={prices}
            />
          ))}
        </div>
      </div>
    </Dialog>
  );
}

/** The linked price of an answer as a chip (name and amount), or why it shows nothing. */
function AnswerPriceChip({ priceItemId, prices }) {
  if (!priceItemId || prices.status !== 'success') return null;
  const item = prices.options.find((option) => option.id === priceItemId);
  if (!item) return <Chip tone="danger" icon="error">السعر المرتبط محذوف</Chip>;
  return (
    <Chip tone={item.available ? 'orange' : 'muted'} icon="sell" title={item.section}>
      {item.label} — {formatPrice(item)}
      {item.available ? '' : ' (غير ظاهر)'}
    </Chip>
  );
}

function OptionEditor({ option, index, count, open, onToggle, onChange, onMove, onRemove, questions, services, serviceId, icons, errors, prices }) {
  const { action } = option;
  const prefix = `options.${index}`;
  const priceError = errors[`${prefix}.priceItemId`];
  const setAction = (patch) => onChange({ action: { ...action, ...patch } });
  return (
    <fieldset className={`adm-option${option.isActive ? '' : ' adm-option--none'}`}>
      <legend className="adm-option__legend">
        <span className="adm-option__num">{(index + 1).toLocaleString('ar-EG')}</span>
        الإجابة
      </legend>
      <div className="adm-option__tools">
        <IconButton icon={option.isActive ? 'visibility' : 'visibility_off'} label={option.isActive ? 'إيقاف الإجابة' : 'تفعيل الإجابة'} onClick={() => onChange({ isActive: !option.isActive })} />
        <IconButton icon="arrow_upward" label="لأعلى" onClick={() => onMove(-1)} disabled={index === 0} />
        <IconButton icon="arrow_downward" label="لأسفل" onClick={() => onMove(1)} disabled={index === count - 1} />
        <IconButton icon="delete" label="حذف الإجابة" variant="danger" onClick={onRemove} />
      </div>
      <TextInput label="نص الإجابة" required value={option.label} onChange={(event) => onChange({ label: event.target.value })} error={errors[`${prefix}.label`]} maxLength={400} />

      <div className="adm-field">
        <span className="adm-field__label">بعد اختيار الإجابة ورسالتها</span>
        <div className="adm-segmented" role="radiogroup" aria-label="بعد اختيار الإجابة">
          {FLOW_ACTIONS.map((item) => (
            <button key={item.type} type="button" role="radio" aria-checked={action.type === item.type} className={`adm-segmented__item${action.type === item.type ? ' is-active' : ''}`} onClick={() => setAction({ type: item.type })}>
              <Icon name={item.icon} size={16} />
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {action.type === 'question' ? (
        <SelectInput label="السؤال التالي" value={action.questionId ?? ''} onChange={(event) => setAction({ questionId: event.target.value || null })} error={errors[`${prefix}.action.questionId`]}>
          <option value="" disabled>
            {questions.length ? 'اختر سؤالاً…' : 'أضف سؤالاً آخر أولاً'}
          </option>
          {questions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.text}
              {item.isActive ? '' : ' (غير مفعّل)'}
            </option>
          ))}
        </SelectInput>
      ) : null}
      {action.type === 'service' ? (
        <ServicePicker label="الخدمة" services={services} value={action.serviceId} onChange={(id) => setAction({ serviceId: id })} excludeIds={new Set([serviceId])} error={errors[`${prefix}.action.serviceId`]} />
      ) : null}

      {option.priceItemId ? (
        <div className="adm-row adm-row--wrap adm-option__price">
          <span className="adm-field__hint">سعر الإجابة:</span>
          <AnswerPriceChip priceItemId={option.priceItemId} prices={prices} />
        </div>
      ) : null}
      {priceError && !open ? (
        <p className="adm-field__error" role="alert">
          {priceError}
        </p>
      ) : null}

      <button type="button" className="adm-option__more" aria-expanded={open} onClick={onToggle}>
        <Icon name={open ? 'expand_less' : 'expand_more'} size={20} />
        {option.blocks.length ? `الرسائل الفورية (${option.blocks.length.toLocaleString('ar-EG')}) والسعر والوصف والأيقونة` : 'إضافة رسالة فورية أو سعر أو وصف أو أيقونة'}
      </button>
      {open ? (
        <>
          <div className="adm-form__grid">
            <TextInput label="وصف مختصر" value={option.description} onChange={(event) => onChange({ description: event.target.value })} error={errors[`${prefix}.description`]} maxLength={600} />
            <IconPicker value={option.icon} onChange={(icon) => onChange({ icon })} icons={icons} error={errors[`${prefix}.icon`]} />
          </div>
          <BlocksEditor title="الرسائل الفورية" hint="تظهر للعميل فور اختيار هذه الإجابة، وفي صفحة النتيجة." blocks={option.blocks} onChange={(blocks) => onChange({ blocks })} errors={errors} prefix={`${prefix}.blocks`} />
          <div className="adm-answer-price">
            <PricePicker
              label="سعر هذه الإجابة (اختياري)"
              hint="يُختار من «أسعارنا» فقط، ويظهر للعميل بجانب الإجابة بعد اختيارها. يتحدث تلقائياً عند تعديل السعر في «إدارة الأسعار»."
              emptyLabel="بدون سعر"
              onlyAvailable
              value={option.priceItemId}
              onChange={(priceItemId) => onChange({ priceItemId })}
              error={priceError}
              options={prices.options}
              status={prices.status}
            />
            {option.priceItemId ? (
              <div>
                <Button variant="ghost" icon="link_off" onClick={() => onChange({ priceItemId: null })}>
                  إزالة السعر
                </Button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </fieldset>
  );
}

/** Texts and behaviour of the whole flow: introduction, first question, result page, button and popup. */
export function FlowSettingsForm({ flow, onSave }) {
  const { settings, defaults, questions } = flow;
  const [form, setForm] = useState(() => ({ ...settings, intro: blocksToForm(settings.intro) }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const text = (name) => ({ value: form[name], onChange: (event) => set({ [name]: event.target.value }), error: errors[name] });

  const submit = async (event) => {
    event.preventDefault();
    if (!form.contactMethods.length) return setErrors({ contactMethods: 'اختر طريقة تواصل واحدة على الأقل' });
    setSaving(true);
    const error = await onSave({ ...form, intro: blocksToApi(form.intro) });
    setErrors(error?.fieldErrors ?? {});
    return setSaving(false);
  };

  return (
    <form className="adm-card adm-form" onSubmit={submit} noValidate>
      <Switch checked={form.isActive} onChange={(isActive) => set({ isActive })} label="الأسئلة مفعّلة" description="عند الإيقاف تعرض صفحة الخدمة زر التواصل بدلاً من الأسئلة." />
      <SelectInput label="سؤال البداية" hint="تلقائي = أول سؤال مفعّل في الترتيب." value={form.startQuestionId ?? ''} onChange={(event) => set({ startQuestionId: event.target.value || null })} error={errors.startQuestionId}>
        <option value="">تلقائي</option>
        {questions.map((question) => (
          <option key={question.id} value={question.id}>
            {question.text}
            {question.isActive ? '' : ' (غير مفعّل)'}
          </option>
        ))}
      </SelectInput>
      <BlocksEditor title="مقدمة قبل الأسئلة (اختياري)" hint="خدمة بمقدمة فقط وبدون أسئلة تعرض المقدمة ثم زر الحجز." blocks={form.intro} onChange={(intro) => set({ intro })} errors={errors} prefix="intro" />
      <div className="adm-form__grid">
        <TextInput label="عنوان صفحة النتيجة" placeholder={defaults.resultTitle} maxLength={160} {...text('resultTitle')} />
        <TextInput label="نص زر الحجز" placeholder={defaults.actionLabel} hint="مثل: احجز مع مكتب دقة، احجز استشارتك" maxLength={160} {...text('actionLabel')} />
      </div>
      <TextInput label="نص صفحة النتيجة" multiline rows={2} placeholder={defaults.resultText} maxLength={600} {...text('resultText')} />
      <TextInput label="عنوان نافذة الحجز" placeholder={defaults.popupTitle} maxLength={200} {...text('popupTitle')} />
      <div className="adm-field">
        <span className="adm-field__label">طرق التواصل في نافذة الحجز</span>
        <div className="adm-stack adm-stack--sm">
          {CONTACT_METHODS.map((method) => (
            <Switch
              key={method.value}
              label={method.label}
              checked={form.contactMethods.includes(method.value)}
              onChange={(on) => set({ contactMethods: CONTACT_METHODS.map((item) => item.value).filter((value) => (value === method.value ? on : form.contactMethods.includes(value))) })}
            />
          ))}
        </div>
        {errors.contactMethods ? (
          <p className="adm-field__error" role="alert">
            {errors.contactMethods}
          </p>
        ) : null}
      </div>
      <div className="adm-row">
        <Button type="submit" icon="save" busy={saving}>
          حفظ الإعدادات
        </Button>
      </div>
    </form>
  );
}
