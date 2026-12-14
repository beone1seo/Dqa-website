import { useState } from 'react';

import { Checkbox } from '../../../components/ui/Checkbox.jsx';
import { Icon } from '../../../design-system/Icon.jsx';
import { Button, IconButton, SelectInput, Switch, TextInput } from './AdminUi.jsx';
import { PricePicker } from './IndicativePriceField.jsx';
import { usePriceOptions } from './indicative-price-utils.js';

const newRule = () => ({ key: `new-${Math.random().toString(36).slice(2)}`, name: '', isActive: true, conditions: [{ questionId: '', optionIds: [] }], result: { type: 'price', itemId: null } });
const fromApi = (pricing) => ({
  rules: (pricing?.rules ?? []).map((rule) => ({ ...rule, key: rule.id })),
  fallback: pricing?.fallback ?? null,
});

/**
 * "السعر الاسترشادي" of a questionnaire's final step: rules over the customer's answers, in priority
 * order (top first), and a fallback. The backend decides the price from the submitted answers:
 * the first active rule whose conditions all hold wins; otherwise the fallback; otherwise none.
 * A decided price that is hidden or deleted in "أسعارنا" shows nothing (no fall through).
 */
export function PricingRulesEditor({ flow, onSave }) {
  const prices = usePriceOptions();
  const [form, setForm] = useState(() => fromApi(flow.pricing));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const questions = flow.questions;
  const byId = new Map(questions.map((question) => [question.id, question]));

  const setRule = (index, patch) => setForm((f) => ({ ...f, rules: f.rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)) }));
  const setCondition = (ruleIndex, conditionIndex, patch) =>
    setRule(ruleIndex, { conditions: form.rules[ruleIndex].conditions.map((condition, i) => (i === conditionIndex ? { ...condition, ...patch } : condition)) });
  const move = (index, step) =>
    setForm((f) => {
      const rules = [...f.rules];
      [rules[index], rules[index + step]] = [rules[index + step], rules[index]];
      return { ...f, rules };
    });

  const submit = async (event) => {
    event.preventDefault();
    const local = {};
    form.rules.forEach((rule, index) => {
      if (!rule.conditions.length) local[`rules.${index}.conditions`] = 'أضف شرطاً واحداً على الأقل';
      rule.conditions.forEach((condition, c) => {
        if (!condition.questionId) local[`rules.${index}.conditions.${c}.questionId`] = 'اختر السؤال';
        else if (!condition.optionIds.length) local[`rules.${index}.conditions.${c}.optionIds`] = 'اختر إجابة واحدة على الأقل';
      });
      if (rule.result.type === 'price' && !rule.result.itemId) local[`rules.${index}.result.itemId`] = 'اختر سعراً من قائمة الأسعار';
    });
    if (form.fallback?.type === 'price' && !form.fallback.itemId) local['fallback.itemId'] = 'اختر سعراً من قائمة الأسعار';
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    const body = {
      rules: form.rules.map((rule) => ({
        ...(rule.id && { id: rule.id }),
        name: rule.name.trim(),
        isActive: rule.isActive,
        conditions: rule.conditions.map((condition) => ({ questionId: condition.questionId, optionIds: condition.optionIds })),
        result: rule.result.type === 'none' ? { type: 'none' } : { type: 'price', itemId: rule.result.itemId },
      })),
      fallback: form.fallback ? (form.fallback.type === 'none' ? { type: 'none' } : { type: 'price', itemId: form.fallback.itemId }) : null,
    };
    const error = await onSave(body);
    setErrors(error?.fieldErrors ?? {});
    setSaving(false);
  };

  const warnings = flow.pricing?.warnings ?? [];
  return (
    <form className="adm-stack" onSubmit={submit} noValidate>
      <section className="adm-card adm-stack">
        <p className="adm-muted">
          يظهر «السعر الاسترشادي» في الخطوة الأخيرة حسب إجابات العميل. تُفحص القواعد المفعّلة من الأعلى للأسفل، وأول قاعدة تتحقق كل شروطها تحدد السعر؛ وإن لم تنطبق أي قاعدة يُستخدم السعر الافتراضي. الأسعار تُختار من «إدارة الأسعار» وتتحدث تلقائياً.
        </p>
        {warnings.length ? (
          <ul className="adm-warnings">
            {warnings.map((warning, index) => (
              <li key={`${warning.kind}-${index}`}>{warning.message}</li>
            ))}
          </ul>
        ) : null}
      </section>

      {form.rules.map((rule, index) => (
        <section key={rule.key} className={`adm-card adm-stack adm-rule${rule.isActive ? '' : ' is-off'}`} aria-label={`القاعدة ${index + 1}`}>
          <div className="adm-row adm-row--wrap adm-rule__head">
            <span className="adm-rule__badge">{(index + 1).toLocaleString('ar-EG')}</span>
            <TextInput label="اسم القاعدة (للإدارة فقط)" value={rule.name} maxLength={120} onChange={(event) => setRule(index, { name: event.target.value })} />
            <Switch checked={rule.isActive} onChange={(isActive) => setRule(index, { isActive })} label="مفعّلة" />
            <div className="adm-row">
              <IconButton icon="arrow_upward" label="رفع الأولوية" onClick={() => move(index, -1)} disabled={index === 0} />
              <IconButton icon="arrow_downward" label="خفض الأولوية" onClick={() => move(index, 1)} disabled={index === form.rules.length - 1} />
              <IconButton icon="delete" label="حذف القاعدة" onClick={() => setForm((f) => ({ ...f, rules: f.rules.filter((_, i) => i !== index) }))} />
            </div>
          </div>

          <div className="adm-stack adm-stack--sm">
            <span className="adm-field__label">الشروط (كلها يجب أن تتحقق)</span>
            {rule.conditions.map((condition, c) => {
              const question = byId.get(condition.questionId);
              return (
                <div key={c} className="adm-rule__condition">
                  <div className="adm-row adm-row--wrap">
                    <SelectInput
                      label="السؤال"
                      value={condition.questionId}
                      error={errors[`rules.${index}.conditions.${c}.questionId`]}
                      onChange={(event) => setCondition(index, c, { questionId: event.target.value, optionIds: [] })}>
                      <option value="">اختر سؤالاً…</option>
                      {questions.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.text}
                          {item.isActive ? '' : ' (غير مفعّل)'}
                        </option>
                      ))}
                    </SelectInput>
                    <IconButton
                      icon="close"
                      label="حذف الشرط"
                      onClick={() => setRule(index, { conditions: rule.conditions.filter((_, i) => i !== c) })}
                    />
                  </div>
                  {question ? (
                    <div className="adm-rule__options" role="group" aria-label="الإجابات التي تحقق الشرط">
                      <span className="adm-muted">الإجابة واحدة من:</span>
                      {question.options.map((option) => (
                        <Checkbox
                          key={option.id}
                          checked={condition.optionIds.includes(option.id)}
                          onChange={(event) =>
                            setCondition(index, c, {
                              optionIds: event.target.checked ? [...condition.optionIds, option.id] : condition.optionIds.filter((id) => id !== option.id),
                            })
                          }>
                          {option.label}
                          {option.isActive ? '' : ' (غير مفعّلة)'}
                        </Checkbox>
                      ))}
                      {errors[`rules.${index}.conditions.${c}.optionIds`] ? <p className="adm-field__error">{errors[`rules.${index}.conditions.${c}.optionIds`]}</p> : null}
                    </div>
                  ) : condition.questionId ? (
                    <p className="adm-alert">هذا السؤال لم يعد موجوداً؛ اختر سؤالاً آخر أو احذف الشرط.</p>
                  ) : null}
                </div>
              );
            })}
            {errors[`rules.${index}.conditions`] ? <p className="adm-field__error">{errors[`rules.${index}.conditions`]}</p> : null}
            <div>
              <Button variant="ghost" icon="add" onClick={() => setRule(index, { conditions: [...rule.conditions, { questionId: '', optionIds: [] }] })} disabled={rule.conditions.length >= 10}>
                إضافة شرط
              </Button>
            </div>
          </div>

          <div className="adm-stack adm-stack--sm">
            <SelectInput label="النتيجة" value={rule.result.type} onChange={(event) => setRule(index, { result: { type: event.target.value, itemId: rule.result.itemId ?? null } })}>
              <option value="price">عرض سعر</option>
              <option value="none">بدون سعر</option>
            </SelectInput>
            {rule.result.type === 'price' ? (
              <PricePicker value={rule.result.itemId} onChange={(itemId) => setRule(index, { result: { type: 'price', itemId } })} error={errors[`rules.${index}.result.itemId`]} options={prices.options} status={prices.status} />
            ) : null}
          </div>
        </section>
      ))}

      <div>
        <Button variant="secondary" icon="add" onClick={() => setForm((f) => ({ ...f, rules: [...f.rules, newRule()] }))} disabled={form.rules.length >= 50 || !questions.length}>
          قاعدة جديدة
        </Button>
        {!questions.length ? <span className="adm-muted"> أضف أسئلة الخدمة أولاً.</span> : null}
      </div>

      <section className="adm-card adm-stack" aria-label="السعر الافتراضي">
        <h3 className="adm-card__title">
          <Icon name="price_check" size={20} /> السعر الافتراضي (عند عدم انطباق أي قاعدة)
        </h3>
        <SelectInput
          label="السعر الافتراضي"
          value={form.fallback ? form.fallback.type : ''}
          onChange={(event) => setForm((f) => ({ ...f, fallback: event.target.value ? { type: event.target.value, itemId: f.fallback?.itemId ?? null } : null }))}>
          <option value="">لا يوجد (لا يظهر سعر)</option>
          <option value="price">عرض سعر</option>
          <option value="none">بدون سعر صراحةً</option>
        </SelectInput>
        {form.fallback?.type === 'price' ? (
          <PricePicker value={form.fallback.itemId} onChange={(itemId) => setForm((f) => ({ ...f, fallback: { type: 'price', itemId } }))} error={errors['fallback.itemId']} options={prices.options} status={prices.status} />
        ) : null}
      </section>

      <div className="adm-row">
        <Button type="submit" icon="save" busy={saving}>
          حفظ قواعد السعر
        </Button>
      </div>
    </form>
  );
}
