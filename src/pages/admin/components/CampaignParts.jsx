import { useEffect, useId, useRef, useState } from 'react';

import { AdminInput, AdminSelect } from '../../../components/ui/AdminFields.jsx';
import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { usePagesList } from '../../../features/content-pages/content-pages-store.js';
import { Chip, Field } from './AdminUi.jsx';
import { DESTINATION_OPTIONS, EMPTY_DESTINATION, serviceOf, STATUS } from './campaign-utils.js';

/** Building blocks of "إدارة الإشعارات": labels, destination picker, recipient search, counters. */

export function StatusChip({ status }) {
  const s = STATUS[status] ?? STATUS.draft;
  return (
    <Chip tone={s.tone} icon={s.icon}>
      {s.label}
    </Chip>
  );
}

export function DestinationPicker({ label, hint, value, onChange, servicePaths, error }) {
  const id = useId();
  const { data: pages } = usePagesList();
  const selectedServiceId = value.screen === 'service' ? (serviceOf(value, servicePaths)?.id ?? '') : '';
  return (
    <div className="adm-stack adm-stack--sm">
      <Field label={label} hint={hint} error={error && !['service', 'page', 'link'].includes(value.screen) ? error : null} htmlFor={id}>
        <AdminSelect id={id} value={value.screen} onChange={(e) => onChange({ ...EMPTY_DESTINATION, screen: e.target.value })}>
          {DESTINATION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </AdminSelect>
      </Field>
      {value.screen === 'service' ? (
        <Field label="الخدمة" error={error} htmlFor={`${id}-svc`}>
          <AdminSelect
            id={`${id}-svc`}
            value={selectedServiceId}
            onChange={(e) => onChange({ ...value, serviceId: e.target.value, path: servicePaths.find((s) => s.id === e.target.value)?.path ?? '' })}
            aria-invalid={Boolean(error)}>
            <option value="" disabled>
              اختر خدمة…
            </option>
            {servicePaths.map((s) => (
              <option key={s.id} value={s.id} title={s.label}>
                {`${'   '.repeat(s.depth)}${s.depth ? '↳ ' : ''}${s.label.split(' › ').pop()}${s.isActive ? '' : ' (غير مفعّلة)'}`}
              </option>
            ))}
          </AdminSelect>
        </Field>
      ) : null}
      {value.screen === 'page' ? (
        <Field label="الصفحة" hint="الصفحات المنشورة. يفتح الإشعار الصفحة على رابطها الحالي حتى لو تغيّر لاحقاً." error={error} htmlFor={`${id}-page`}>
          <AdminSelect id={`${id}-page`} value={value.pageKey} onChange={(e) => onChange({ ...value, pageKey: e.target.value })} aria-invalid={Boolean(error)}>
            <option value="" disabled>
              اختر صفحة…
            </option>
            {(pages ?? []).map((page) => (
              <option key={page.key} value={page.key}>
                {page.title}
              </option>
            ))}
          </AdminSelect>
        </Field>
      ) : null}
      {value.screen === 'link' ? (
        <Field label="الرابط" error={error} htmlFor={`${id}-url`}>
          <AdminInput
            id={`${id}-url`}
            dir="ltr"
            placeholder="https://…"
            value={value.url}
            maxLength={500}
            onChange={(e) => onChange({ ...value, url: e.target.value })}
            aria-invalid={Boolean(error)}
          />
        </Field>
      ) : null}
    </div>
  );
}

/** Live length counter against the configured limit. */
export function LengthCounter({ value, max, recommended }) {
  const length = value.trim().length;
  const tone = length > max ? ' is-over' : recommended && length > recommended ? ' is-short' : '';
  return (
    <span className={`adm-counter${tone}`} aria-live="polite">
      {length.toLocaleString('ar-EG')} / {max.toLocaleString('ar-EG')}
    </span>
  );
}

/**
 * Searchable recipient selector (name, email or phone) over the existing users API. Only display
 * data is used; the recipient is sent to the server by email.
 */
export function UserPicker({ value, onChange, error }) {
  const [query, setQuery] = useState('');
  const [results, setState] = useState({ status: 'idle', items: [], error: null });
  const [open, setOpen] = useState(false);
  const listId = useId();
  const boxRef = useRef(null);

  // Fewer than 2 characters: nothing is searched and nothing is listed.
  const tooShort = query.trim().length < 2;
  const state = tooShort ? { status: 'idle', items: [], error: null } : results;
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      setState((s) => ({ ...s, status: 'loading' }));
      adminApi
        .users({ search: q, limit: 8, page: 1 })
        .then((data) => active && setState({ status: 'success', items: data.items ?? [], error: null }))
        .catch((err) => active && setState({ status: 'error', items: [], error: err }));
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => boxRef.current && !boxRef.current.contains(event.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  if (value) {
    return (
      <Field label="المستخدم" error={error}>
        <div className="adm-recipient">
          <Icon name="person" size={22} />
          <span className="adm-recipient__copy">
            <span className="adm-recipient__name">{value.fullName}</span>
            <span className="adm-recipient__meta" dir="ltr">
              {value.email}
              {value.phone ? ` · ${value.phone}` : ''}
            </span>
          </span>
          {value.pushEnabled === false ? <Chip tone="muted">أوقف الإشعارات الفورية</Chip> : null}
          <button type="button" className="adm-link" onClick={() => onChange(null)}>
            تغيير
          </button>
        </div>
      </Field>
    );
  }

  return (
    <Field label="المستخدم" error={error} hint="ابحث بالاسم أو البريد الإلكتروني أو رقم الموبايل (حرفان على الأقل).">
      <div className="adm-combobox" ref={boxRef}>
        <div className="adm-search">
          <Icon name="person_search" size={20} />
          <AdminInput
            type="search"
            role="combobox"
            aria-expanded={open && query.trim().length >= 2}
            aria-controls={listId}
            aria-autocomplete="list"
            placeholder="ابحث عن مستخدم…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            aria-invalid={Boolean(error)}
          />
        </div>
        {open && query.trim().length >= 2 ? (
          <ul id={listId} className="adm-combobox__list" role="listbox" aria-label="نتائج البحث">
            {state.status === 'loading' ? <li className="adm-combobox__note">جارٍ البحث…</li> : null}
            {state.status === 'error' ? <li className="adm-combobox__note">{state.error?.message || 'تعذر البحث'}</li> : null}
            {state.status === 'success' && state.items.length === 0 ? <li className="adm-combobox__note">لا توجد نتائج</li> : null}
            {state.items.map((user) => (
              <li key={user.email} role="option" aria-selected="false">
                <button
                  type="button"
                  className="adm-combobox__option"
                  onClick={() => {
                    onChange({ fullName: user.fullName, email: user.email, phone: user.phone, pushEnabled: user.pushEnabled });
                    setQuery('');
                    setOpen(false);
                  }}>
                  <span className="adm-recipient__name">{user.fullName}</span>
                  <span className="adm-recipient__meta" dir="ltr">
                    {user.email}
                    {user.phone ? ` · ${user.phone}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Field>
  );
}

/** One figure of the delivery summary. */
export function StatTile({ label, value, tone = '', note }) {
  return (
    <div className={`adm-camp-stat${tone ? ` adm-camp-stat--${tone}` : ''}`}>
      <span className="adm-camp-stat__value">{Number(value ?? 0).toLocaleString('ar-EG')}</span>
      <span className="adm-camp-stat__label">{label}</span>
      {note ? <span className="adm-camp-stat__note">{note}</span> : null}
    </div>
  );
}
