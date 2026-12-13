import { useState } from 'react';

import { REPLY_DESTINATIONS } from '../contactLabels.js';

const NO_TARGET = { screen: '', serviceId: null, requestId: '' };
const NO_APPOINTMENT = { on: false, date: '', time: '', location: '', mapUrl: '' };


/** State of the extras of one form: `check()` before sending, `body()` for the API, `reset()` after. */
export function useReplyExtras(initialScreen = '') {
  const [target, setTarget] = useState({ ...NO_TARGET, screen: initialScreen });
  const [appointment, setAppointment] = useState(NO_APPOINTMENT);
  const [errors, setErrors] = useState({});
  const option = REPLY_DESTINATIONS.find((item) => item.value === target.screen);

  return {
    target,
    setTarget,
    appointment,
    setAppointment,
    errors,
    option,
    hasAppointment: appointment.on,
    /** Shows what is missing; true when everything is filled in. */
    check() {
      const found = {};
      if (option?.service === 'required' && !target.serviceId) found.serviceId = 'اختر الخدمة';
      if (option?.request && !target.requestId) found.requestId = 'اختر الطلب';
      if (appointment.on) {
        if (!appointment.date) found.date = 'حدد تاريخ الموعد';
        if (!appointment.time) found.time = 'حدد وقت الموعد';
        if (appointment.location.trim().length < 2) found.location = 'اكتب مكان الموعد';
      }
      setErrors(found);
      return Object.keys(found).length === 0;
    },
    body: () => ({
      destination: option
        ? { screen: option.value, ...(option.service && target.serviceId && { serviceId: target.serviceId }), ...(option.request && { requestId: target.requestId }) }
        : null,
      appointment: appointment.on
        ? { date: appointment.date, time: appointment.time, location: appointment.location.trim(), ...(appointment.mapUrl.trim() && { mapUrl: appointment.mapUrl.trim() }) }
        : null,
    }),
    /** Puts the API's field errors on these fields; true when one of them belongs here. */
    applyErrors(fields) {
      const found = Object.fromEntries(
        Object.entries({
          screen: fields.destination,
          serviceId: fields['destination.serviceId'],
          requestId: fields['destination.requestId'],
          date: fields['appointment.date'],
          time: fields['appointment.time'],
          location: fields['appointment.location'],
          mapUrl: fields['appointment.mapUrl'],
        }).filter(([, message]) => message),
      );
      setErrors(found);
      return Object.keys(found).length > 0;
    },
    reset() {
      setTarget({ ...NO_TARGET, screen: initialScreen });
      setAppointment(NO_APPOINTMENT);
      setErrors({});
    },
  };
}
