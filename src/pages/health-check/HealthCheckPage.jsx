import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import healthCheckImage from '../../assets/home/home-health-check.jpg';
import { Icon } from '../../design-system/Icon.jsx';
import { useHealthCheckFlow } from '../../features/catalog/catalog-store.js';
import { emergencyHref, servicePath } from '../../features/catalog/catalog-utils.js';
import { progressOf } from '../../features/catalog/health-check-flow.js';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { CatalogEmpty, CatalogError } from '../services/ServiceBits.jsx';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';

/**
 * Quick health check. Layout from the references "فحص سريع علي ويب سايت" (desktop, 768px and up)
 * and dqa_web_quick_health_check_mobile.html (below 768px): breadcrumb, navy intro banner with the
 * illustration, progress bar, the question and its answer cards, the emergency panel.
 * Questions, answers and where each answer leads all come from the backend (Admin Dashboard):
 *  - service:   opens that service / sub-service page;
 *  - question:  shows the next question (the visitor can step back);
 *  - emergency: opens the emergency panel with its configured text and button action.
 */
export default function HealthCheckPage() {
  const { data: flow, loading, error, retry } = useHealthCheckFlow();
  const navigate = useNavigate();
  /** Answered question ids (for "back") and the chosen option of the current question. */
  const [history, setHistory] = useState([]);
  const [currentId, setCurrentId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [emergency, setEmergency] = useState(false);

  const activeId = currentId ?? flow?.startQuestionId ?? null;
  const question = useMemo(() => flow?.questions.find((q) => q.id === activeId) ?? null, [flow, activeId]);
  const ready = Boolean(flow?.available && question);

  const choose = (option) => {
    const { action } = option;
    if (action.type === 'service') {
      setSelected(option.id);
      navigate(servicePath(action.path));
    } else if (action.type === 'question') {
      setHistory((h) => [...h, activeId]);
      setCurrentId(action.questionId);
      setSelected(null);
      setEmergency(false);
    } else if (action.type === 'emergency') {
      // The emergency answer opens / closes its panel (reference: expandable card).
      const opening = !(emergency && selected === option.id);
      setSelected(opening ? option.id : null);
      setEmergency(opening);
    }
  };

  const back = () => {
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setCurrentId(previous ?? null);
    setSelected(null);
    setEmergency(false);
  };

  const pageTitle = flow?.title || 'الفحص السريع';
  useSeoOverride({ title: pageTitle });
  const step = !ready
    ? null
    : emergency
      ? { label: flow.emergency.stepLabel || 'حالة عاجلة', caption: flow.emergency.stepCaption }
      : { label: question.stepLabel || `الخطوة ${history.length + 1}`, caption: question.stepCaption };
  const progress = ready ? progressOf(flow, history, activeId, emergency) : 0;

  let body;
  if (loading && !flow) body = <QuestionSkeleton />;
  else if (error && !flow) body = <CatalogError error={error} onRetry={retry} />;
  else if (!ready) {
    body = (
      <CatalogEmpty
        title="الفحص السريع غير متاح حالياً"
        text="يمكنك تصفح الخدمات مباشرة أو التواصل مع مكتب دقة."
        action={
          <Link title="تصفح كل خدمات دقة بدلاً من الفحص" to={ROUTES.services} className="site-button site-button--primary">
            جميع الخدمات
          </Link>
        }
      />
    );
  } else {
    body = (
      <>
        <Progress step={step} progress={progress} className="hq-only-desktop" />

        <div className="hq-question__heading">
          <h2 id="hq-question-title" className="hq-question__title">{question.text}</h2>
          {question.hint ? <p className="hq-question__hint">{question.hint}</p> : null}
        </div>

        <div className="hq-options" role="list" aria-labelledby="hq-question-title">
          {question.options.map((option) => {
            const isEmergency = option.action.type === 'emergency';
            const isSelected = selected === option.id;
            return (
              <div key={option.id} role="listitem">
                <button
                  type="button"
                  className={`hq-option${isSelected ? ' is-selected' : ''}${isEmergency ? ' hq-option--emergency' : ''}`}
                  aria-expanded={isEmergency ? isSelected : undefined}
                  aria-controls={isEmergency ? 'hq-emergency' : undefined}
                  onClick={() => choose(option)}>
                  <span className="hq-option__icon" aria-hidden="true">
                    <Icon name={option.icon || 'folder_open'} size={20} />
                  </span>
                  <span className="hq-option__copy">
                    <span className="hq-option__title-row">
                      <span className="hq-option__label">{option.label}</span>
                      {isEmergency ? <span className="hq-option__chip">حالة طوارئ</span> : null}
                    </span>
                    {option.description ? <span className="hq-option__text">{option.description}</span> : null}
                  </span>
                  <span className="hq-option__go" aria-hidden="true">
                    <Icon name={isEmergency ? 'expand_more' : 'arrow_back'} size={18} className="hq-option__go-icon" />
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {emergency ? <EmergencyPanel emergency={flow.emergency} /> : null}

        {history.length > 0 ? (
          <button type="button" className="hq-back" onClick={back}>
            <Icon name="arrow_forward" size={18} className="hq-back__icon" />
            السؤال السابق
          </button>
        ) : null}
      </>
    );
  }

  return (
    <SiteLayout>
      <div className="svc-page hq-page">
        <section className="hq-top">
          <div className="hq-container hq-top__inner">
            <nav className="hq-crumbs" aria-label="مسار التنقل">
              <Link title="العودة إلى الصفحة الرئيسية من الفحص السريع" to={ROUTES.home}>الرئيسية</Link>
              <Icon name="chevron_left" size={14} className="hq-crumbs__sep" />
              <span aria-current="page">{pageTitle}</span>
            </nav>

            <div className="hq-banner">
              <span className="hq-banner__glow" aria-hidden="true" />
              <div className="hq-banner__copy">
                {flow?.badge ? (
                  <span className="hq-badge">
                    <Icon name="timer" size={14} />
                    {flow.badge}
                  </span>
                ) : null}
                <h1 className="hq-banner__title">{flow?.heroTitle || pageTitle}</h1>
                {flow?.heroText ? <p className="hq-banner__text">{flow.heroText}</p> : null}
              </div>
              <div className="hq-banner__art">
                <img src={healthCheckImage} alt="رسم توضيحي لفحص الوضع المالي والضريبي لشركتك" width={960} height={536} />
              </div>
            </div>

            {ready ? <Progress step={step} progress={progress} className="hq-only-mobile" /> : null}
          </div>
        </section>

        <section className="hq-question" aria-labelledby={ready ? 'hq-question-title' : undefined} aria-busy={loading && !flow}>
          <div className="hq-container hq-question__inner">{body}</div>
        </section>
      </div>
    </SiteLayout>
  );
}

/** First load of the flow: question heading and answer options as placeholders (the banner stays). */
function QuestionSkeleton() {
  return (
    // `display: contents`: heading and options stay direct flex items of .hq-question__inner (same gaps).
    <SkeletonGroup label="جارٍ تحميل الفحص السريع" style={{ display: 'contents' }}>
      <div className="hq-question__heading">
        <SkeletonText lineHeight={32} width="60%" />
        <SkeletonText lineHeight={20} width="40%" />
      </div>
      <div className="hq-options">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="hq-option">
            <Skeleton width={40} height={40} radius={12} />
            <span className="hq-option__copy">
              <SkeletonText lineHeight={22} width="55%" />
              <SkeletonText lineHeight={19} width="80%" />
            </span>
            <Skeleton circle width={32} height={32} />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

function Progress({ step, progress, className }) {
  const percent = Math.round(progress * 100);
  return (
    <div className={`hq-progress ${className}`}>
      <div className="hq-progress__row">
        <span className="hq-progress__label">
          <Icon name="bolt" size={16} className="hq-progress__bolt" />
          {step.label}
        </span>
        {step.caption ? <span className="hq-progress__caption">{step.caption}</span> : null}
      </div>
      <div
        className="hq-progress__track"
        role="progressbar"
        aria-label={step.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}>
        <span className="hq-progress__fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** Emergency panel: configured label, text and button action, plus the office contact. */
function EmergencyPanel({ emergency: e }) {
  const href = emergencyHref(e.action);
  const label = e.buttonText || 'تواصل مع فريق دقة';
  return (
    <section id="hq-emergency" className="hq-emergency" role="alert">
      {e.eyebrow ? (
        <p className="hq-emergency__eyebrow">
          <Icon name="emergency" size={20} className="hq-emergency__icon" />
          {e.eyebrow}
        </p>
      ) : null}
      {e.text ? <p className="hq-emergency__text">{e.text}</p> : null}
      <div className="hq-emergency__actions">
        {href ? (
          <a title={`${label}: تواصل عاجل مع مكتب دقة`} className="hq-emergency__cta" href={href} {...(e.action.type !== 'phone' && { target: '_blank', rel: 'noopener noreferrer' })}>
            <Icon name="call" size={20} />
            {label}
          </a>
        ) : (
          <Link title={`${label}: المساعدة العاجلة من دقة`} className="hq-emergency__cta" to={e.action.type === 'service' ? servicePath(e.action.path) : ROUTES.contact}>
            <Icon name="call" size={20} />
            {label}
          </Link>
        )}
        {e.action.type !== 'contact' ? (
          <Link title="إرسال رسالة إلى مكتب دقة بخصوص نتيجة الفحص" className="hq-emergency__secondary" to={ROUTES.contact}>
            <Icon name="support_agent" size={18} />
            تواصل مع مكتب دقة
          </Link>
        ) : null}
      </div>
    </section>
  );
}
