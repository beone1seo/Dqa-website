import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { catalogApi } from '../../../api/catalog/index.js';
import { AnswerPrice, IndicativePrice } from '../../../components/shared/IndicativePrice.jsx';
import { priceText } from '../../../components/shared/price-text.js';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../../components/shared/Skeleton.jsx';
import { useAuth } from '../../../context/auth/auth-context.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { invalidateCatalog } from '../../../features/catalog/catalog-store.js';
import { servicePath } from '../../../features/catalog/catalog-utils.js';
import { clearDraft, readDraft, saveDraft } from '../../../features/questionnaire/draft.js';
import { answerPrice, answered, longestPath, messagesOf, nextQuestionId, pricedAnswers, questionOf, validPath } from '../../../features/questionnaire/flow.js';
import { MessageBlocks } from '../../../features/questionnaire/MessageBlocks.jsx';
import { contactPath, requestPath } from '../../../routes/routeConfig.js';
import { CatalogError } from '../ServiceBits.jsx';
import { BookingDialog } from './BookingDialog.jsx';

const FRESH = { answers: [], index: 0, done: false };

/** Where a saved (or restarted) visit continues; an introduction without questions is its own last step. */
function startOf(flow, draft) {
  if (!flow.questions.length) return { ...FRESH, done: true };
  const answers = validPath(flow, draft?.answers);
  const complete = answers.length > 0 && nextQuestionId(flow, answers) === null;
  return { answers, index: Math.min(Math.max(0, Number(draft?.index) || 0), complete ? answers.length - 1 : answers.length), done: Boolean(draft?.done) && complete };
}

/**
 * Guided questions of a service (reference: dqa_web.html, screens 18-21): one question at a time,
 * the message of the chosen answer right under it, then the next question of that answer, until the
 * result and its booking button. Everything shown comes from the Dashboard through
 * GET /api/services/<id>/questionnaire.
 */
