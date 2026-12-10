import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { usePagesList } from '../../../features/content-pages/content-pages-store.js';
import { Chip, Field } from './AdminUi.jsx';

/** Building blocks of "إدارة الإشعارات": labels, destination picker, recipient search, counters. */

export const PLATFORM_OPTIONS = [
  { value: 'both', label: 'الموقع والتطبيق', icon: 'devices' },
  { value: 'mobile', label: 'التطبيق فقط', icon: 'smartphone' },
  { value: 'web', label: 'الموقع فقط', icon: 'computer' },
];
export const platformLabel = (value) => PLATFORM_OPTIONS.find((o) => o.value === value)?.label ?? value;

export const STATUS = {
  draft: { label: 'مسودة', tone: 'muted', icon: 'edit_note' },
  queued: { label: 'في انتظار الإرسال', tone: 'navy', icon: 'schedule' },
  sending: { label: 'جارٍ الإرسال', tone: 'orange', icon: 'send' },
  sent: { label: 'اكتمل الإرسال', tone: 'success', icon: 'check_circle' },
  failed: { label: 'متوقف (خطأ)', tone: 'danger', icon: 'error' },
};

export function StatusChip({ status }) {
  const s = STATUS[status] ?? STATUS.draft;
  return (
    <Chip tone={s.tone} icon={s.icon}>
      {s.label}
    </Chip>
  );
}

export const DESTINATION_OPTIONS = [
  { value: '', label: 'بدون (يفتح الإشعار في صندوق الإشعارات)' },
  { value: 'home', label: 'الصفحة الرئيسية' },
  { value: 'services', label: 'جميع الخدمات' },
  { value: 'service', label: 'خدمة محددة' },
  { value: 'page', label: 'صفحة محتوى' },
  { value: 'health-check', label: 'الفحص السريع' },
  { value: 'terms', label: 'الشروط والأحكام' },
  { value: 'privacy', label: 'سياسة الخصوصية' },
  { value: 'link', label: 'رابط خارجي (https)' },
];

export const EMPTY_DESTINATION = { screen: '', serviceId: '', path: '', pageKey: '', url: '' };

/**
 * Form value -> API value (null = none). A service is sent by its stable id (its address is
 * resolved when the notification is sent and opened, so a later slug change never breaks it); the
 * slug path is sent only for an older campaign whose service could not be matched.
 */
export function toApiDestination(value) {
  if (!value?.screen) return null;
  if (value.screen === 'service') return value.serviceId ? { screen: 'service', serviceId: value.serviceId } : { screen: 'service', path: value.path };
  if (value.screen === 'page') return { screen: 'page', pageKey: value.pageKey };
  if (value.screen === 'link') return { screen: 'link', url: value.url.trim() };
  return { screen: value.screen };
}

/** API value -> form value. */
export const fromApiDestination = (value) =>
  value
    ? { screen: value.screen, serviceId: value.serviceId ?? '', path: value.path ?? '', pageKey: value.pageKey ?? '', url: value.url ?? '' }
    : { ...EMPTY_DESTINATION };

/** Titles of the published content pages by key (page destinations). */
export function usePageTitles() {
  const { data } = usePagesList();
  return useMemo(() => new Map((data ?? []).map((page) => [page.key, page.title])), [data]);
}

export function isSafeHttpsUrl(value) {
  if (!value || value.length > 500 || /[\s"'<>\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/** "company-formation/new-company" for every service, from the admin flat list. */
export function useServiceSlugPaths(services) {
  return useMemo(() => {
    const byId = new Map((services ?? []).map((s) => [s.id, s]));
    return (services ?? []).map((service) => {
      const slugs = [];
      const titles = [];
      let node = service;
      let guard = 0;
      while (node && guard++ < 50) {
        slugs.unshift(node.slug);
        titles.unshift(node.title);
        node = node.parentId ? byId.get(node.parentId) : null;
      }
      return { id: service.id, path: slugs.join('/'), label: titles.join(' › '), depth: service.depth, isActive: service.isActive };
    });
  }, [services]);
}

/** Service of a destination: by its id, else (older campaigns) by its slug path. */
const serviceOf = (value, servicePaths) =>
  (value.serviceId && servicePaths?.find((s) => s.id === value.serviceId)) || (value.path && servicePaths?.find((s) => s.path === value.path)) || null;

export function describeDestination(value, servicePaths, pageTitles) {
  if (!value) return 'صندوق الإشعارات';
  if (value.screen === 'service') return serviceOf(value, servicePaths)?.label ?? `خدمة: ${value.path || value.serviceId}`;
  if (value.screen === 'page') return `صفحة: ${pageTitles?.get(value.pageKey) ?? value.pageKey}`;
  if (value.screen === 'link') return value.url;
  return DESTINATION_OPTIONS.find((o) => o.value === value.screen)?.label ?? value.screen;
}

export function DestinationPicker({ label, hint, value, onChange, servicePaths, error }) {
  const id = useId();
  const { data: pages } = usePagesList();
  const selectedServiceId = value.screen === 'service' ? (serviceOf(value, servicePaths)?.id ?? '') : '';
  return (
    <div className="adm-stack adm-stack--sm">
      <Field label={label} hint={hint} error={error && !['service', 'page', 'link'].includes(value.screen) ? error : null} htmlFor={id}>
        <select id={id} className="adm-input adm-select" value={value.screen} onChange={(e) => onChange({ ...EMPTY_DESTINATION, screen: e.target.value })}>
          {DESTINATION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      {value.screen === 'service' ? (
        <Field label="الخدمة" error={error} htmlFor={`${id}-svc`}>
          <select
            id={`${id}-svc`}
            className="adm-input adm-select"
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
          </select>
        </Field>
      ) : null}
      {value.screen === 'page' ? (
        <Field label="الصفحة" hint="الصفحات المنشورة. يفتح الإشعار الصفحة على رابطها الحالي حتى لو تغيّر لاحقاً." error={error} htmlFor={`${id}-page`}>
          <select id={`${id}-page`} className="adm-input adm-select" value={value.pageKey} onChange={(e) => onChange({ ...value, pageKey: e.target.value })} aria-invalid={Boolean(error)}>
            <option value="" disabled>
              اختر صفحة…
            </option>
            {(pages ?? []).map((page) => (
              <option key={page.key} value={page.key}>
                {page.title}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      {value.screen === 'link' ? (
        <Field label="الرابط" error={error} htmlFor={`${id}-url`}>
          <input
            id={`${id}-url`}
            className="adm-input"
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
  const [state, setState] = useState({ status: 'idle', items: [], error: null });
  const [open, setOpen] = useState(false);
  const listId = useId();
  const boxRef = useRef(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setState({ status: 'idle', items: [], error: null });
      return undefined;
    }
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
          <input
            className="adm-input"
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
