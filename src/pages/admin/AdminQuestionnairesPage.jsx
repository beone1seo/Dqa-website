import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { invalidateCatalog } from '../../features/catalog/catalog-store.js';
import { normalizeArabic } from '../../features/catalog/catalog-utils.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { useServicePaths } from './components/use-service-paths.js';
import { Button, CardsSkeleton, Chip, Dialog, EmptyState, ErrorState, IconButton, RowsSkeleton, TextInput } from './components/AdminUi.jsx';
import { useToast } from './components/use-toast.jsx';
import { FlowQuestionDialog, FlowSettingsForm } from './components/FlowEditor.jsx';
import { PricingRulesEditor } from './components/PricingRulesEditor.jsx';
import { formatPrice } from './components/indicative-price-utils.js';
import { FLOW_ACTIONS } from './flowActions.js';

const count = (value) => value.toLocaleString('ar-EG');

/**
 * "أسئلة الخدمات": the guided questions of every service and sub-service. Without ?service= the
 * services are listed with the state of their questions; with it, that service's questions, answers,
 * instant messages, paths and texts are edited. A service added later appears here by itself.
 */
export default function AdminQuestionnairesPage() {
  const toast = useToast();
  const [params] = useSearchParams();
  const serviceId = params.get('service');
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(
    () =>
      adminApi
        .questionnaires()
        .then((data) => setState({ status: 'success', data, error: null }))
        .catch((error) => setState((s) => ({ ...s, status: s.data ? 'success' : 'error', error }))),
    [],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, serviceId]);

  const { data } = state;
  const service = data?.services.find((item) => item.id === serviceId);

  return (
    <AdminLayout
      title={service ? `أسئلة: ${service.title}` : 'أسئلة الخدمات'}
      subtitle={serviceId ? 'الأسئلة والإجابات والرسائل الفورية ومسار كل إجابة' : 'اختر خدمة أو خدمة فرعية لإدارة أسئلتها'}
      actions={
        serviceId ? (
          <Link title="الرجوع إلى قائمة الخدمات وأسئلتها" to={ROUTES.adminQuestionnaires} className="adm-btn adm-btn--ghost">
            <Icon name="arrow_back" size={18} />
            كل الخدمات
          </Link>
        ) : null
      }>
      {state.status === 'loading' ? <RowsSkeleton rows={8} label="جارٍ تحميل الخدمات" /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={() => void load()} /> : null}
      {data && !serviceId ? <ServiceList services={data.services} /> : null}
      {data && serviceId ? <FlowManager key={serviceId} serviceId={serviceId} services={data.services} icons={data.icons} toast={toast} /> : null}
      {toast.element}
    </AdminLayout>
  );
}

