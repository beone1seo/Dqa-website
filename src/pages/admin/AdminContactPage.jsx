import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { invalidateContactInfo } from '../../features/contact/contact-store.js';
import { SOCIAL_ICONS } from '../../features/contact/social-icons.js';
import { SocialIcon } from '../../features/contact/SocialLinks.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { Button, CardsSkeleton, ErrorState, IconButton, SelectInput, Switch, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors, formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

/**
 * "بيانات التواصل": phones, WhatsApp numbers, emails, office address and social links shown by the
 * contact page, the website footers and the mobile app (GET /api/contact). Hidden entries stay
 * here but are not sent to visitors. Saved as one document; a save based on an older copy is
 * refused by the server (another admin changed it meanwhile).
 */

const CHANNELS = [
  { key: 'phones', title: 'أرقام الهاتف', add: 'إضافة رقم', value: 'رقم الهاتف', placeholder: '01012345678', icon: 'call', input: { inputMode: 'tel', dir: 'ltr', maxLength: 30 } },
  { key: 'whatsapp', title: 'أرقام واتساب', add: 'إضافة رقم واتساب', value: 'رقم واتساب', placeholder: '01012345678', icon: 'chat', input: { inputMode: 'tel', dir: 'ltr', maxLength: 30 } },
  { key: 'emails', title: 'عناوين البريد الإلكتروني', add: 'إضافة بريد', value: 'البريد الإلكتروني', placeholder: 'name@company.com', icon: 'mail', input: { type: 'email', inputMode: 'email', dir: 'ltr', maxLength: 254 } },
];

let nextKey = 0;
/** Rows keep a local key so reordering and removing never mix their inputs. */
const keyed = (item) => ({ ...item, key: `row-${(nextKey += 1)}` });
const toForm = (settings) => ({
  ...Object.fromEntries([...CHANNELS.map(({ key }) => key), 'socialLinks'].map((key) => [key, settings[key].map(keyed)])),
  address: { ...settings.address },
});
const toBody = (form, revision) => ({
  expectedRevision: revision,
  ...Object.fromEntries(CHANNELS.map(({ key }) => [key, form[key].map(({ label, value, isVisible }) => ({ label, value, isVisible }))])),
  address: form.address,
  socialLinks: form.socialLinks.map(({ label, icon, url, isVisible }) => ({ label, icon, url, isVisible })),
});

/** Visibility, order and delete controls of one row. */
function RowFoot({ name, item, index, count, onChange, onMove, onRemove }) {
  return (
    <div className="adm-contact-row__foot">
      <Switch checked={item.isVisible} onChange={(isVisible) => onChange({ isVisible })} label="ظاهر للعملاء" />
      <span className="adm-row">
        <IconButton icon="arrow_upward" label={`تحريك ${name} لأعلى`} onClick={() => onMove(-1)} disabled={index === 0} />
        <IconButton icon="arrow_downward" label={`تحريك ${name} لأسفل`} onClick={() => onMove(1)} disabled={index === count - 1} />
        <IconButton icon="delete" label={`حذف ${name}`} variant="danger" onClick={onRemove} />
      </span>
    </div>
  );
}

function Card({ id, title, text, children }) {
  return (
    <section className="adm-card adm-stack adm-stack--sm" aria-labelledby={id}>
      <div>
        <h2 className="adm-card__title" id={id}>
          {title}
        </h2>
        {text ? <p className="adm-muted">{text}</p> : null}
      </div>
      {children}
    </section>
  );
}

