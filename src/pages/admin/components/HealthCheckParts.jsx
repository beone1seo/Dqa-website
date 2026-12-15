import { useEffect, useMemo, useState } from 'react';

import { Icon } from '../../../design-system/Icon.jsx';
import { ServicePicker } from './AdminPickers.jsx';
import { useServicePaths } from './use-service-paths.js';
import { Button, Chip, SelectInput, TextInput } from './AdminUi.jsx';

/**
 * Visual map of the flow: every question as a card, each answer with an arrow to where it leads.
 * Clicking a "next question" arrow scrolls to that question's card. The start question is marked.
 */
export function FlowMap({ settings, questions, services, warnings, onEdit }) {
  const paths = useServicePaths(services);
  const serviceById = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  const questionById = useMemo(() => new Map(questions.map((q, i) => [q.id, { ...q, number: i + 1 }])), [questions]);
  const startId = settings.startQuestionId && questionById.get(settings.startQuestionId)?.isActive ? settings.startQuestionId : questions.find((q) => q.isActive)?.id;
  const warned = new Set(warnings.filter((w) => w.optionId).map((w) => w.optionId));
  const unreachable = new Set(warnings.filter((w) => w.kind === 'question_unreachable').map((w) => w.questionId));

  const jump = (id) => {
    const element = document.getElementById(`flow-q-${id}`);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    element?.classList.add('is-flash');
    window.setTimeout(() => element?.classList.remove('is-flash'), 1200);
  };

  if (questions.length === 0) return null;

  return (
    <div className="adm-flow">
      {questions.map((question) => {
        const q = questionById.get(question.id);
        return (
          <article key={question.id} id={`flow-q-${question.id}`} className={`adm-flow__q${question.isActive ? '' : ' is-inactive'}${question.id === startId ? ' is-start' : ''}`}>
            <header className="adm-flow__qhead">
              <span className="adm-flow__qnum">س{q.number.toLocaleString('ar-EG')}</span>
              <div className="adm-flow__qcopy">
                <h3>{question.text}</h3>
                <div className="adm-row adm-row--wrap">
                  {question.id === startId ? <Chip tone="orange" icon="flag">سؤال البداية</Chip> : null}
                  {!question.isActive ? <Chip tone="muted" icon="visibility_off">غير مفعّل</Chip> : null}
                  {unreachable.has(question.id) ? <Chip tone="danger" icon="link_off">لا تؤدي إليه أي إجابة</Chip> : null}
                </div>
              </div>
              <Button variant="ghost" icon="edit" onClick={() => onEdit(question)}>
                تعديل
              </Button>
            </header>
            {question.options.length === 0 ? <p className="adm-muted">لا توجد إجابات.</p> : null}
            <ul className="adm-flow__options">
              {question.options.map((option) => {
                const { type, serviceId, questionId } = option.action;
                let target;
                if (type === 'service') {
                  const service = serviceById.get(serviceId);
                  target = (
                    <span className={`adm-flow__target adm-flow__target--service${service?.isActive === false ? ' is-warn' : ''}`} title={paths.get(serviceId)}>
                      <Icon name="account_tree" size={16} />
                      {service ? paths.get(serviceId) : 'خدمة محذوفة'}
                    </span>
                  );
                } else if (type === 'question') {
                  const next = questionById.get(questionId);
                  target = (
                    <button type="button" className="adm-flow__target adm-flow__target--question" onClick={() => next && jump(next.id)}>
                      <Icon name="alt_route" size={16} />
                      {next ? `س${next.number.toLocaleString('ar-EG')}: ${next.text}` : 'سؤال محذوف'}
                    </button>
                  );
                } else if (type === 'emergency') {
                  target = (
                    <span className="adm-flow__target adm-flow__target--emergency">
                      <Icon name="support_agent" size={16} />
                      شاشة الطوارئ
                    </span>
                  );
                } else {
                  target = (
                    <span className="adm-flow__target adm-flow__target--none">
                      <Icon name="block" size={16} />
                      بدون وجهة
                    </span>
                  );
                }
                return (
                  <li key={option.id} className={`adm-flow__option${warned.has(option.id) ? ' is-warn' : ''}`}>
                    <span className="adm-flow__answer">
                      <Icon name={option.icon} size={18} />
                      {option.label}
                    </span>
                    <Icon name="arrow_back" size={18} className="adm-flow__arrow" />
                    {target}
                  </li>
                );
              })}
            </ul>
          </article>
        );
      })}
    </div>
  );
}

const EMERGENCY_ACTIONS = [
  { value: 'contact', label: 'الانتقال إلى نموذج التواصل مع المكتب' },
  { value: 'phone', label: 'اتصال هاتفي' },
  { value: 'whatsapp', label: 'محادثة واتساب' },
  { value: 'url', label: 'فتح رابط' },
  { value: 'service', label: 'فتح خدمة' },
];

