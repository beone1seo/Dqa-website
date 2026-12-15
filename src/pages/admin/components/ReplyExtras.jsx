import { useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { useContactInfo } from '../../../features/contact/contact-store.js';
import { REPLY_DESTINATIONS } from '../contactLabels.js';
import { ServicePicker } from './AdminPickers.jsx';
import { Chip, SelectInput, Switch, TextInput } from './AdminUi.jsx';

/**
 * What an admin reply can carry besides its text: the page the customer opens from it, and an
 * appointment (date, time, place, Google Maps link). Shared by contact conversations and requests.
 */

/** Today in Egypt (the appointment's time zone), YYYY-MM-DD. */
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

let servicesRequest = null;
/** The catalogue for the service destinations, read once per visit of the Dashboard. */
function useServices(needed) {
  const [services, setServices] = useState([]);
  useEffect(() => {
    if (!needed) return undefined;
    let active = true;
    servicesRequest ??= adminApi.services().then((data) => data.services ?? []);
    servicesRequest
      .then((list) => active && setServices(list))
      .catch(() => {
        servicesRequest = null;
      });
    return () => {
      active = false;
    };
  }, [needed]);
  return services;
}

/**
 * @param {{ extras: ReturnType<typeof useReplyExtras>, requests: { id: string, number: string, statusLabel: string, serviceTitle?: string | null }[],
 *   registered?: boolean, fallback: string }} props `fallback`: what opens without a destination
 */
export function ReplyExtrasFields({ extras, requests, registered = true, fallback }) {
  const { target, setTarget, appointment, setAppointment, errors, option } = extras;
  const services = useServices(Boolean(option?.service));
  const address = useContactInfo().data?.address;
  const change = (name) => (event) => setAppointment((value) => ({ ...value, [name]: event.target.value }));

  return (
    <>
      {registered ? (
        <>
          <SelectInput
            label="وجهة يفتحها العميل (اختياري)"
            hint={
              option?.appOnly
                ? `هذه الشاشة موجودة في التطبيق فقط: الإشعار على الموقع يفتح ${fallback}.`
                : option
                  ? 'الإشعار يفتح هذه الوجهة مباشرة، ويظهر زر لها داخل الرسالة.'
                  : `بدون وجهة: الإشعار يفتح ${fallback}.`
            }
            value={target.screen}
            onChange={(event) => setTarget({ serviceId: null, requestId: '', screen: event.target.value })}
            error={errors.screen}>
            <option value="">بدون وجهة</option>
            {REPLY_DESTINATIONS.filter((item) => !item.request || requests.length).map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </SelectInput>
          {option?.service ? (
            <ServicePicker
              label={option.service === 'required' ? 'الخدمة' : 'الخدمة (اختياري)'}
              services={services.filter((service) => service.isActive)}
              value={target.serviceId}
              onChange={(serviceId) => setTarget((t) => ({ ...t, serviceId }))}
              allowNone={option.service === 'optional'}
              error={errors.serviceId}
            />
          ) : null}
          {option?.request ? (
            <SelectInput label="الطلب" value={target.requestId} onChange={(event) => setTarget((t) => ({ ...t, requestId: event.target.value }))} error={errors.requestId}>
              <option value="">اختر الطلب…</option>
              {requests.map((request) => (
                <option key={request.id} value={request.id}>
                  {[request.number, request.serviceTitle, request.statusLabel].filter(Boolean).join(' — ')}
                </option>
              ))}
            </SelectInput>
          ) : null}
        </>
      ) : null}

      <Switch
        checked={appointment.on}
        onChange={(on) => setAppointment((value) => ({ ...value, on, ...(on && !value.location && address && { location: address.text, mapUrl: address.mapUrl ?? '' }) }))}
        label="إضافة موعد"
        description="يصل للعميل إشعار بالتاريخ والوقت والمكان مع رابط الموقع."
      />
      {appointment.on ? (
        <div className="adm-appointment">
          <div className="adm-form__grid">
            <TextInput label="تاريخ الموعد" required type="date" min={today()} dir="ltr" value={appointment.date} onChange={change('date')} error={errors.date} />
            <TextInput label="وقت الموعد" required type="time" dir="ltr" value={appointment.time} onChange={change('time')} error={errors.time} />
          </div>
          <TextInput label="المكان" required maxLength={300} placeholder="مثال: مكتب دقة، الدور الثالث" value={appointment.location} onChange={change('location')} error={errors.location} />
          <TextInput
            label="رابط خرائط جوجل (اختياري)"
            type="url"
            dir="ltr"
            maxLength={500}
            placeholder="https://maps.app.goo.gl/…"
            hint="يظهر للعميل كزر «عرض الموقع على الخريطة»."
            value={appointment.mapUrl}
            onChange={change('mapUrl')}
            error={errors.mapUrl}
          />
        </div>
      ) : null}
    </>
  );
}

/** The extras of a sent message, in the conversation. */
export function MessageExtras({ message }) {
  const { destination, appointment } = message;
  return (
    <>
      {appointment ? (
        <p className="adm-appointment-line">
          <Icon name="event_available" size={18} />
          <span>
            {appointment.dateLabel} - {appointment.timeLabel} - {appointment.location}
            {appointment.mapUrl ? (
              <>
                {' '}
                <a title="فتح موقع الموعد على خرائط Google في نافذة جديدة" className="adm-link" href={appointment.mapUrl} target="_blank" rel="noopener noreferrer">
                  الموقع على الخريطة
                </a>
              </>
            ) : null}
          </span>
        </p>
      ) : null}
      {destination ? (
        <div className="adm-row adm-row--wrap">
          <Chip tone="navy" icon="open_in_new">
            {destination.label}
          </Chip>
        </div>
      ) : null}
    </>
  );
}