export function ServiceQuestionnaire({ serviceId }) {
  const [state, setState] = useState({ status: 'loading', flow: null, error: null });

  const load = useCallback(
    () =>
      catalogApi
        .questionnaire(serviceId)
        .then((flow) => setState({ status: 'ready', flow, error: null }))
        .catch((error) => setState({ status: 'error', flow: null, error })),
    [serviceId],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  /** The questions changed in the Dashboard while they were being answered: start from the new ones. */
  const reload = () => {
    invalidateCatalog();
    setState({ status: 'loading', flow: null, error: null });
    void load();
  };

  if (state.status === 'loading') return <QuestionnaireSkeleton />;
  if (state.status === 'error') return <CatalogError error={state.error} onRetry={reload} />;
  if (!state.flow.available) return <Unavailable serviceId={serviceId} />;
  return <Walk flow={state.flow} onChanged={reload} />;
}

function Walk({ flow, onChanged }) {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const navigate = useNavigate();
  const serviceId = flow.service.id;
  const [initial] = useState(() => readDraft(serviceId));
  const [walk, setWalk] = useState(() => startOf(flow, initial));
  const [booking, setBooking] = useState(false);
  const [created, setCreated] = useState(null);
  const topRef = useRef(null);
  const moved = useRef(false);

  const { answers, index, done } = walk;

  useEffect(() => {
    if (created || !answers.length) clearDraft(serviceId);
    else saveDraft(serviceId, { answers, index, done });
  }, [serviceId, answers, index, done, created]);

  // A new step starts at its heading; the first one leaves the page where it is.
  useEffect(() => {
    if (!moved.current) return;
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    topRef.current?.querySelector('[data-step-title]')?.focus({ preventScroll: true });
  }, [index, done, created]);

  const go = (next) => {
    moved.current = true;
    setWalk(next);
  };
  const restart = () => {
    setCreated(null);
    go(startOf(flow, null));
  };
  // The questions are shown to signed-in users only (ServiceDetailPage), so booking opens the popup directly.
  const book = () => setBooking(true);

  let step;
  if (created) step = <Created request={created} onAgain={restart} />;
  else if (done) {
    step = <Result flow={flow} answers={answers} onBack={flow.questions.length ? () => go({ ...walk, done: false }) : null} onBook={book} />;
  } else {
    const question = questionOf(flow, index < answers.length ? answers[index].questionId : nextQuestionId(flow, answers));
    const before = answers.slice(0, index);
    const chosen = question.options.find((option) => option.id === answers[index]?.optionId) ?? null;
    const path = chosen ? [...before, { questionId: question.id, optionId: chosen.id }] : before;
    const following = chosen ? nextQuestionId(flow, path) : null;

    const next = () => {
      if (chosen.action.type === 'service') return navigate(servicePath(chosen.action.path));
      return go(following ? { answers, index: index + 1, done: false } : { ...walk, done: true });
    };
    step = (
      <Question
        key={question.id}
        question={question}
        number={index + 1}
        progress={(index + (chosen ? 1 : 0)) / (index + (chosen ? 1 + longestPath(flow, following) : longestPath(flow, question.id)))}
        chosen={chosen}
        onChoose={(option) => {
          // Another answer opens another path: what was answered after it no longer applies.
          if (option.id !== chosen?.id) setWalk({ answers: [...before, { questionId: question.id, optionId: option.id }], index, done: false });
        }}
        onBack={index > 0 ? () => go({ ...walk, index: index - 1 }) : null}
        onNext={next}
        nextLabel={chosen?.action.type === 'service' ? 'متابعة إلى الخدمة' : following || !chosen ? 'التالي' : 'عرض النتيجة'}
      />
    );
  }

  return (
    <div className="qst" ref={topRef}>
      {!created && !done && index === 0 ? <MessageBlocks blocks={flow.intro} /> : null}
      {step}
      {signedIn ? (
        <BookingDialog
          open={booking}
          flow={flow}
          answers={answers}
          onClose={() => setBooking(false)}
          onCreated={(request) => {
            setBooking(false);
            moved.current = true;
            setCreated(request);
          }}
          onChanged={onChanged}
        />
      ) : null}
    </div>
  );
}

function Question({ question, number, progress, chosen, onChoose, onBack, onNext, nextLabel }) {
  const percent = Math.round(Math.min(1, progress) * 100);
  return (
    <section className="qst-card" aria-labelledby={`qst-${question.id}`}>
      <div className="qst-progress">
        <div className="qst-progress__row">
          <span className="qst-progress__stage">{question.stage || `السؤال ${number.toLocaleString('ar-EG')}`}</span>
          {question.stage ? <span className="qst-progress__count">{`السؤال ${number.toLocaleString('ar-EG')}`}</span> : null}
        </div>
        <div className="qst-progress__track" role="progressbar" aria-label="التقدم في الأسئلة" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="qst-head">
        <h2 id={`qst-${question.id}`} className="qst-title" tabIndex={-1} data-step-title>
          {question.text}
        </h2>
        {question.hint ? <p className="qst-hint">{question.hint}</p> : null}
      </div>

      <div className="qst-options" role="radiogroup" aria-labelledby={`qst-${question.id}`}>
        {question.options.map((option) => {
          const selected = option.id === chosen?.id;
          return (
            <button key={option.id} type="button" role="radio" aria-checked={selected} className={`qst-option${selected ? ' is-selected' : ''}`} onClick={() => onChoose(option)}>
              <span className="qst-option__icon" aria-hidden="true">
                <Icon name={option.icon} size={24} />
              </span>
              <span className="qst-option__copy">
                <span className="qst-option__label">{option.label}</span>
                {option.description ? <span className="qst-option__text">{option.description}</span> : null}
                {selected ? <AnswerPrice price={answerPrice(option)} /> : null}
              </span>
              <Icon name={selected ? 'check_circle' : 'radio_button_unchecked'} size={24} className="qst-option__mark" />
            </button>
          );
        })}
      </div>

      <MessageBlocks key={chosen?.id} blocks={chosen?.blocks ?? []} live />

      <div className="qst-nav">
        {onBack ? (
          <button type="button" className="qst-btn qst-btn--outline" onClick={onBack}>
            <Icon name="arrow_forward" size={20} />
            السابق
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="qst-btn qst-btn--primary" onClick={onNext} disabled={!chosen}>
          {nextLabel}
          <Icon name="arrow_back" size={20} />
        </button>
      </div>
    </section>
  );
}

/**
 * "السعر الاسترشادي" for these answers, decided by the backend from the Dashboard's rules (the rules
 * never reach the website). No price, an error or a hidden price list item: nothing is shown.
 */
function ResultPrice({ serviceId, answers }) {
  const key = JSON.stringify(answers);
  const [state, setState] = useState({ key: null, price: null });
  useEffect(() => {
    let active = true;
    catalogApi
      .questionnairePrice(serviceId, JSON.parse(key))
      .then(({ price }) => active && setState({ key, price }))
      .catch(() => active && setState({ key, price: null }));
    return () => {
      active = false;
    };
  }, [serviceId, key]);
  return state.key === key ? <IndicativePrice price={state.price} variant="panel" showLabel /> : null;
}

/** Prices of the chosen answers (one line each, never a total); nothing when no answer has a price. */
function AnswerPrices({ flow, answers }) {
  const items = pricedAnswers(flow, answers);
  if (!items.length) return null;
  return (
    <section className="qst-answer-prices" aria-labelledby="qst-answer-prices-title">
      <h3 id="qst-answer-prices-title" className="qst-answer-prices__title">
        <Icon name="sell" size={18} />
        أسعار اختياراتك
      </h3>
      <ul>
        {items.map(({ question, option, price }) => (
          <li key={question.id}>
            <span className="qst-answer-prices__answer">
              <span className="qst-answer-prices__question">{question.text}</span>
              {option.label}
            </span>
            <span className="qst-answer-prices__value">
              <strong>{priceText(price)}</strong>
              {price.label ? <span>{price.label}</span> : null}
            </span>
          </li>
        ))}
      </ul>
      <p className="qst-answer-prices__note">سعر كل اختيار مرتبط بالإجابة نفسها، وليس السعر الإجمالي للخدمة. قد يختلف السعر النهائي حسب تفاصيل حالتك.</p>
    </section>
  );
}

function Result({ flow, answers, onBack, onBook }) {
  const messages = answers.length ? messagesOf(flow, answers) : flow.intro;
  return (
    <section className="qst-card qst-result" aria-labelledby="qst-result-title">
      <div className="qst-result__head">
        <span className="qst-result__icon" aria-hidden="true">
          <Icon name="task_alt" size={28} />
        </span>
        <h2 id="qst-result-title" className="qst-title" tabIndex={-1} data-step-title>
          {flow.result.title}
        </h2>
      </div>
      <div className="qst-result__service">
        <p className="qst-result__name">{flow.service.title}</p>
        <p className="qst-result__text">{flow.result.text}</p>
      </div>

      {flow.hasIndicativePrice && answers.length ? <ResultPrice serviceId={flow.service.id} answers={answers} /> : null}
      <AnswerPrices flow={flow} answers={answers} />

      {answers.length ? (
        <details className="qst-answers">
          <summary>
            <Icon name="checklist" size={20} />
            إجاباتك
            <Icon name="expand_more" size={20} className="qst-answers__arrow" />
          </summary>
          <dl>
            {answered(flow, answers).map(({ question, option }) => (
              <div key={question.id}>
                <dt>{question.text}</dt>
                <dd>
                  {option.label}
                  {answerPrice(option) ? <span className="qst-answers__price">{priceText(answerPrice(option))}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}

      <MessageBlocks blocks={messages} />

      <div className="qst-nav qst-nav--result">
        <button type="button" className="qst-btn qst-btn--primary qst-btn--book" onClick={onBook}>
          <Icon name="event_available" size={22} />
          {flow.actionLabel}
        </button>
        {onBack ? (
          <button type="button" className="qst-btn qst-btn--outline" onClick={onBack}>
            العودة للأسئلة
          </button>
        ) : null}
      </div>
    </section>
  );
}

function Created({ request, onAgain }) {
  return (
    <section className="qst-card qst-created" aria-labelledby="qst-created-title" role="status">
      <span className="qst-created__icon" aria-hidden="true">
        <Icon name="check_circle" size={44} />
      </span>
      <h2 id="qst-created-title" className="qst-title" tabIndex={-1} data-step-title>
        تم تسجيل طلبك بنجاح، فريق دقة هيتواصل معاك.
      </h2>
      <p className="qst-hint">
        رقم الطلب: <bdi dir="ltr">{request.number}</bdi> — تقدر تتابع حالته وردود الفريق من «طلباتي».
      </p>
      <div className="qst-nav qst-nav--result">
        <Link title={`متابعة الطلب رقم ${request.number}`} to={requestPath(request.id)} className="qst-btn qst-btn--primary">
          <Icon name="assignment" size={20} />
          عرض الطلب
        </Link>
        <button type="button" className="qst-btn qst-btn--outline" onClick={onAgain}>
          بدء الأسئلة من جديد
        </button>
      </div>
    </section>
  );
}

function Unavailable({ serviceId }) {
  return (
    <div className="qst-card">
      <p className="qst-hint">أسئلة هذه الخدمة غير متاحة حالياً، يمكنك التواصل معنا مباشرة.</p>
      <div className="qst-nav qst-nav--result">
        <Link title="التواصل مع مكتب دقة بخصوص هذه الخدمة" to={contactPath({ serviceId })} className="qst-btn qst-btn--primary">
          <Icon name="headset_mic" size={20} />
          تواصل مع مكتب دقة
        </Link>
      </div>
    </div>
  );
}

function QuestionnaireSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الأسئلة" className="qst-card">
      <Skeleton height={8} radius={999} />
      <SkeletonText lineHeight={34} width="70%" />
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} height={76} radius={16} />
      ))}
    </SkeletonGroup>
  );
}