function ServiceList({ services }) {
  const [search, setSearch] = useState('');
  const paths = useServicePaths(services);
  const query = normalizeArabic(search);
  const shown = query ? services.filter((service) => normalizeArabic(paths.get(service.id)).includes(query)) : services;
  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-search">
          <Icon name="search" size={20} />
          <TextInput type="search" placeholder="ابحث باسم الخدمة…" aria-label="ابحث في الخدمات" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} />
        </div>
      </div>
      {shown.length ? (
        <ul className="adm-card adm-card--flush adm-flowlist">
          {shown.map((service) => (
            <li key={service.id}>
              <Link title={`أسئلة خدمة «${service.title}»`} to={`${ROUTES.adminQuestionnaires}?service=${service.id}`} className={`adm-node${service.isActive ? '' : ' is-inactive'}`} style={{ paddingInlineStart: 16 + (query ? 0 : service.depth * 28) }}>
                <span className="adm-node__icon" aria-hidden="true">
                  <Icon name={service.icon || 'folder_open'} size={20} />
                </span>
                <span className="adm-node__copy">
                  <span className="adm-node__title">{service.title}</span>
                  {query && service.depth ? <span className="adm-node__meta">{paths.get(service.id)}</span> : null}
                </span>
                <FlowChip flow={service.flow} />
                <Icon name="chevron_left" size={20} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon="search_off" title="لا توجد خدمات مطابقة" />
      )}
    </div>
  );
}

function FlowChip({ flow }) {
  if (!flow) return <Chip tone="muted">بدون أسئلة</Chip>;
  if (!flow.isActive) return <Chip tone="orange" icon="visibility_off">غير مفعّلة</Chip>;
  return flow.questions ? <Chip tone="success">{`${count(flow.activeQuestions)} سؤال مفعّل`}</Chip> : <Chip tone="navy">مقدمة وزر حجز</Chip>;
}

const TABS = [
  { id: 'questions', label: 'الأسئلة والإجابات', icon: 'list' },
  { id: 'settings', label: 'المقدمة والنتيجة والحجز', icon: 'tune' },
  { id: 'pricing', label: 'السعر الاسترشادي', icon: 'price_check' },
];

function FlowManager({ serviceId, services, icons, toast }) {
  const [state, setState] = useState({ status: 'loading', flow: null, error: null });
  const [tab, setTab] = useState('questions');
  const [editing, setEditing] = useState(null); // { question } | {}
  const [deleting, setDeleting] = useState(null); // { question, details, busy, error }
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      adminApi
        .questionnaire(serviceId)
        .then((flow) => setState({ status: 'success', flow, error: null }))
        .catch((error) => setState((s) => ({ ...s, status: 'error', error }))),
    [serviceId],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const { flow } = state;
  if (state.status === 'loading') return <CardsSkeleton count={4} lines={4} label="جارٍ تحميل الأسئلة" />;
  if (!flow) return <ErrorState error={state.error} onRetry={() => void load()} />;

  /** Every change answers the whole flow; the public pages read it again on their next visit. */
  const apply = (next, message) => {
    setState({ status: 'success', flow: next, error: null });
    invalidateCatalog();
    if (message) toast.success(message);
  };
  const run = async (action, message) => {
    setBusy(true);
    try {
      apply(await action(), message);
      return null;
    } catch (error) {
      toast.error(error?.message || 'تعذر الحفظ');
      return error;
    } finally {
      setBusy(false);
    }
  };

  const { questions, warnings, settings } = flow;
  const startId = settings.startQuestionId ?? questions.find((question) => question.isActive)?.id;
  const numberOf = new Map(questions.map((question, index) => [question.id, index + 1]));
  const serviceTitle = new Map(services.map((service) => [service.id, service.title]));

  const move = (index, step) => {
    const ids = questions.map((question) => question.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    void run(() => adminApi.reorderFlowQuestions(serviceId, ids));
  };

  const confirmDelete = async () => {
    setDeleting((d) => ({ ...d, busy: true, error: null }));
    try {
      apply(await adminApi.deleteFlowQuestion(serviceId, deleting.question.id, Boolean(deleting.details)), 'تم حذف السؤال');
      setDeleting(null);
    } catch (error) {
      // Other answers lead here: shown with the question, then confirmed once more.
      const inUse = error?.code === 'QUESTION_IN_USE';
      setDeleting((d) => ({ ...d, busy: false, details: inUse ? error.details : d.details, error: inUse ? null : error }));
    }
  };

  return (
    <div className="adm-stack">
      {warnings.length ? (
        <section className="adm-card adm-card--warn" aria-label="تنبيهات الإعداد">
          <h2 className="adm-card__title">
            <Icon name="warning" size={20} /> تنبيهات ({count(warnings.length)})
          </h2>
          <ul className="adm-warnings">
            {warnings.map((warning, index) => (
              <li key={`${warning.kind}-${index}`}>{warning.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="adm-flowbar">
        <div className="adm-tabs" role="tablist" aria-label="أقسام أسئلة الخدمة">
          {TABS.map((item) => (
            <button key={item.id} type="button" role="tab" id={`flow-tab-${item.id}`} aria-selected={tab === item.id} aria-controls={`flow-panel-${item.id}`} className={`adm-tabs__tab${tab === item.id ? ' is-active' : ''}`} onClick={() => setTab(item.id)}>
              <Icon name={item.icon} size={18} />
              {item.label}
            </button>
          ))}
        </div>
        <div className="adm-row adm-row--wrap">
          {flow.service.path && flow.service.isActive ? (
            <a title={`معاينة أسئلة «${flow.service.title}» على الموقع في نافذة جديدة`} className="adm-btn adm-btn--ghost" href={`${ROUTES.services}/${flow.service.path}`} target="_blank" rel="noopener noreferrer">
              <Icon name="open_in_new" size={18} />
              معاينة
            </a>
          ) : null}
          <Button icon="add" onClick={() => setEditing({})}>
            سؤال جديد
          </Button>
        </div>
      </div>

      <div role="tabpanel" id={`flow-panel-${tab}`} aria-labelledby={`flow-tab-${tab}`}>
        {tab === 'pricing' ? <PricingRulesEditor key={flow.pricing?.rules?.map((rule) => rule.id).join(',') ?? ''} flow={flow} onSave={(body) => run(() => adminApi.saveQuestionnairePricing(serviceId, body), 'تم حفظ قواعد السعر الاسترشادي')} /> : null}
        {tab === 'settings' ? <FlowSettingsForm flow={flow} onSave={(body) => run(() => adminApi.saveQuestionnaireSettings(serviceId, body), 'تم حفظ الإعدادات')} /> : null}
        {tab === 'questions' && !questions.length ? (
          <EmptyState
            icon="quiz"
            title="لا توجد أسئلة لهذه الخدمة بعد"
            text="أضف السؤال الأول وإجاباته، وحدد لكل إجابة رسالتها الفورية وما يحدث بعدها."
            action={
              <Button icon="add" onClick={() => setEditing({})}>
                إضافة سؤال
              </Button>
            }
          />
        ) : null}
        {tab === 'questions' && questions.length ? (
          <ol className="adm-qlist">
            {questions.map((question, index) => (
              <li key={question.id} id={`flow-question-${question.id}`} className={`adm-q${question.isActive ? '' : ' is-inactive'}`}>
                <div className="adm-q__head">
                  <span className="adm-q__num">{count(index + 1)}</span>
                  <div className="adm-q__copy">
                    <h3 className="adm-q__title">{question.text}</h3>
                    {question.hint ? <p className="adm-muted">{question.hint}</p> : null}
                    <div className="adm-row adm-row--wrap">
                      {question.id === startId ? (
                        <Chip tone="orange" icon="flag">
                          سؤال البداية
                        </Chip>
                      ) : null}
                      {question.stage ? <Chip tone="navy">{question.stage}</Chip> : null}
                      {!question.isActive ? (
                        <Chip tone="muted" icon="visibility_off">
                          غير مفعّل
                        </Chip>
                      ) : null}
                    </div>
                  </div>
                  <div className="adm-node__actions">
                    <IconButton icon="arrow_upward" label="تحريك لأعلى" onClick={() => move(index, -1)} disabled={index === 0 || busy} />
                    <IconButton icon="arrow_downward" label="تحريك لأسفل" onClick={() => move(index, 1)} disabled={index === questions.length - 1 || busy} />
                    <IconButton icon="edit" label="تعديل" onClick={() => setEditing({ question })} />
                    <IconButton
                      icon={question.isActive ? 'visibility_off' : 'visibility'}
                      label={question.isActive ? 'إيقاف' : 'تفعيل'}
                      onClick={() => void run(() => adminApi.updateFlowQuestion(serviceId, question.id, { isActive: !question.isActive }), question.isActive ? 'تم إيقاف السؤال' : 'تم تفعيل السؤال')}
                      disabled={busy}
                    />
                    <IconButton icon="delete" label="حذف" variant="danger" onClick={() => setDeleting({ question, details: null, busy: false, error: null })} />
                  </div>
                </div>
                <ul className="adm-q__options">
                  {question.options.map((option) => (
                    <li key={option.id} className={option.isActive ? undefined : 'is-inactive'}>
                      <Icon name={option.icon} size={18} />
                      <span className="adm-q__label">
                        {option.label}
                        {option.isActive ? '' : ' (غير مفعّلة)'}
                      </span>
                      {option.blocks.length ? (
                        <Chip tone="neutral" icon="chat">
                          {`${count(option.blocks.length)} رسالة`}
                        </Chip>
                      ) : null}
                      {option.price ? (
                        <Chip tone={option.price.missing ? 'danger' : option.price.available ? 'orange' : 'muted'} icon="sell" title={option.price.section || undefined}>
                          {option.price.missing ? 'السعر المرتبط محذوف' : `${option.price.label} — ${formatPrice(option.price)}${option.price.available ? '' : ' (غير ظاهر)'}`}
                        </Chip>
                      ) : null}
                      <Destination action={option.action} numberOf={numberOf} questions={questions} serviceTitle={serviceTitle} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        ) : null}
      </div>

      {editing ? (
        <FlowQuestionDialog
          key={editing.question?.id ?? 'new'}
          serviceId={serviceId}
          question={editing.question ?? null}
          questions={questions}
          services={services}
          icons={icons}
          onClose={() => setEditing(null)}
          onSaved={(next, message) => {
            setEditing(null);
            apply(next, message);
          }}
        />
      ) : null}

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
            <Button variant="danger" icon="delete" busy={deleting?.busy} onClick={() => void confirmDelete()}>
              {deleting?.details ? 'حذف على أي حال' : 'حذف'}
            </Button>
          </>
        }>
        {deleting?.error ? (
          <p className="adm-alert" role="alert">
            <Icon name="error" size={18} /> {deleting.error.message}
          </p>
        ) : null}
        {deleting?.details ? (
          <div className="adm-impact adm-impact--warn">
            {deleting.details.isStartQuestion ? <p className="adm-impact__title">هذا هو سؤال البداية؛ ستبدأ الأسئلة بأول سؤال مفعّل بعد الحذف.</p> : null}
            {deleting.details.references?.length ? (
              <>
                <p className="adm-impact__title">هذه الإجابات تؤدي إلى السؤال وستنتهي الأسئلة عندها:</p>
                <ul>
                  {deleting.details.references.map((reference, index) => (
                    <li key={index}>
                      «{reference.optionLabel}» في سؤال «{reference.questionText}»
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : (
          <p>سيُحذف السؤال وإجاباته ورسائلها، ولا يمكن التراجع عن ذلك. الطلبات السابقة تحتفظ بإجاباتها. لإخفائه مؤقتاً استخدم «إيقاف».</p>
        )}
      </Dialog>
    </div>
  );
}

function Destination({ action, numberOf, questions, serviceTitle }) {
  const { label, icon } = FLOW_ACTIONS.find((item) => item.type === action.type) ?? FLOW_ACTIONS[1];
  const content = (text) => (
    <>
      <Icon name={icon} size={15} />
      {text}
    </>
  );
  if (action.type === 'question' && numberOf.has(action.questionId)) {
    const jump = () => document.getElementById(`flow-question-${action.questionId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return (
      <button type="button" className="adm-dest adm-dest--question" onClick={jump} title={questions.find((question) => question.id === action.questionId).text}>
        {content(`سؤال ${count(numberOf.get(action.questionId))}`)}
      </button>
    );
  }
  const text = action.type === 'service' ? (serviceTitle.get(action.serviceId) ?? 'خدمة محذوفة') : action.type === 'question' ? 'سؤال محذوف' : label;
  return <span className={`adm-dest adm-dest--${action.type === 'finish' ? 'none' : action.type}`}>{content(text)}</span>;
}
