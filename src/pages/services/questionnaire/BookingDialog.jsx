import { useEffect, useId, useRef, useState } from 'react';

import { isApiClientError } from '../../../api/index.js';
import { requestsApi } from '../../../api/requests/index.js';
import { FormAlert } from '../../../components/shared/AuthBits.jsx';
import { PhoneInput, SelectField, TextArea, TextField } from '../../../components/ui/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { useAuthForm } from '../../../hooks/useAuthForm.js';
import { BOOKING_NOTES_MAX, bookingSchema, hasBookingDetails } from '../../../utils/booking-schemas.js';
import { newClientKey } from '../../../utils/client-key.js';
import { COMPANY_ROLES, localPhone } from '../../../utils/profile-schemas.js';
import { Modal } from '../../documents/DocumentsBits.jsx';

const METHOD_ICONS = { call: 'call', whatsapp: 'chat', office: 'event_available' };
const EMPTY_DETAILS = { fullName: '', companyRole: '', phone: '', governorate: '', companyName: '', description: '' };
const ROLE_OPTIONS = [{ value: '', label: 'اختر صفتك في الشركة' }, ...COMPANY_ROLES];

/** The answers no longer match the questions (an admin changed them): they have to be answered again. */
const STALE = new Set(['QUESTIONNAIRE_CHANGED', 'QUESTIONNAIRE_INCOMPLETE', 'QUESTIONNAIRE_UNAVAILABLE']);

/**
 * Final popup of a service's questions (reference: dqa_web (1).html): how the customer wants to be
 * contacted, then the required details that are not known yet. Confirming creates the request.
 */
export function BookingDialog({ open, flow, answers, onClose, onCreated, onChanged }) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} busy={busy}>
      <Booking titleId={titleId} flow={flow} answers={answers} busy={busy} setBusy={setBusy} onClose={onClose} onCreated={onCreated} onChanged={onChanged} />
    </Modal>
  );
}

