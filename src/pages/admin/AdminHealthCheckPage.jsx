import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { invalidateCatalog } from '../../features/catalog/catalog-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { Button, CardsSkeleton, Chip, Dialog, EmptyState, ErrorState, IconButton, LoadingState } from './components/AdminUi.jsx';
import { useToast } from './components/use-toast.jsx';
import { FlowMap, HealthCheckSettingsForm } from './components/HealthCheckParts.jsx';
import { QuestionEditorDialog } from './components/QuestionEditorDialog.jsx';
import { DESTINATIONS } from './components/health-check-destinations.js';

const TABS = [
  { id: 'questions', label: 'الأسئلة والإجابات', icon: 'list' },
  { id: 'map', label: 'خريطة المسار', icon: 'alt_route' },
  { id: 'settings', label: 'الإعدادات وشاشة الطوارئ', icon: 'tune' },
];

const destinationLabel = Object.fromEntries(DESTINATIONS.map((d) => [d.type, d]));

/**
 * Quick Health Check Management: questions and answers (each answer opens a service at any depth,
 * another question, or the emergency screen), a visual map of the whole flow, the screen copy and
 * the emergency screen. Configuration problems are listed at the top.
 */
export default function AdminHealthCheckPage() {
  const toast = useToast();
  const [tab, setTab] = useState('questions');
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [services, setServices] = useState([]);
  const [editing, setEditing] = useState(null); // { question } | {}
  const [deleting, setDeleting] = useState(null); // { question, impact, error, busy }
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsErrors, setSettingsErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [data, list] = await Promise.all([adminApi.healthCheck(), adminApi.services()]);
      setState({ status: 'success', data, error: null });
      setServices(list.services ?? []);
    } catch (error) {
      setState((s) => ({ ...s, status: s.data ? 'success' : 'error', error }));
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const afterChange = async (message) => {
    invalidateCatalog();
    await load();
    if (message) toast.success(message);
  };

  const data = state.data;
  const questions = data?.questions ?? [];

  const move = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    const ids = questions.map((q) => q.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusy(true);
    try {
      await adminApi.reorderQuestions(ids);
      await afterChange();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (question) => {
    setBusy(true);
    try {
      await adminApi.updateQuestion(question.id, { isActive: !question.isActive });
      await afterChange(question.isActive ? 'تم إيقاف السؤال' : 'تم تفعيل السؤال');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const askDelete = async (question) => {
    setDeleting({ question, impact: null, error: null, busy: false });
    try {
      const impact = await adminApi.questionImpact(question.id);
      setDeleting((d) => (d?.question.id === question.id ? { ...d, impact } : d));
    } catch (error) {
      setDeleting((d) => (d ? { ...d, error } : d));
    }
  };

  const confirmDelete = async () => {
    const { question, impact } = deleting;
    const force = Boolean(impact && (impact.references.length > 0 || impact.isStartQuestion));
    setDeleting((d) => ({ ...d, busy: true, error: null }));
    try {
      await adminApi.deleteQuestion(question.id, force);
      setDeleting(null);
      await afterChange('تم حذف السؤال');
    } catch (error) {
      setDeleting((d) => ({ ...d, busy: false, error, impact: error?.details ?? d.impact }));
    }
  };

  const saveSettings = async (body) => {
    setSavingSettings(true);
    setSettingsErrors({});
    try {
      await adminApi.updateHealthCheckSettings(body);
      await afterChange('تم حفظ الإعدادات');
    } catch (error) {
      setSettingsErrors(error?.fieldErrors ?? {});
      toast.error(error.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const startId = data?.settings.startQuestionId;
  const serviceTitle = new Map(services.map((s) => [s.id, s.title]));
  const questionText = new Map(questions.map((q) => [q.id, q.text]));
  const deleteImpact = deleting?.impact;
  const deleteNeedsForce = Boolean(deleteImpact && (deleteImpact.references.length > 0 || deleteImpact.isStartQuestion));

  return (
    <AdminLayout
      title="إدارة الفحص السريع"
      subtitle="الأسئلة، والإجابات، ووجهة كل إجابة، وشاشة الطوارئ"
      actions={
        <Button icon="add" onClick={() => setEditing({})} disabled={!data}>
          سؤال جديد
        </Button>
      }>
      {state.status === 'loading' ? <CardsSkeleton count={4} lines={4} label="جارٍ تحميل أسئلة الفحص" /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={() => void load()} /> : null}
      {data ? (
        <div className="adm-stack">
          {data.warnings.length > 0 ? (
            <section className="adm-card adm-card--warn" aria-label="تنبيهات الإعداد">
              <h2 className="adm-card__title">
                <Icon name="warning" size={20} /> تنبيهات ({data.warnings.length.toLocaleString('ar-EG')})
              </h2>
              <ul className="adm-warnings">
                {data.warnings.map((warning, index) => (
                  <li key={`${warning.kind}-${index}`}>{warning.message}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="adm-tabs" role="tablist" aria-label="أقسام الفحص السريع">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`hc-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`hc-panel-${t.id}`}
                className={`adm-tabs__tab${tab === t.id ? ' is-active' : ''}`}
                onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={18} />
                {t.label}
              </button>
            ))}
          </div>

          <div role="tabpanel" id={`hc-panel-${tab}`} aria-labelledby={`hc-tab-${tab}`}>
            {tab === 'questions' ? (
              questions.length === 0 ? (
                <EmptyState
                  icon="quiz"
                  title="لا توجد أسئلة بعد"
                  text="أضف السؤال الأول وحدد إلى أين تأخذ كل إجابة."
                  action={
                    <Button icon="add" onClick={() => setEditing({})}>
                      إضافة سؤال
                    </Button>
                  }
                />
              ) : (
                <ol className="adm-qlist">
                  {questions.map((question, index) => (
                    <li key={question.id} className={`adm-q${question.isActive ? '' : ' is-inactive'}`}>
                      <div className="adm-q__head">
                        <span className="adm-q__num">{(index + 1).toLocaleString('ar-EG')}</span>
                        <div className="adm-q__copy">
                          <h3 className="adm-q__title">{question.text}</h3>
                          {question.hint ? <p className="adm-muted">{question.hint}</p> : null}
                          <div className="adm-row adm-row--wrap">
                            {question.id === startId ? <Chip tone="orange" icon="flag">سؤال البداية</Chip> : null}
                            {!question.isActive ? <Chip tone="muted" icon="visibility_off">غير مفعّل</Chip> : null}
                            <Chip tone="neutral">{question.options.length.toLocaleString('ar-EG')} إجابات</Chip>
                          </div>
                        </div>
                        <div className="adm-node__actions">
                          <IconButton icon="arrow_upward" label="تحريك لأعلى" onClick={() => void move(index, -1)} disabled={index === 0 || busy} />
                          <IconButton icon="arrow_downward" label="تحريك لأسفل" onClick={() => void move(index, 1)} disabled={index === questions.length - 1 || busy} />
                          <IconButton icon="edit" label="تعديل" onClick={() => setEditing({ question })} />
                          <IconButton icon={question.isActive ? 'visibility_off' : 'visibility'} label={question.isActive ? 'إيقاف' : 'تفعيل'} onClick={() => void toggleActive(question)} disabled={busy} />
                          <IconButton icon="delete" label="حذف" variant="danger" onClick={() => void askDelete(question)} />
                        </div>
                      </div>
                      <ul className="adm-q__options">
                        {question.options.map((option) => {
                          const d = destinationLabel[option.action.type];
                          const target =
                            option.action.type === 'service'
                              ? serviceTitle.get(option.action.serviceId) ?? 'خدمة محذوفة'
                              : option.action.type === 'question'
                                ? questionText.get(option.action.questionId) ?? 'سؤال محذوف'
                                : '';
                          return (
                            <li key={option.id}>
                              <Icon name={option.icon} size={18} />
                              <span className="adm-q__label">{option.label}</span>
                              <span className={`adm-dest adm-dest--${option.action.type}`}>
                                <Icon name={d.icon} size={15} />
                                {d.label}
                                {target ? `: ${target}` : ''}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ol>
              )
            ) : null}

            {tab === 'map' ? (
              questions.length === 0 ? (
                <EmptyState icon="alt_route" title="لا يوجد مسار بعد" text="أضف أسئلة لتظهر خريطة المسار." />
              ) : (
                <FlowMap settings={data.settings} questions={questions} services={services} warnings={data.warnings} onEdit={(question) => setEditing({ question })} />
              )
            ) : null}

            {tab === 'settings' ? (
              <HealthCheckSettingsForm settings={data.settings} questions={questions} services={services} saving={savingSettings} errors={settingsErrors} onSave={saveSettings} />
            ) : null}
          </div>
        </div>
      ) : null}

      <QuestionEditorDialog
        open={Boolean(editing)}
        question={editing?.question ?? null}
        questions={questions}
        services={services}
        onClose={() => setEditing(null)}
        onSaved={(_saved, message) => {
          setEditing(null);
          void afterChange(message);
        }}
      />

      <Dialog
        open={Boolean(deleting)}
        title="حذف السؤال"
        description={deleting?.question.text}
        onClose={() => setDeleting(null)}
        busy={deleting?.busy}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={deleting?.busy}>
              إلغاء
            </Button>
            <Button variant="danger" icon="delete" busy={deleting?.busy} disabled={!deleteImpact} onClick={() => void confirmDelete()}>
              {deleteNeedsForce ? 'حذف مع المعالجة' : 'حذف'}
            </Button>
          </>
        }>
        {!deleteImpact && !deleting?.error ? <LoadingState label="جارٍ فحص الارتباطات…" /> : null}
        {deleting?.error ? (
          <p className="adm-alert" role="alert">
            <Icon name="error" size={18} /> {deleting.error.message}
          </p>
        ) : null}
        {deleteImpact ? (
          <div className="adm-stack adm-stack--sm">
            {!deleteNeedsForce ? <p>لا توجد إجابات تؤدي إلى هذا السؤال. لا يمكن التراجع عن الحذف.</p> : null}
            {deleteImpact.isStartQuestion ? (
              <div className="adm-impact adm-impact--warn">
                <p className="adm-impact__title">
                  <Icon name="flag" size={18} /> هذا هو سؤال البداية؛ سيبدأ الفحص بأول سؤال مفعّل بعد الحذف.
                </p>
              </div>
            ) : null}
            {deleteImpact.references.length > 0 ? (
              <div className="adm-impact adm-impact--warn">
                <p className="adm-impact__title">
                  <Icon name="alt_route" size={18} /> هذه الإجابات تؤدي إلى السؤال وستصبح «بدون وجهة»:
                </p>
                <ul>
                  {deleteImpact.references.map((ref) => (
                    <li key={ref.optionId}>
                      «{ref.optionLabel}» في سؤال «{ref.questionText}»
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
      {toast.element}
    </AdminLayout>
  );
}