function ContactForm({ data, onSaved, onReload, toast }) {
  const { settings, socialIcons, limits } = data;
  const [form, setForm] = useState(() => toForm(settings));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [dirty, setDirty] = useState(false);

  const edit = (change) => {
    setForm((current) => ({ ...current, ...change(current) }));
    setDirty(true);
    setErrors({});
  };
  const list = (key) => ({
    add: (item) => edit((current) => ({ [key]: [...current[key], keyed(item)] })),
    row: (item, index) => ({
      item,
      index,
      count: form[key].length,
      onChange: (patch) => edit((current) => ({ [key]: current[key].map((row) => (row.key === item.key ? { ...row, ...patch } : row)) })),
      onRemove: () => edit((current) => ({ [key]: current[key].filter((row) => row.key !== item.key) })),
      onMove: (step) =>
        edit((current) => {
          const rows = [...current[key]];
          const [moved] = rows.splice(index, 1);
          rows.splice(index + step, 0, moved);
          return { [key]: rows };
        }),
    }),
  });

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const saved = await adminApi.saveContactSettings(toBody(form, settings.revision));
      invalidateContactInfo();
      toast.success('تم حفظ بيانات التواصل');
      onSaved(saved);
    } catch (error) {
      if (error?.status === 409) setConflict(error.message);
      const fields = apiFieldErrors(error);
      setErrors(fields);
      toast.error(Object.keys(fields).length ? 'راجع الحقول المحددة' : error?.message || 'تعذر حفظ البيانات');
      setSaving(false);
    }
  };

  const social = list('socialLinks');
  const setAddress = (patch) => edit((current) => ({ address: { ...current.address, ...patch } }));

  return (
    <form className="adm-stack" onSubmit={save} noValidate>
      {conflict ? (
        <div className="adm-card adm-card--warn adm-rr-conflict" role="alert">
          <p>{conflict}</p>
          <Button variant="secondary" icon="refresh" onClick={onReload}>
            تحميل آخر نسخة
          </Button>
        </div>
      ) : null}

      {CHANNELS.map((channel) => {
        const rows = list(channel.key);
        const items = form[channel.key];
        return (
          <Card key={channel.key} id={`contact-${channel.key}`} title={channel.title}>
            {items.length ? null : <p className="adm-muted">لا يوجد شيء مضاف، لذلك لا تظهر هذه البطاقة للعملاء.</p>}
            {items.map((item, index) => {
              const row = rows.row(item, index);
              const path = `${channel.key}.${index}`;
              return (
                <div key={item.key} className="adm-contact-row">
                  <div className="adm-contact-row__fields">
                    <TextInput
                      label="الوصف (اختياري)"
                      placeholder="مثال: المبيعات"
                      maxLength={60}
                      value={item.label}
                      onChange={(event) => row.onChange({ label: event.target.value })}
                      error={errors[`${path}.label`]}
                    />
                    <TextInput
                      label={channel.value}
                      placeholder={channel.placeholder}
                      required
                      value={item.value}
                      onChange={(event) => row.onChange({ value: event.target.value })}
                      error={errors[`${path}.value`]}
                      {...channel.input}
                    />
                  </div>
                  <RowFoot name={item.value || channel.value} {...row} />
                </div>
              );
            })}
            <div>
              <Button variant="secondary" icon="add" onClick={() => rows.add({ label: '', value: '', isVisible: true })} disabled={items.length >= limits.channelsPerType}>
                {channel.add}
              </Button>
            </div>
          </Card>
        );
      })}

      <Card id="contact-address" title="عنوان المكتب" text="يظهر في بطاقة «زيارة المكتب» مع زر حجز موعد. اتركه فارغاً لإخفاء البطاقة.">
        <TextInput multiline rows={2} label="العنوان" maxLength={300} value={form.address.text} onChange={(event) => setAddress({ text: event.target.value })} error={errors['address.text']} />
        <TextInput
          label="رابط الموقع على الخريطة (اختياري)"
          placeholder="https://"
          inputMode="url"
          dir="ltr"
          maxLength={500}
          value={form.address.mapUrl}
          onChange={(event) => setAddress({ mapUrl: event.target.value })}
          error={errors['address.mapUrl']}
        />
        <Switch checked={form.address.isVisible} onChange={(isVisible) => setAddress({ isVisible })} label="ظاهر للعملاء" />
      </Card>

      <Card id="contact-social" title="روابط السوشيال ميديا" text="تظهر في أسفل صفحات الموقع وفي الصفحة الرئيسية للتطبيق، بنفس الترتيب.">
        {form.socialLinks.length ? null : <p className="adm-muted">لا توجد روابط مضافة.</p>}
        {form.socialLinks.map((item, index) => {
          const row = social.row(item, index);
          const path = `socialLinks.${index}`;
          return (
            <div key={item.key} className="adm-contact-row">
              <div className="adm-contact-row__fields adm-contact-row__fields--social">
                <div className="adm-row">
                  <span className="adm-contact-icon">
                    <SocialIcon name={item.icon} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <SelectInput label="الأيقونة" value={item.icon} onChange={(event) => row.onChange({ icon: event.target.value })} error={errors[`${path}.icon`]}>
                      {socialIcons.map((icon) => (
                        <option key={icon} value={icon}>
                          {SOCIAL_ICONS[icon]?.label ?? icon}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                </div>
                <TextInput
                  label="اسم الحساب"
                  placeholder="مثال: دقة على فيسبوك"
                  required
                  maxLength={60}
                  value={item.label}
                  onChange={(event) => row.onChange({ label: event.target.value })}
                  error={errors[`${path}.label`]}
                />
                <TextInput
                  label="الرابط"
                  placeholder="https://"
                  required
                  inputMode="url"
                  dir="ltr"
                  maxLength={500}
                  value={item.url}
                  onChange={(event) => row.onChange({ url: event.target.value })}
                  error={errors[`${path}.url`]}
                />
              </div>
              <RowFoot name={item.label || 'الرابط'} {...row} />
            </div>
          );
        })}
        <div>
          <Button variant="secondary" icon="add" onClick={() => social.add({ label: '', icon: socialIcons[0], url: '', isVisible: true })} disabled={form.socialLinks.length >= limits.socialLinks}>
            إضافة رابط
          </Button>
        </div>
      </Card>

      <div className="adm-row adm-row--wrap">
        <Button type="submit" icon="save" busy={saving} disabled={!dirty}>
          حفظ التغييرات
        </Button>
        {settings.updatedAt ? <span className="adm-muted">آخر تحديث: {formatDate(settings.updatedAt, true)}</span> : null}
      </div>
    </form>
  );
}

export default function AdminContactPage() {
  const toast = useToast();
  const [state, setState] = useState({ status: 'loading', data: null, error: null, version: 0 });

  const show = useCallback((data) => setState((s) => ({ status: 'success', data, error: null, version: s.version + 1 })), []);
  const load = useCallback(() => {
    adminApi
      .contactSettings()
      .then(show)
      .catch((error) => setState((s) => ({ ...s, status: 'error', error })));
  }, [show]);
  useEffect(load, [load]);

  return (
    <AdminLayout
      title="بيانات التواصل"
      subtitle="أرقام الهاتف وواتساب والبريد والعنوان وروابط السوشيال ميديا على الموقع والتطبيق"
      actions={
        <a title="فتح صفحة تواصل معنا على الموقع في نافذة جديدة" className="adm-btn adm-btn--secondary" href={ROUTES.contact} target="_blank" rel="noopener noreferrer">
          عرض الصفحة
        </a>
      }>
      {toast.element}
      {state.status === 'loading' ? <CardsSkeleton count={4} label="جارٍ تحميل بيانات التواصل" /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={load} /> : null}
      {state.data ? <ContactForm key={state.version} data={state.data} onSaved={show} onReload={load} toast={toast} /> : null}
    </AdminLayout>
  );
}