function Booking({ titleId, flow, answers, busy, setBusy, onClose, onCreated, onChanged }) {
  const { contactMethods, title } = flow.popup;
  const [method, setMethod] = useState(contactMethods.length === 1 ? contactMethods[0].value : '');
  const [defaults, setDefaults] = useState(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(null);
  const [stale, setStale] = useState(false);
  const attempt = useRef({ content: '', key: '' });

  // Details known from the account and earlier requests. Without them everything is asked.
  useEffect(() => {
    let active = true;
    requestsApi
      .profileDefaults()
      .then(({ profile }) => active && setDefaults(profile))
      .catch(() => active && setDefaults({}));
    return () => {
      active = false;
    };
  }, []);

  /** Throws the API error (the details form shows it on its fields). */
  const send = async ({ description, ...details }) => {
    const known = Object.fromEntries(Object.entries({ ...defaults, ...details }).filter(([, value]) => value));
    const body = { serviceId: flow.service.id, answers, contactPreference: method, profile: known, ...(description && { description }) };
    // The same request sent again (a retry after a lost answer) keeps its key: saved once.
    const content = JSON.stringify(body);
    if (attempt.current.content !== content) attempt.current = { content, key: newClientKey() };
    setBusy(true);
    try {
      const { request } = await requestsApi.createFromQuestionnaire({ clientKey: attempt.current.key, ...body });
      onCreated(request);
    } catch (failure) {
      if (isApiClientError(failure) && STALE.has(failure.code)) setStale(true);
      throw failure;
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setError(null);
    if (!hasBookingDetails(defaults)) return setAsking(true);
    try {
      return await send({});
    } catch (failure) {
      // Something the server does not accept in the saved details: let the customer correct it.
      if (failure?.status === 422) setAsking(true);
      return setError(failure?.message ?? 'تعذر إرسال الطلب، حاول مرة أخرى');
    }
  };

  const head = (
    <div className="mydocs-modal__head">
      <h2 id={titleId} className="mydocs-modal__title">
        {asking ? 'بيانات التواصل' : title}
      </h2>
      <button type="button" className="mydocs-close" aria-label="إغلاق" onClick={onClose} disabled={busy}>
        <Icon name="close" size={18} />
      </button>
    </div>
  );

  if (stale) {
    return (
      <>
        {head}
        <FormAlert message={error ?? 'تم تحديث أسئلة هذه الخدمة، يرجى الإجابة عليها مرة أخرى'} />
        <button type="button" className="qst-btn qst-btn--primary" onClick={onChanged}>
          <Icon name="refresh" size={20} />
          تحديث الأسئلة
        </button>
      </>
    );
  }

  if (asking) {
    return (
      <>
        {head}
        <DetailsForm defaults={defaults} error={error} onBack={() => setAsking(false)} onSend={send} />
      </>
    );
  }

  return (
    <>
      {head}
      <div className="qst-methods" role="radiogroup" aria-labelledby={titleId}>
        {contactMethods.map((item) => {
          const selected = item.value === method;
          return (
            <button key={item.value} type="button" role="radio" aria-checked={selected} className={`qst-method${selected ? ' is-selected' : ''}`} onClick={() => setMethod(item.value)} disabled={busy}>
              <Icon name={METHOD_ICONS[item.value] ?? 'support_agent'} size={22} />
              <span>{item.label}</span>
              <Icon name={selected ? 'check_circle' : 'radio_button_unchecked'} size={22} className="qst-option__mark" />
            </button>
          );
        })}
      </div>
      <FormAlert message={error} />
      <button type="button" className="qst-btn qst-btn--primary" onClick={() => void confirm()} disabled={!method || !defaults || busy} aria-busy={busy || undefined}>
        {busy ? <span className="dqa-spinner" aria-hidden="true" /> : null}
        {busy ? 'جارٍ الإرسال...' : 'تأكيد'}
      </button>
      {hasBookingDetails(defaults) ? (
        <button type="button" className="mydocs-link qst-methods__more" onClick={() => setAsking(true)} disabled={!method || busy}>
          تعديل بيانات التواصل أو إضافة ملاحظات
        </button>
      ) : null}
    </>
  );
}

function DetailsForm({ defaults, error, onBack, onSend }) {
  const { field, submit, submitting, formError } = useAuthForm({
    schema: bookingSchema,
    defaultValues: {
      ...EMPTY_DETAILS,
      ...Object.fromEntries(Object.keys(EMPTY_DETAILS).flatMap((name) => (defaults?.[name] ? [[name, defaults[name]]] : []))),
      phone: localPhone(defaults?.phone),
    },
    apiFields: Object.keys(EMPTY_DETAILS),
    onValid: async (values) => {
      try {
        await onSend(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value.trim()])));
      } catch (failure) {
        // "profile.phone" belongs to the form's phone field.
        for (const [name, message] of Object.entries(failure?.fieldErrors ?? {})) failure.fieldErrors[name.replace(/^profile\./, '')] = message;
        throw failure;
      }
    },
  });
  return (
    <form className="qst-details" onSubmit={submit} noValidate>
      <p className="mydocs-muted">محتاجين البيانات دي عشان فريق دقة يقدر يتواصل معاك ويجهز طلبك.</p>
      <TextField label="الاسم بالكامل" autoComplete="name" maxLength={120} {...field('fullName')} />
      <PhoneInput label="رقم الموبايل" placeholder="01XXXXXXXXX" {...field('phone')} />
      <SelectField label="صفتك في الشركة" options={ROLE_OPTIONS} {...field('companyRole')} />
      <TextField label="المحافظة" autoComplete="address-level1" maxLength={60} {...field('governorate')} />
      <TextField label="اسم الشركة (اختياري)" autoComplete="organization" maxLength={120} {...field('companyName')} />
      <TextArea label="ملاحظات (اختياري)" rows={3} maxLength={BOOKING_NOTES_MAX} {...field('description')} />
      <FormAlert message={formError ?? error} />
      <div className="qst-details__actions">
        <button type="submit" className="qst-btn qst-btn--primary" disabled={submitting} aria-busy={submitting || undefined}>
          {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : null}
          {submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب'}
        </button>
        <button type="button" className="qst-btn qst-btn--outline" onClick={onBack} disabled={submitting}>
          السابق
        </button>
      </div>
    </form>
  );
}
