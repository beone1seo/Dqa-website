import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import eidIcon from '../../assets/app-icons/eid.png';
import defaultIcon from '../../assets/app-icons/default.png';
import ramadanIcon from '../../assets/app-icons/ramadan.png';
import { Icon } from '../../design-system/Icon.jsx';
import { useAdminAccess } from '../../features/admin-access/admin-access-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { Button, CardsSkeleton, Chip, ErrorState, Switch } from './components/AdminUi.jsx';
import { useToast } from './components/use-toast.jsx';

/** Previews of the icons packaged in the app (same artwork as the Android launcher icons). */
const PREVIEWS = { default: defaultIcon, ramadan: ramadanIcon, eid: eidIcon };
const DESCRIPTIONS = {
  default: 'أيقونة دقة الأساسية، تظهر طوال السنة.',
  ramadan: 'هلال وفانوس بهوية دقة، لشهر رمضان.',
  eid: 'زينة وأعلام العيد بهوية دقة.',
};

/**
 * "أيقونة التطبيق": which launcher icon the Android app shows (default, Ramadan or Eid). All three
 * are packaged in the app; the choice is read by the app and applied the next time it is not running
 * (never while someone is using it). Saved with PUT /api/admin/app-icon.
 */
export default function AdminAppIconPage() {
  const toast = useToast();
  const { can } = useAdminAccess();
  const canEdit = can('app-icon', 'edit');
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [form, setForm] = useState({ selected: 'default', active: false });
  const [saving, setSaving] = useState(false);

  const apply = (data) => {
    setState({ status: 'success', data, error: null });
    setForm({ selected: data.selected, active: data.active });
  };
  const load = useCallback(() => {
    adminApi
      .appIcon()
      .then(apply)
      .catch((error) => setState((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  useEffect(load, [load]);

  const data = state.data;
  const seasonal = form.selected !== 'default';
  const dirty = data && (form.selected !== data.selected || (seasonal && form.active !== data.active));
  const effective = data?.effective ?? 'default';
  const labelOf = (key) => data?.icons.find((icon) => icon.key === key)?.label ?? key;

  const save = async () => {
    setSaving(true);
    try {
      apply(await adminApi.saveAppIcon({ selected: form.selected, active: seasonal && form.active }));
      toast.success('تم حفظ أيقونة التطبيق');
    } catch (error) {
      toast.error(error?.message || 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="أيقونة التطبيق" subtitle="أيقونة تطبيق دقة على أندرويد: الأساسية أو أيقونة رمضان أو العيد">
      {state.status === 'loading' && !data ? <CardsSkeleton count={2} lines={3} label="جارٍ تحميل أيقونة التطبيق" /> : null}
      {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={load} /> : null}

      {data ? (
        <div className="adm-stack">
          <section className="adm-card adm-stack--sm adm-appicon-status" aria-live="polite">
            <img src={PREVIEWS[effective]} alt="" width={64} height={64} />
            <div>
              <h2 className="adm-card__title">الأيقونة الحالية في التطبيق: {labelOf(effective)}</h2>
              <p className="adm-muted">
                {effective === 'default' ? 'لا توجد أيقونة موسمية مفعلة.' : 'الأيقونة الموسمية مفعلة.'}
                {data.updatedAt ? ` آخر تعديل ${new Date(data.updatedAt).toLocaleString('ar-EG')}${data.updatedBy ? ` بواسطة ${data.updatedBy}` : ''}.` : ''}
              </p>
            </div>
          </section>

          <section className="adm-card adm-stack">
            <h2 className="adm-card__title">اختر الأيقونة</h2>
            <div className="adm-appicon-grid" role="radiogroup" aria-label="أيقونة التطبيق">
              {data.icons.map((icon) => {
                const chosen = form.selected === icon.key;
                return (
                  <button
                    key={icon.key}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    title={`اختيار ${icon.label}`}
                    disabled={!canEdit}
                    className={`adm-appicon-option${chosen ? ' is-selected' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, selected: icon.key, active: icon.key === 'default' ? false : f.active || f.selected === 'default' }))}>
                    <Icon name={chosen ? 'radio_button_checked' : 'radio_button_unchecked'} size={20} className="adm-appicon-option__radio" />
                    <img src={PREVIEWS[icon.key]} alt={`معاينة ${icon.label}`} width={96} height={96} loading="lazy" />
                    <span className="adm-appicon-option__label">
                      {icon.label}
                      {effective === icon.key ? <Chip tone="orange" icon="check_circle">ظاهرة الآن</Chip> : null}
                    </span>
                    <span className="adm-muted">{DESCRIPTIONS[icon.key]}</span>
                  </button>
                );
              })}
            </div>

            <Switch
              checked={seasonal && form.active}
              disabled={!canEdit || !seasonal}
              onChange={(active) => setForm((f) => ({ ...f, active }))}
              label="تفعيل الأيقونة المختارة"
              description={seasonal ? 'عند الإيقاف يعود التطبيق للأيقونة الأساسية ويبقى اختيارك محفوظاً.' : 'الأيقونة الأساسية تظهر دائماً عندما لا تكون هناك أيقونة موسمية مفعلة.'}
            />

            <p className="adm-muted adm-appicon-note">
              <Icon name="info" size={18} />
              تتغير الأيقونة على أجهزة أندرويد في المرة القادمة التي يكون فيها التطبيق مغلقاً أو في الخلفية، دون إغلاق جلسة المستخدم أثناء الاستخدام. تحتاج نسخة التطبيق التي تحتوي على الأيقونات الموسمية؛ أجهزة iPhone تبقى على الأيقونة الأساسية.
            </p>

            {canEdit ? (
              <span>
                <Button icon="save" onClick={() => void save()} busy={saving} disabled={!dirty}>
                  حفظ
                </Button>
              </span>
            ) : (
              <p className="adm-muted">لديك صلاحية المشاهدة فقط.</p>
            )}
          </section>
        </div>
      ) : null}
    </AdminLayout>
  );
}