/** Screen copy, start question and the emergency screen (content, button text, button action), with a live preview. */
export function HealthCheckSettingsForm({ settings, questions, services, saving, errors, onSave }) {
  const [form, setForm] = useState(settings);
  useEffect(() => {
    const timer = window.setTimeout(() => setForm(settings), 0);
    return () => window.clearTimeout(timer);
  }, [settings]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setEmergency = (patch) => setForm((f) => ({ ...f, emergency: { ...f.emergency, ...patch } }));
  const setAction = (patch) => setForm((f) => ({ ...f, emergency: { ...f.emergency, action: { ...f.emergency.action, ...patch } } }));
  const e = form.emergency;
  const err = errors ?? {};

  const submit = (event) => {
    event.preventDefault();
    onSave({
      title: form.title,
      badge: form.badge,
      heroTitle: form.heroTitle,
      heroText: form.heroText,
      startQuestionId: form.startQuestionId || null,
      emergency: {
        stepLabel: e.stepLabel,
        stepCaption: e.stepCaption,
        eyebrow: e.eyebrow,
        text: e.text,
        buttonText: e.buttonText,
        action: { type: e.action.type, value: e.action.value, serviceId: e.action.type === 'service' ? e.action.serviceId : null },
      },
    });
  };

  return (
    <form className="adm-stack" onSubmit={submit} noValidate>
      <section className="adm-card adm-form">
        <h2 className="adm-card__title">شاشة الفحص</h2>
        <div className="adm-form__grid">
          <TextInput label="عنوان الشاشة" value={form.title} onChange={(ev) => set({ title: ev.target.value })} error={err.title} maxLength={120} />
          <TextInput label="الشارة" hint="مثل: 30 ثانية فقط" value={form.badge} onChange={(ev) => set({ badge: ev.target.value })} error={err.badge} maxLength={60} />
          <TextInput label="عنوان البطاقة التعريفية" value={form.heroTitle} onChange={(ev) => set({ heroTitle: ev.target.value })} error={err.heroTitle} maxLength={160} />
          <SelectInput label="سؤال البداية" value={form.startQuestionId ?? ''} onChange={(ev) => set({ startQuestionId: ev.target.value || null })} error={err.startQuestionId}>
            <option value="">أول سؤال مفعّل حسب الترتيب</option>
            {questions.map((q) => (
              <option key={q.id} value={q.id}>
                {q.text}
                {q.isActive ? '' : ' (غير مفعّل)'}
              </option>
            ))}
          </SelectInput>
        </div>
        <TextInput label="نص البطاقة التعريفية" multiline rows={2} value={form.heroText} onChange={(ev) => set({ heroText: ev.target.value })} error={err.heroText} maxLength={400} />
      </section>

      <section className="adm-card adm-form">
        <h2 className="adm-card__title">شاشة الطوارئ</h2>
        <div className="adm-emergency-layout">
          <div className="adm-form">
            <div className="adm-form__grid">
              <TextInput label="عنوان الخطوة" hint="مثل: حالة عاجلة" value={e.stepLabel} onChange={(ev) => setEmergency({ stepLabel: ev.target.value })} maxLength={60} />
              <TextInput label="وصف الخطوة" value={e.stepCaption} onChange={(ev) => setEmergency({ stepCaption: ev.target.value })} maxLength={120} />
            </div>
            <TextInput label="السطر العلوي" value={e.eyebrow} onChange={(ev) => setEmergency({ eyebrow: ev.target.value })} error={err['emergency.eyebrow']} maxLength={160} />
            <TextInput label="نص الشاشة" multiline rows={2} value={e.text} onChange={(ev) => setEmergency({ text: ev.target.value })} error={err['emergency.text']} maxLength={500} />
            <TextInput label="نص الزر" value={e.buttonText} onChange={(ev) => setEmergency({ buttonText: ev.target.value })} error={err['emergency.buttonText']} maxLength={120} />
            <SelectInput label="إجراء الزر" value={e.action.type} onChange={(ev) => setAction({ type: ev.target.value })} error={err['emergency.action.type']}>
              {EMERGENCY_ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </SelectInput>
            {e.action.type === 'phone' || e.action.type === 'whatsapp' ? (
              <TextInput
                label="رقم الهاتف"
                hint="بالصيغة الدولية، مثل +201001234567"
                dir="ltr"
                inputMode="tel"
                value={e.action.value}
                onChange={(ev) => setAction({ value: ev.target.value })}
                error={err['emergency.action.value']}
                maxLength={20}
              />
            ) : null}
            {e.action.type === 'url' ? (
              <TextInput label="الرابط" dir="ltr" placeholder="https://" value={e.action.value} onChange={(ev) => setAction({ value: ev.target.value })} error={err['emergency.action.value']} maxLength={500} />
            ) : null}
            {e.action.type === 'service' ? (
              <ServicePicker label="الخدمة" services={services} value={e.action.serviceId} onChange={(serviceId) => setAction({ serviceId })} error={err['emergency.action.serviceId']} />
            ) : null}
          </div>
          <div className="adm-preview" aria-label="معاينة شاشة الطوارئ">
            <span className="adm-preview__label">معاينة</span>
            <div className="adm-preview__card">
              <div className="adm-preview__row">
                <span className="adm-preview__icon">
                  <Icon name="support_agent" size={22} />
                </span>
                <div>
                  <p className="adm-preview__eyebrow">{e.eyebrow || 'السطر العلوي'}</p>
                  <p className="adm-preview__text">{e.text || 'نص شاشة الطوارئ'}</p>
                </div>
              </div>
              <span className="adm-preview__cta">
                <Icon name="call" size={18} />
                {e.buttonText || 'نص الزر'}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="adm-sticky-actions">
        <Button icon="save" busy={saving} onClick={submit}>
          حفظ الإعدادات
        </Button>
      </div>
    </form>
  );
}
