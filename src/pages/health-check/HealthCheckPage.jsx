import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import healthCheckImage from '../../assets/home/home-health-check.jpg';
import { Icon } from '../../design-system/Icon.jsx';
import { useHealthCheckFlow } from '../../features/catalog/catalog-store.js';
import { emergencyHref, servicePath } from '../../features/catalog/catalog-utils.js';
import { progressOf } from '../../features/catalog/health-check-flow.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { CatalogEmpty, CatalogError, CatalogLoading } from '../services/ServiceBits.jsx';
import { CONTACT_LINK } from '../services/ServiceDetailPage.jsx';

/**
 * Quick health check (website version of references 14 / 16). Questions, answers and where each
 * answer leads all come from the backend (configured in the Admin Dashboard):
 *  - service:   opens that service / sub-service page;
 *  - question:  shows the next question (the visitor can step back);
 *  - emergency: shows the emergency card with its configured text and button action.
 */
export default function HealthCheckPage() {
  const { data: flow, loading, error, retry } = useHealthCheckFlow();
  const navigate = useNavigate();
  /** Answered question ids (for "back") and the chosen option per question. */
  const [history, setHistory] = useState([]);
  const [currentId, setCurrentId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [emergency, setEmergency] = useState(false);

  const activeId = currentId ?? flow?.startQuestionId ?? null;
  const question = useMemo(() => flow?.questions.find((q) => q.id === activeId) ?? null, [flow, activeId]);

  const choose = (option) => {
    setSelected(option.id);
    const { action } = option;
    if (action.type === 'service') {
      navigate(servicePath(action.path));
    } else if (action.type === 'question') {
      setHistory((h) => [...h, activeId]);
      setCurrentId(action.questionId);
      setSelected(null);
      setEmergency(false);
    } else if (action.type === 'emergency') {
      setEmergency(true);
    }
  };

  const back = () => {
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setCurrentId(previous ?? null);
    setSelected(null);
    setEmergency(false);
  };

  let content;
  if (loading && !flow) content = <CatalogLoading label="جارٍ تحميل الفحص السريع…" />;
  else if (error && !flow) content = <CatalogError error={error} onRetry={retry} />;
  else if (!flow?.available || !question) {
    content = (
      <CatalogEmpty
        title="الفحص السريع غير متاح حالياً"
        text="يمكنك تصفح الخدمات مباشرة أو التواصل مع مكتب دقة."
        action={
          <Link to={ROUTES.services} className="site-button site-button--primary">
            جميع الخدمات
          </Link>
        }
      />
    );
  } else {
    const step = emergency
      ? { label: flow.emergency.stepLabel || 'حالة عاجلة', caption: flow.emergency.stepCaption }
      : { label: question.stepLabel || `الخطوة ${history.length + 1}`, caption: question.stepCaption };
    const progress = progressOf(flow, history, activeId, emergency);
    const e = flow.emergency;
    const href = emergencyHref(e.action);

    content = (
      <>
        <div className="hc-progress" aria-label={`${step.label}${step.caption ? `، ${step.caption}` : ''}`}>
          <div className="hc-progress__row">
            <span className="hc-progress__label">{step.label}</span>
            {step.caption ? <span className="hc-progress__caption">{step.caption}</span> : null}
          </div>
          <div className="hc-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <span className="hc-progress__fill" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>

        {!emergency && history.length === 0 && (flow.heroTitle || flow.heroText) ? (
          <section className="hc-intro">
            <div className="hc-intro__copy">
              {flow.badge ? (
                <span className="svc-badge">
                  <Icon name="timer" size={14} />
                  {flow.badge}
                </span>
              ) : null}
              {flow.heroTitle ? <h2 className="hc-intro__title">{flow.heroTitle}</h2> : null}
              {flow.heroText ? <p className="hc-intro__text">{flow.heroText}</p> : null}
            </div>
            <div className="hc-intro__art">
              <img src={healthCheckImage} alt="" />
            </div>
          </section>
        ) : null}

        <section className="hc-question" aria-labelledby="hc-question-title">
          <div className="hc-question__heading">
            <h2 id="hc-question-title" className="hc-question__title">{question.text}</h2>
            {question.hint ? <p className="hc-question__hint">{question.hint}</p> : null}
          </div>
          <div className="hc-options" role="radiogroup" aria-labelledby="hc-question-title">
            {question.options.map((option) => {
              const state = selected === null ? 'idle' : option.id === selected ? 'selected' : 'dimmed';
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={state === 'selected'}
                  className={`hc-option is-${state}`}
                  onClick={() => choose(option)}>
                  <span className="hc-option__icon" aria-hidden="true">
                    <Icon name={option.icon || 'folder_open'} size={20} />
                  </span>
                  <span className="hc-option__copy">
                    <span className="hc-option__label">{option.label}</span>
                    {option.description ? <span className="hc-option__text">{option.description}</span> : null}
                  </span>
                  <Icon name={state === 'selected' ? 'check_circle' : 'radio_button_unchecked'} size={22} className="hc-option__radio" />
                </button>
              );
            })}
          </div>
          {history.length > 0 ? (
            <button type="button" className="hc-back" onClick={back}>
              <Icon name="arrow_back" size={18} />
              السؤال السابق
            </button>
          ) : null}
        </section>

        {emergency ? (
          <section className="hc-emergency" role="alert">
            <div className="hc-emergency__row">
              <span className="hc-emergency__icon" aria-hidden="true">
                <Icon name="support_agent" size={24} />
              </span>
              <div className="hc-emergency__copy">
                {e.eyebrow ? <p className="hc-emergency__eyebrow">{e.eyebrow}</p> : null}
                {e.text ? <p className="hc-emergency__text">{e.text}</p> : null}
              </div>
            </div>
            {href ? (
              <a className="hc-emergency__cta" href={href} {...(e.action.type !== 'phone' && { target: '_blank', rel: 'noopener noreferrer' })}>
                <Icon name="call" size={20} />
                {e.buttonText || 'تواصل مع فريق دقة'}
              </a>
            ) : (
              <Link className="hc-emergency__cta" to={e.action.type === 'service' ? servicePath(e.action.path) : CONTACT_LINK}>
                <Icon name="call" size={20} />
                {e.buttonText || 'تواصل مع فريق دقة'}
              </Link>
            )}
          </section>
        ) : null}
      </>
    );
  }

  return (
    <SiteLayout>
      <div className="svc-page">
        <div className="svc-container svc-container--narrow svc-stack">
          <header className="svc-heading">
            <h1 className="svc-heading__title">{flow?.title || 'الفحص السريع'}</h1>
          </header>
          {content}
        </div>
      </div>
    </SiteLayout>
  );
}
