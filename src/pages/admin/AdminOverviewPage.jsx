import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { Button, CardsSkeleton, ErrorState, StatsSkeleton } from './components/AdminUi.jsx';

function Stat({ icon, label, value, note, tone = 'navy' }) {
  return (
    <div className={`adm-stat adm-stat--${tone}`}>
      <span className="adm-stat__icon" aria-hidden="true">
        <Icon name={icon} size={22} />
      </span>
      <div className="adm-stat__copy">
        <span className="adm-stat__label">{label}</span>
        <strong className="adm-stat__value">{value.toLocaleString('ar-EG')}</strong>
        {note ? <span className="adm-stat__note">{note}</span> : null}
      </div>
    </div>
  );
}

/** Overview: users, services and health-check figures, recent registrations, configuration warnings. */
export default function AdminOverviewPage() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const fetchOverview = useCallback(() => {
    adminApi
      .overview()
      .then((data) => setState({ status: 'success', data, error: null }))
      .catch((error) => setState({ status: 'error', data: null, error }));
  }, []);
  /** Reload (button, retry): loading state first, then the same request. */
  const load = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    fetchOverview();
  }, [fetchOverview]);
  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const data = state.data;
  const max = Math.max(1, ...(data?.users.dailyRegistrations ?? []).map((d) => d.count));

  return (
    <AdminLayout
      title="نظرة عامة"
      subtitle="ملخص المستخدمين والخدمات والفحص السريع"
      actions={
        <Button variant="ghost" icon="refresh" onClick={load} busy={state.status === 'loading' && Boolean(data)}>
          تحديث
        </Button>
      }>
      {state.status === 'loading' && !data ? (
        <div className="adm-stack">
          <StatsSkeleton />
          <CardsSkeleton count={2} lines={5} className="adm-grid-2" label="جارٍ تحميل الملخص" />
        </div>
      ) : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={load} /> : null}
      {data ? (
        <div className="adm-stack">
          <section className="adm-stats" aria-label="أرقام سريعة">
            <Stat icon="group" label="إجمالي المستخدمين" value={data.users.total} note={`${data.users.verified.toLocaleString('ar-EG')} مفعّل • ${data.users.pending.toLocaleString('ar-EG')} بانتظار التأكيد`} />
            <Stat icon="person_add" tone="orange" label="مستخدمون جدد (7 أيام)" value={data.users.newLast7Days} note={`${data.users.newLast30Days.toLocaleString('ar-EG')} خلال 30 يوماً`} />
            <Stat icon="account_tree" label="الخدمات" value={data.services.total} note={`${data.services.main.toLocaleString('ar-EG')} رئيسية • ${data.services.subServices.toLocaleString('ar-EG')} فرعية • ${data.services.inactive.toLocaleString('ar-EG')} غير مفعّلة`} />
            <Stat icon="fact_check" tone="orange" label="أسئلة الفحص السريع" value={data.healthCheck.activeQuestions} note={`${data.healthCheck.options.toLocaleString('ar-EG')} إجابة مفعّلة`} />
          </section>

          <div className="adm-grid-2">
            <section className="adm-card">
              <div className="adm-card__head">
                <h2 className="adm-card__title">التسجيلات خلال آخر 14 يوماً</h2>
                <Link title="إدارة المستخدمين المسجلين" to={ROUTES.adminUsers} className="adm-link">
                  المستخدمون
                </Link>
              </div>
              <div className="adm-bars" role="img" aria-label="عدد التسجيلات اليومية">
                {data.users.dailyRegistrations.map((day) => (
                  <div key={day.date} className="adm-bars__col" title={`${day.date}: ${day.count}`}>
                    <span className="adm-bars__value">{day.count || ''}</span>
                    <span className="adm-bars__bar" style={{ height: `${Math.max(4, (day.count / max) * 100)}%` }} />
                    <span className="adm-bars__label">{day.date.slice(8)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="adm-card">
              <div className="adm-card__head">
                <h2 className="adm-card__title">تنبيهات إعداد الفحص السريع</h2>
                <Link title="إدارة أسئلة الفحص السريع ونتائجه" to={ROUTES.adminHealthCheck} className="adm-link">
                  إدارة الفحص
                </Link>
              </div>
              {data.healthCheck.warnings.length === 0 ? (
                <p className="adm-ok">
                  <Icon name="check_circle" size={20} /> كل الإجابات مرتبطة بوجهات صالحة.
                </p>
              ) : (
                <ul className="adm-warnings">
                  {data.healthCheck.warnings.slice(0, 8).map((warning, index) => (
                    <li key={`${warning.kind}-${index}`}>
                      <Icon name="warning" size={18} />
                      {warning.message}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="adm-quick" aria-label="اختصارات">
            <Link title="فتح إدارة الخدمات لإضافة خدمة أو تعديلها" to={ROUTES.adminServices} className="adm-quick__item">
              <Icon name="add_circle" size={22} />
              إضافة أو تعديل خدمة
            </Link>
            <Link title="فتح محرر مسار الفحص السريع" to={ROUTES.adminHealthCheck} className="adm-quick__item">
              <Icon name="alt_route" size={22} />
              تعديل مسار الفحص السريع
            </Link>
            <Link title="البحث في المستخدمين بالاسم أو البريد أو الهاتف" to={ROUTES.adminUsers} className="adm-quick__item">
              <Icon name="manage_search" size={22} />
              البحث عن مستخدم
            </Link>
          </section>
        </div>
      ) : null}
    </AdminLayout>
  );
}
